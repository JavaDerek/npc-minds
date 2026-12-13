import { describe, expect, it } from "vitest";
import { fixture } from "../../world/__fixtures__/index.js";
import { authorWithRetries, MAX_AUTHOR_RETRIES } from "../author.js";
import { AUTHOR_PROMPT_VERSION, AUTHOR_SYSTEM } from "../prompt.js";
import { scriptedAuthorModel } from "../scripted.js";

const problem = { dataset: "MacGyver", problemId: "1890", problemText: fixture("macgyver-1890").source.problemText };
const body = () => {
  const { scene, person, places, items, goal } = fixture("macgyver-1890");
  return JSON.stringify({ scene, person, places, items, goal });
};

describe("authorWithRetries -- a malformed reply is retried at most twice, then recorded as a failure, never hand-fixed", () => {
  it("allows exactly two retries", () => {
    expect(MAX_AUTHOR_RETRIES).toBe(2);
  });

  it("retries a malformed reply, telling the model only what the validator said, and keeps every raw reply", async () => {
    const model = scriptedAuthorModel(["not json", body()]);
    const r = await authorWithRetries({ model, modelId: "m", problem, now: () => "T" });
    expect(r.status).toBe("authored");
    expect(r.world?.id).toBe("macgyver-1890");
    expect(r.provenance.calls).toHaveLength(2);
    expect(r.provenance.calls[0]).toMatchObject({ rawReply: "not json", error: expect.stringMatching(/JSON/) });
    expect(r.provenance.calls[1].messages.at(-1)?.content).toContain("no JSON object");
    expect(r.provenance.calls[1].messages[1].content).toContain(problem.problemText);
    expect(r.provenance).toMatchObject({ modelId: "m", promptVersion: AUTHOR_PROMPT_VERSION, systemPrompt: AUTHOR_SYSTEM, problem, status: "authored" });
  });

  it("records an authoring failure after the third malformed reply, with no world", async () => {
    const bad = JSON.stringify({ ...JSON.parse(body()), goal: { all: [{ item: "nope", at: "you" }] } });
    const r = await authorWithRetries({ model: scriptedAuthorModel([bad, bad, bad, body()]), modelId: "m", problem });
    expect(r.status).toBe("failed");
    expect(r.world).toBeNull();
    expect(r.provenance.calls).toHaveLength(3);
    expect(r.provenance.calls.every((c) => /nope/.test(c.error ?? ""))).toBe(true);
  });

  it("counts a transport error as a try, and totals the usage the API reported", async () => {
    let n = 0;
    const model = async () => {
      if (n++ === 0) throw new Error("HTTP 500");
      return { text: body(), meta: { usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } } };
    };
    const r = await authorWithRetries({ model, modelId: "m", problem });
    expect(r.status).toBe("authored");
    expect(r.provenance.calls[0]).toMatchObject({ rawReply: null, error: "Error: HTTP 500" });
    expect(r.provenance.usage).toEqual({ prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 });
  });
});

describe("a fatal transport error is not an authoring failure", () => {
  it("stops at once and records nothing, so a billing or auth problem is never filed as a bad world", async () => {
    const { AuthorTransportError } = await import("../author.js");
    const model = async () => {
      throw new AuthorTransportError("OpenAI HTTP 429: credit_balance_exhausted", true);
    };
    await expect(authorWithRetries({ model, modelId: "m", problem })).rejects.toThrow(/429/);
  });
});
