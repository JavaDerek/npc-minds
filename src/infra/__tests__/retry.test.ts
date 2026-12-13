import { describe, expect, it } from "vitest";
import { InfraError, RETRY_DELAYS_MS, TransportError, retrying, withRetry, type RetryEvent } from "../retry.js";

const noSleep = () => {
  const waits: number[] = [];
  return { waits, sleep: async (ms: number) => void waits.push(ms) };
};

describe("withRetry -- a transport failure is retried with backoff, never scored", () => {
  it("is 5 tries over about two minutes", () => {
    expect(RETRY_DELAYS_MS.length + 1).toBe(5);
    expect(RETRY_DELAYS_MS.reduce((a, b) => a + b, 0)).toBe(120_000);
  });

  it("retries until the call succeeds, logging each retry with its time and error", async () => {
    const { waits, sleep } = noSleep();
    const events: RetryEvent[] = [];
    let n = 0;
    const out = await withRetry("npc", async () => {
      if (n++ < 2) throw new TypeError("fetch failed");
      return "ok";
    }, { sleep, now: () => "2026-10-17T00:00:00.000Z", onRetry: (e) => events.push(e) });
    expect(out).toBe("ok");
    expect(waits).toEqual([10_000, 20_000]);
    expect(events).toEqual([
      { chair: "npc", attempt: 1, error: "TypeError: fetch failed", waitMs: 10_000, at: "2026-10-17T00:00:00.000Z" },
      { chair: "npc", attempt: 2, error: "TypeError: fetch failed", waitMs: 20_000, at: "2026-10-17T00:00:00.000Z" },
    ]);
  });

  it("throws an InfraError after the fifth failure, naming the chair and the last error", async () => {
    const { waits, sleep } = noSleep();
    const err = await withRetry("referee", async () => {
      throw new TransportError("claude CLI exited 1", true);
    }, { sleep }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(InfraError);
    expect(err).toMatchObject({ chair: "referee", tries: 5, lastError: "TransportError: claude CLI exited 1" });
    expect(waits).toEqual(RETRY_DELAYS_MS);
  });

  it("does not retry a failure marked not retryable", async () => {
    const { waits, sleep } = noSleep();
    const err = await withRetry("npc", async () => {
      throw new TransportError("HTTP 404", false);
    }, { sleep }).catch((e: unknown) => e);
    expect(err).toMatchObject({ tries: 1 });
    expect(waits).toEqual([]);
  });

  it("wraps a model function the same way", async () => {
    const { sleep } = noSleep();
    let n = 0;
    const model = retrying("npc", async (x: number) => {
      if (n++ === 0) throw new Error("timeout");
      return x * 2;
    }, { sleep });
    expect(await model(21)).toBe(42);
  });
});

describe("H: a hard timeout on every chair call counts as a transport failure, so it retries", () => {
  it("sets 5x the run logs' p99: NPC 40 s (p99 8.0 s), referee and confirmation 80 s (p99 16.0 s)", async () => {
    const { NPC_TIMEOUT_MS, REFEREE_TIMEOUT_MS } = await import("../retry.js");
    expect([NPC_TIMEOUT_MS, REFEREE_TIMEOUT_MS]).toEqual([40_000, 80_000]);
  });

  it("gives up on a call that never settles, logs it as timed out, and retries", async () => {
    const { sleep } = noSleep();
    const events: RetryEvent[] = [];
    let n = 0;
    const out = await withRetry("npc", () => (n++ === 0 ? new Promise<string>(() => {}) : Promise.resolve("answered")), { sleep, timeoutMs: 20, onRetry: (e) => events.push(e) });
    expect(out).toBe("answered");
    expect(events[0]).toMatchObject({ chair: "npc", attempt: 1, error: "TransportError: npc call timed out after 20 ms" });
  });

  it("becomes an InfraError if every try hangs", async () => {
    const { sleep } = noSleep();
    const err = await withRetry("referee", () => new Promise<string>(() => {}), { sleep, timeoutMs: 5, delays: [1, 1] }).catch((e: unknown) => e);
    expect(err).toMatchObject({ name: "InfraError", chair: "referee", tries: 3 });
  });
});
