import { NPC_TIMEOUT_MS, TransportError } from "../infra/retry.js";
import type { ChatMessage, NpcModel } from "./model.js";

/**
 * The NPC chair on an OpenAI-compatible chat API (DeepInfra), for one experiment: does a much stronger player close
 * the gap to prose (Derek, 2026-10-19)? Gemma on Ollama stays the chair of record (DESIGN §4/§8); this one is chosen
 * only by OWN_NPC_PROVIDER=openai-compat and is never a default. Temperature 0 like Gemma's. A reasoning model may put
 * its thinking first in a <think> block; the protocol reads the reply by its leading label, so the block is dropped
 * (its length is kept in meta). Tests inject `fetchFn`; no test calls the API.
 */
export function openAiCompatNpcModel(options: { baseUrl: string; apiKey: string; model: string; fetchFn?: typeof fetch; timeoutMs?: number }): NpcModel {
  const fetchFn = options.fetchFn ?? fetch;
  return async (messages: readonly ChatMessage[]) => {
    const started = Date.now();
    const url = `${options.baseUrl}/chat/completions`;
    const response = await fetchFn(url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${options.apiKey}` },
      body: JSON.stringify({ model: options.model, messages, temperature: 0, max_tokens: 2048 }),
      signal: AbortSignal.timeout(options.timeoutMs ?? NPC_TIMEOUT_MS),
    });
    if (!response.ok) throw new TransportError(`NPC model: HTTP ${response.status} from ${url}`, response.status >= 500 || response.status === 429);
    const d = (await response.json()) as {
      choices?: { message?: { content?: string; reasoning_content?: string }; finish_reason?: string }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const raw = d.choices?.[0]?.message?.content ?? "";
    const think = /^\s*<think>[\s\S]*?<\/think>\s*/.exec(raw);
    const text = think ? raw.slice(think[0].length) : raw;
    return {
      text,
      meta: {
        model: options.model,
        promptTokens: d.usage?.prompt_tokens ?? null,
        completionTokens: d.usage?.completion_tokens ?? null,
        doneReason: d.choices?.[0]?.finish_reason ?? null,
        reasoningChars: (think?.[0].length ?? 0) + (d.choices?.[0]?.message?.reasoning_content ?? "").length,
        ms: Date.now() - started,
      },
    };
  };
}

export type NpcChoice = { provider: "ollama" } | { provider: "openai-compat"; model: string; baseUrl: string; apiKey: string };

/** Which NPC chair a run uses: Ollama (Gemma) unless OWN_NPC_PROVIDER=openai-compat names the experiment. */
export function npcFromEnv(env: Readonly<Record<string, string | undefined>> = process.env): NpcChoice {
  if (env.OWN_NPC_PROVIDER !== "openai-compat") return { provider: "ollama" };
  if (!env.OWN_NPC_MODEL) throw new Error("OWN_NPC_PROVIDER=openai-compat needs OWN_NPC_MODEL (the model id)");
  if (!env.DEEPINFRA_API_KEY) throw new Error("OWN_NPC_PROVIDER=openai-compat needs DEEPINFRA_API_KEY in the environment");
  return { provider: "openai-compat", model: env.OWN_NPC_MODEL, baseUrl: env.OWN_NPC_API_BASE ?? "https://api.deepinfra.com/v1/openai", apiKey: env.DEEPINFRA_API_KEY };
}
