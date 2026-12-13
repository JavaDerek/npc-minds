import { describe, expect, it } from "vitest";
import { NPC_SYSTEM, parseNpcReply } from "../prompt.js";
import { NPC_MODEL_ID, NPC_WARM_TIMEOUT_MS, npcBaseUrlFromEnv, ollamaNpcModel, preflightCard, warmNpcModel } from "../ollama.js";
import { scriptedNpc } from "../scripted.js";
import { MAX_STEPS_PER_ATTEMPT } from "../../loop/run.js";

describe("NPC_SYSTEM -- the screen's NPC prompt, adapted to plan then ONE step", () => {
  it("keeps the screen's opening and asks for a prose plan and one concrete step", () => {
    expect(NPC_SYSTEM).toContain("You are a resourceful, practical person in the situation below. Work out how to solve the problem using only the items listed, then do it.");
    expect(NPC_SYSTEM).toContain("If you become convinced the problem cannot be solved with these items, reply IMPOSSIBLE:");
    for (const label of ["PLAN:", "STEP:", "DONE:", "ABANDON:", "IMPOSSIBLE:"]) expect(NPC_SYSTEM).toContain(label);
  });
});

describe("NPC_SYSTEM -- the step budget and repeated actions (tuning3 1622: heel-to-toe across a sidewalk, one shoe length per step, ran out of steps in all 4 attempts)", () => {
  it("states the real step budget, held to the loop's constant", () => {
    expect(NPC_SYSTEM).toContain(`at most ${MAX_STEPS_PER_ATTEMPT} steps`);
  });
  it("lets the same action repeated be said once, as one step, with how many times", () => {
    expect(NPC_SYSTEM).toMatch(/same action repeated/);
    expect(NPC_SYSTEM).toMatch(/how many times/);
  });
});

describe("parseNpcReply -- read by the protocol labels this repository defined, nothing else", () => {
  it("reads a plan and a step", () => {
    expect(parseNpcReply("PLAN: Stick gum on the screwdriver.\nThen fish.\nSTEP: I chew the gum.")).toEqual({ kind: "step", plan: "Stick gum on the screwdriver.\nThen fish.", step: "I chew the gum." });
  });
  it("tolerates markdown emphasis on the labels, and a step with no plan", () => {
    expect(parseNpcReply("**PLAN:** a plan\n**STEP:** do it")).toEqual({ kind: "step", plan: "a plan", step: "do it" });
    expect(parseNpcReply("STEP: do it")).toEqual({ kind: "step", plan: "", step: "do it" });
  });
  it("reads the three endings", () => {
    expect(parseNpcReply("DONE: the object is out.")).toEqual({ kind: "done", text: "the object is out." });
    expect(parseNpcReply("## ABANDON: the stick is too short")).toEqual({ kind: "abandon", text: "the stick is too short" });
    expect(parseNpcReply("IMPOSSIBLE: nothing here can reach it")).toEqual({ kind: "impossible", text: "nothing here can reach it" });
  });
  it("calls anything else malformed, including empty and a plan with no step", () => {
    expect(parseNpcReply("")).toEqual({ kind: "malformed", text: "" });
    expect(parseNpcReply("PLAN: only a plan").kind).toBe("malformed");
    expect(parseNpcReply("I would chew the gum.").kind).toBe("malformed");
  });
  it("drops a leaked think block and end-of-turn token before reading, as the screen did", () => {
    expect(parseNpcReply("<think>hmm</think>STEP: go<|eot|>")).toEqual({ kind: "step", plan: "", step: "go" });
  });
});

describe("ollamaNpcModel -- Gemma-4-31B on Ollama, thinking off, 8k context (never exercised live here)", () => {
  it("takes its base URL from OWN_NPC_BASE_URL and nowhere else", () => {
    expect(npcBaseUrlFromEnv({ OWN_NPC_BASE_URL: "http://ollama.test:11434/" })).toBe("http://ollama.test:11434");
    expect(() => npcBaseUrlFromEnv({})).toThrow(/OWN_NPC_BASE_URL/);
  });

  it("posts to the native chat endpoint with think false, temperature 0 and num_ctx 8192, as the screen measured", async () => {
    const bodies: unknown[] = [];
    const fetchFn = (async (url: string, init: RequestInit) => {
      bodies.push({ url, body: JSON.parse(String(init.body)) });
      return new Response(JSON.stringify({ message: { content: "STEP: x", thinking: "" }, prompt_eval_count: 10, eval_count: 3, done_reason: "stop" }), { status: 200 });
    }) as unknown as typeof fetch;
    const model = ollamaNpcModel({ baseUrl: "http://ollama.test:11434", fetchFn });
    const reply = await model([{ role: "system", content: "s" }, { role: "user", content: "u" }]);
    expect(NPC_MODEL_ID).toBe("gemma4:31b");
    expect(bodies[0]).toEqual({
      url: "http://ollama.test:11434/api/chat",
      body: { model: "gemma4:31b", messages: [{ role: "system", content: "s" }, { role: "user", content: "u" }], stream: false, think: false, keep_alive: "10m", options: { temperature: 0, num_ctx: 8192 } },
    });
    expect(reply).toMatchObject({ text: "STEP: x", meta: { promptTokens: 10, completionTokens: 3, doneReason: "stop", reasoningChars: 0 } });
  });

  it("throws on a non-200, so the loop records it rather than reading an empty reply as a move", async () => {
    const fetchFn = (async () => new Response("no", { status: 500 })) as unknown as typeof fetch;
    await expect(ollamaNpcModel({ baseUrl: "http://ollama.test:11434", fetchFn })([])).rejects.toThrow(/500/);
  });
});

describe("preflightCard -- never evict another tenant's model silently (CLAUDE.md)", () => {
  const ps = (names: string[]) => (async () => new Response(JSON.stringify({ models: names.map((name) => ({ name })) }), { status: 200 })) as unknown as typeof fetch;
  it("passes when nothing, or only the NPC model, is loaded", async () => {
    await expect(preflightCard({ baseUrl: "http://o.test", fetchFn: ps([]) })).resolves.toEqual({ loaded: [], displaced: [] });
    await expect(preflightCard({ baseUrl: "http://o.test", fetchFn: ps(["gemma4:31b"]) })).resolves.toMatchObject({ displaced: [] });
  });
  it("refuses while any other model is loaded, unless the owner named it as one this run may displace", async () => {
    await expect(preflightCard({ baseUrl: "http://o.test", fetchFn: ps(["muse-glimmer:30b"]) })).rejects.toThrow(/muse-glimmer:30b/);
    await expect(preflightCard({ baseUrl: "http://o.test", fetchFn: ps(["muse-glimmer:30b"]), mayDisplace: ["muse-glimmer:30b"] })).resolves.toEqual({ loaded: ["muse-glimmer:30b"], displaced: ["muse-glimmer:30b"] });
  });
});

describe("warmNpcModel -- load the NPC once, under a load-sized timeout, before the first timed call (npc-minds#1)", () => {
  /** A fake Ollama: records each call; /api/ps reports `resident` after a load. */
  const fake = (opts: { resident?: boolean; loadStatus?: number } = {}) => {
    const calls: { url: string; body: unknown; hasSignal: boolean }[] = [];
    let loaded = false;
    const fn = (async (url: string, init?: RequestInit) => {
      calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null, hasSignal: !!init?.signal });
      if (url.endsWith("/api/generate")) {
        loaded = opts.resident ?? true;
        return new Response(JSON.stringify({ done: true, done_reason: "load" }), { status: opts.loadStatus ?? 200 });
      }
      return new Response(JSON.stringify({ models: loaded ? [{ name: "gemma4:31b" }] : [] }), { status: 200 });
    }) as typeof fetch;
    return { fn, calls };
  };

  it("sends one load-only request (no prompt, no chat) with the run's keep_alive, then confirms the model is resident", async () => {
    const { fn, calls } = fake();
    await expect(warmNpcModel({ baseUrl: "http://o.test", fetchFn: fn })).resolves.toMatchObject({ model: NPC_MODEL_ID });
    expect(calls.map((c) => c.url)).toEqual(["http://o.test/api/generate", "http://o.test/api/ps"]);
    expect(calls[0].body).toEqual({ model: NPC_MODEL_ID, keep_alive: "10m" });
    expect(calls[0].hasSignal).toBe(true);
  });

  it("allows a load minutes, not the 40 s a turn gets", () => {
    expect(NPC_WARM_TIMEOUT_MS).toBeGreaterThanOrEqual(300_000);
  });

  it("refuses to start when the load fails or the model is not resident after it", async () => {
    await expect(warmNpcModel({ baseUrl: "http://o.test", fetchFn: fake({ loadStatus: 500 }).fn })).rejects.toThrow(/HTTP 500/);
    await expect(warmNpcModel({ baseUrl: "http://o.test", fetchFn: fake({ resident: false }).fn })).rejects.toThrow(/not resident/);
  });
});

describe("scriptedNpc", () => {
  it("replays its script and records every message list it was shown", async () => {
    const npc = scriptedNpc(["STEP: a", "DONE: b"]);
    await npc([{ role: "user", content: "1" }]);
    const r = await npc([{ role: "user", content: "2" }]);
    expect(r.text).toBe("DONE: b");
    expect(npc.seen.map((m) => m[0].content)).toEqual(["1", "2"]);
    await expect(npc([])).rejects.toThrow(/exhausted/);
  });
});

describe("ollamaNpcModel errors are transport errors", () => {
  it("marks an HTTP 5xx retryable and a 4xx not", async () => {
    const { TransportError } = await import("../../infra/retry.js");
    for (const [status, retryable] of [[500, true], [503, true], [404, false]] as const) {
      const fetchFn = (async () => new Response("x", { status })) as unknown as typeof fetch;
      const err = await ollamaNpcModel({ baseUrl: "http://ollama.test", fetchFn })([]).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(TransportError);
      expect((err as InstanceType<typeof TransportError>).retryable).toBe(retryable);
    }
  });
});

describe("G7: a delivered reply with a plan and an ending but no step reads as that ending", () => {
  it("reads PLAN then DONE as done, and PLAN then ABANDON or IMPOSSIBLE likewise", () => {
    expect(parseNpcReply("PLAN: I built it.\n\nDONE: the pathway is finished.")).toEqual({ kind: "done", text: "the pathway is finished." });
    expect(parseNpcReply("PLAN: x\nABANDON: too short")).toEqual({ kind: "abandon", text: "too short" });
    expect(parseNpcReply("PLAN: x\n**IMPOSSIBLE:** no")).toEqual({ kind: "impossible", text: "no" });
  });
  it("G7b: a STEP followed by a DONE is that step, then done", () => {
    expect(parseNpcReply("PLAN: x\nSTEP: do it\n\nDONE: finished.")).toEqual({ kind: "step", plan: "x", step: "do it", thenDone: "finished." });
    expect(parseNpcReply("STEP: do it")).toEqual({ kind: "step", plan: "", step: "do it" });
  });
});

describe("one context size for every chair on the card", () => {
  it("the NPC and its warm-up can name the context, since Ollama reloads a model when it changes", async () => {
    const bodies: { options?: { num_ctx?: number } }[] = [];
    const fetchFn = (async (url: string, init?: RequestInit) => {
      if (init?.body) bodies.push(JSON.parse(String(init.body)) as { options?: { num_ctx?: number } });
      if (String(url).endsWith("/api/ps")) return new Response(JSON.stringify({ models: [{ name: "gemma4:31b" }] }));
      return new Response(JSON.stringify({ message: { content: "STEP: x" } }));
    }) as typeof fetch;
    await ollamaNpcModel({ baseUrl: "http://x", fetchFn, numCtx: 16384 })([{ role: "user", content: "hi" }]);
    await warmNpcModel({ baseUrl: "http://x", fetchFn, numCtx: 16384 });
    expect(bodies.map((b) => b.options?.num_ctx)).toEqual([16384, 16384]);
    await ollamaNpcModel({ baseUrl: "http://x", fetchFn })([{ role: "user", content: "hi" }]);
    expect(bodies[2].options?.num_ctx).toBe(8192);
  });
});
