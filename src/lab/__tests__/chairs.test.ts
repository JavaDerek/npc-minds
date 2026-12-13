import { describe, expect, it } from "vitest";
import { claudeAuthorModel, FABLE_AUTHOR_ID, ollamaAuthorModel, ollamaRefereeModel } from "../chairs.js";

const okFetch = (text: string, seen: { url: string; body: Record<string, unknown> }[]): typeof fetch =>
  (async (url: string, init: { body: string }) => {
    seen.push({ url, body: JSON.parse(init.body) });
    return { ok: true, status: 200, json: async () => ({ message: { content: text }, prompt_eval_count: 5, eval_count: 7 }) };
  }) as unknown as typeof fetch;

describe("Gemma as the author and as a referee/auditor", () => {
  it("the author is asked for a JSON object, thinking off, a context wide enough for the lessons prompt", async () => {
    const seen: { url: string; body: Record<string, unknown> }[] = [];
    const model = ollamaAuthorModel({ baseUrl: "http://h:11434", fetchFn: okFetch("{}", seen) });
    const reply = await model([{ role: "system", content: "s" }, { role: "user", content: "u" }]);
    expect(reply.text).toBe("{}");
    expect(seen[0].url).toBe("http://h:11434/api/chat");
    expect(seen[0].body).toMatchObject({ model: "gemma4:31b", think: false, format: "json", stream: false });
    expect((seen[0].body.options as { num_ctx: number }).num_ctx).toBeGreaterThanOrEqual(16384);
    expect(seen[0].body.messages).toEqual([{ role: "system", content: "s" }, { role: "user", content: "u" }]);
  });

  it("the referee takes a system and a prompt, forces no format (its answer is an array), thinking off", async () => {
    const seen: { url: string; body: Record<string, unknown> }[] = [];
    const model = ollamaRefereeModel({ baseUrl: "http://h:11434", fetchFn: okFetch("[]", seen) });
    const reply = await model({ system: "sys", prompt: "p" });
    expect(reply.text).toBe("[]");
    expect(seen[0].body).toMatchObject({ think: false, messages: [{ role: "system", content: "sys" }, { role: "user", content: "p" }] });
    expect(seen[0].body.format).toBeUndefined();
  });

  it("an HTTP failure is a transport error, not an empty reply", async () => {
    const bad = (async () => ({ ok: false, status: 500, json: async () => ({}) })) as unknown as typeof fetch;
    await expect(ollamaRefereeModel({ baseUrl: "http://h", fetchFn: bad })({ system: "s", prompt: "p" })).rejects.toThrow(/HTTP 500/);
  });
});

describe("Fable as the author, through the keyless claude CLI (owner, 2026-11-03: authoring is a one-time expense)", () => {
  it("is pinned by id and is the model the claude CLI is asked for", () => {
    expect(FABLE_AUTHOR_ID).toBe("claude-fable-5-1");
  });

  it("sends the system message as the system prompt and a lone user message as the prompt, unchanged", async () => {
    const seen: { system: string; prompt: string }[] = [];
    const model = claudeAuthorModel(async (r) => (seen.push(r), { text: "{}", meta: { ms: 1 } }));
    const reply = await model([{ role: "system", content: "sys" }, { role: "user", content: "the problem" }]);
    expect(seen).toEqual([{ system: "sys", prompt: "the problem" }]);
    expect(reply.text).toBe("{}");
  });

  it("on a retry, shows the earlier turns in order with their roles, ending on the latest user message", async () => {
    const seen: { system: string; prompt: string }[] = [];
    const model = claudeAuthorModel(async (r) => (seen.push(r), { text: "{}", meta: {} }));
    await model([
      { role: "system", content: "sys" },
      { role: "user", content: "the problem" },
      { role: "assistant", content: "{bad}" },
      { role: "user", content: "fix goal" },
    ]);
    expect(seen[0].system).toBe("sys");
    const p = seen[0].prompt;
    expect(p.indexOf("the problem")).toBeLessThan(p.indexOf("{bad}"));
    expect(p.indexOf("{bad}")).toBeLessThan(p.indexOf("fix goal"));
    expect(p.trimEnd().endsWith("fix goal")).toBe(true);
    expect(p).toMatch(/assistant/i);
  });

  it("refuses a conversation with no system message rather than guessing", async () => {
    const model = claudeAuthorModel(async () => ({ text: "{}", meta: {} }));
    await expect(model([{ role: "user", content: "u" }])).rejects.toThrow(/system/);
  });
});
