import { describe, expect, it } from "vitest";
import { AUTHOR_MODEL_ID, OPENAI_CHAT_URL, openAiAuthorModel, openAiKeyFromEnv } from "../openai.js";

const KEY = "sk-test-secret-value";

function fakeFetch(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { fetchFn, calls };
}

const reply = (content: string, model = AUTHOR_MODEL_ID) => ({ id: "chatcmpl-1", model, choices: [{ message: { content } }], usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 } });

describe("openAiAuthorModel -- the D3 author, pinned by id (never exercised in tests)", () => {
  it("pins gpt-5.5-2026-04-23", () => {
    expect(AUTHOR_MODEL_ID).toBe("gpt-5.5-2026-04-23");
  });

  it("reads the key from OPENAI_API_KEY only", () => {
    expect(openAiKeyFromEnv({ OPENAI_API_KEY: KEY })).toBe(KEY);
    expect(() => openAiKeyFromEnv({})).toThrow(/OPENAI_API_KEY/);
  });

  it("posts the messages to chat completions with the pinned model and a JSON-object response format", async () => {
    const { fetchFn, calls } = fakeFetch(200, reply('{"a":1}'));
    const r = await openAiAuthorModel({ apiKey: KEY, fetchFn })([{ role: "system", content: "s" }, { role: "user", content: "u" }]);
    expect(calls[0].url).toBe(OPENAI_CHAT_URL);
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe(`Bearer ${KEY}`);
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ model: AUTHOR_MODEL_ID, messages: [{ role: "system", content: "s" }, { role: "user", content: "u" }], response_format: { type: "json_object" } });
    expect(r.text).toBe('{"a":1}');
    expect(r.meta).toMatchObject({ responseModel: AUTHOR_MODEL_ID, responseId: "chatcmpl-1", usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 } });
  });

  it("refuses a reply the API attributes to any other model", async () => {
    const { fetchFn } = fakeFetch(200, reply("{}", "gpt-5.5"));
    await expect(openAiAuthorModel({ apiKey: KEY, fetchFn })([])).rejects.toThrow(/pinned/);
  });

  it("throws on an HTTP error, and never puts the key in the message", async () => {
    const { fetchFn } = fakeFetch(401, { error: { message: `bad key ${KEY}` } });
    const err = await openAiAuthorModel({ apiKey: KEY, fetchFn })([]).catch((e: Error) => e);
    expect(String(err)).toMatch(/401/);
    expect(String(err)).not.toContain(KEY);
  });
});

describe("fatal versus retryable", () => {
  it("marks quota exhaustion, auth and permission errors fatal, and a server error retryable", async () => {
    const { AuthorTransportError } = await import("../author.js");
    for (const [status, fatal] of [[429, true], [401, true], [403, true], [500, false]] as const) {
      const body = status === 429 ? { error: { code: "credit_balance_exhausted", type: "insufficient_quota" } } : { error: {} };
      const { fetchFn } = fakeFetch(status, body);
      const err = await openAiAuthorModel({ apiKey: KEY, fetchFn })([]).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(AuthorTransportError);
      expect((err as InstanceType<typeof AuthorTransportError>).fatal).toBe(fatal);
    }
  });
});
