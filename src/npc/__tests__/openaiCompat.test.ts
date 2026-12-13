import { describe, expect, it } from "vitest";
import { TransportError } from "../../infra/retry.js";
import { npcFromEnv, openAiCompatNpcModel } from "../openaiCompat.js";

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("openAiCompatNpcModel -- the NPC chair on an OpenAI-compatible API (DeepInfra), for the stronger-player comparison", () => {
  it("posts the chat to /chat/completions with the model, temperature 0 and the bearer key", async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    const npc = openAiCompatNpcModel({
      baseUrl: "https://api.example/v1/openai",
      apiKey: "k-123",
      model: "org/Big-Model",
      fetchFn: (async (url: string, init: RequestInit) => {
        seen = { url, init };
        return reply({ choices: [{ message: { content: "PLAN: x\nSTEP: y" }, finish_reason: "stop" }], usage: { prompt_tokens: 10, completion_tokens: 5 } });
      }) as unknown as typeof fetch,
    });
    const out = await npc([{ role: "user", content: "hi" }]);
    expect(out.text).toBe("PLAN: x\nSTEP: y");
    expect(seen!.url).toBe("https://api.example/v1/openai/chat/completions");
    expect((seen!.init.headers as Record<string, string>).authorization).toBe("Bearer k-123");
    expect(JSON.parse(seen!.init.body as string)).toMatchObject({ model: "org/Big-Model", messages: [{ role: "user", content: "hi" }], temperature: 0 });
    expect(out.meta).toMatchObject({ model: "org/Big-Model", promptTokens: 10, completionTokens: 5, doneReason: "stop" });
  });

  it("drops a leading thinking block, so the reply starts with its protocol label", async () => {
    const npc = openAiCompatNpcModel({ baseUrl: "u", apiKey: "k", model: "m", fetchFn: (async () => reply({ choices: [{ message: { content: "<think>\nweighing it\n</think>\n\nSTEP: lift" } }] })) as unknown as typeof fetch });
    const out = await npc([{ role: "user", content: "hi" }]);
    expect(out.text).toBe("STEP: lift");
    expect(out.meta.reasoningChars).toBeGreaterThan(0);
  });

  it("a server error is a retryable transport error; a client error is not", async () => {
    const at = (status: number) => openAiCompatNpcModel({ baseUrl: "u", apiKey: "k", model: "m", fetchFn: (async () => reply({}, status)) as unknown as typeof fetch });
    await expect(at(503)([{ role: "user", content: "x" }])).rejects.toMatchObject({ retryable: true });
    await expect(at(401)([{ role: "user", content: "x" }])).rejects.toBeInstanceOf(TransportError);
    await expect(at(401)([{ role: "user", content: "x" }])).rejects.toMatchObject({ retryable: false });
  });
});

describe("npcFromEnv -- which NPC chair a run uses", () => {
  it("is Ollama (Gemma) unless OWN_NPC_PROVIDER says otherwise", () => {
    expect(npcFromEnv({ OWN_NPC_BASE_URL: "http://ollama.test:11434" }).provider).toBe("ollama");
  });
  it("is the OpenAI-compatible API with OWN_NPC_PROVIDER=openai-compat, its model and key required", () => {
    const c = npcFromEnv({ OWN_NPC_PROVIDER: "openai-compat", OWN_NPC_MODEL: "org/Big-Model", OWN_NPC_API_BASE: "https://api.example/v1/openai", DEEPINFRA_API_KEY: "k" });
    expect(c).toMatchObject({ provider: "openai-compat", model: "org/Big-Model" });
    expect(() => npcFromEnv({ OWN_NPC_PROVIDER: "openai-compat", OWN_NPC_MODEL: "m" })).toThrow(/DEEPINFRA_API_KEY/);
    expect(() => npcFromEnv({ OWN_NPC_PROVIDER: "openai-compat", DEEPINFRA_API_KEY: "k" })).toThrow(/OWN_NPC_MODEL/);
  });
});
