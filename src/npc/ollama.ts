import { NPC_TIMEOUT_MS, TransportError } from "../infra/retry.js";
import type { ChatMessage, NpcModel } from "./model.js";

/**
 * The NPC chair (DESIGN §4/§8): Gemma-4-31B Q4_K_M on Ollama, THINKING OFF, context 8k, temperature 0.
 *
 * HOW THINKING IS SWITCHED OFF. docs/ARCHITECTURE.md §5 says Gemma's thinking is an on/off switch
 * natively; the 2026-10-15 screen's local numbers (18 / 20 / 22 of 24) were measured with Ollama's
 * NATIVE `/api/chat` and `think: false` (screen.py's `ollama()`), so this sends exactly that. The
 * OpenAI-compatible endpoint's switch was never measured for Gemma, and the-prisoner recorded that the
 * field changed meaning with every runtime move (OPEN-VARIANT §75.6) -- so it is not used here.
 * `num_ctx` 8192 keeps the model wholly on the 4090 (§5).
 *
 * THE HOST IS NEVER IN SOURCE. The base URL comes from `OWN_NPC_BASE_URL` (the GPU host's LAN or VPN
 * name). Ask Derek before any run: loading Gemma evicts another tenant's
 * production model, and `preflightCard` refuses to start while one is loaded that he has not named.
 *
 * Not exercised live in step 1: every test injects `fetchFn`.
 */
export const NPC_MODEL_ID = "gemma4:31b";
export const NPC_NUM_CTX = 8192;
/** A cold load from disk can take minutes; a turn gets NPC_TIMEOUT_MS (npc-minds#1). */
export const NPC_WARM_TIMEOUT_MS = 600_000;

export function npcBaseUrlFromEnv(env: Readonly<Record<string, string | undefined>> = process.env): string {
  const url = env.OWN_NPC_BASE_URL;
  if (!url) throw new Error("OWN_NPC_BASE_URL is unset: name the Ollama base URL for the NPC (e.g. the LAN or VPN name of the GPU host)");
  return url.replace(/\/+$/, "");
}

/** `numCtx`: the lab runs every chair on one context size, because Ollama reloads a model whose context changes. Measured runs keep NPC_NUM_CTX. */
export function ollamaNpcModel(options: { baseUrl: string; model?: string; fetchFn?: typeof fetch; timeoutMs?: number; numCtx?: number }): NpcModel {
  const fetchFn = options.fetchFn ?? fetch;
  const model = options.model ?? NPC_MODEL_ID;
  return async (messages: readonly ChatMessage[]) => {
    const started = Date.now();
    const response = await fetchFn(`${options.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model, messages, stream: false, think: false, keep_alive: "10m", options: { temperature: 0, num_ctx: options.numCtx ?? NPC_NUM_CTX } }),
      signal: AbortSignal.timeout(options.timeoutMs ?? NPC_TIMEOUT_MS),
    });
    if (!response.ok) throw new TransportError(`NPC model: HTTP ${response.status} from ${options.baseUrl}/api/chat`, response.status >= 500);
    const d = (await response.json()) as { message?: { content?: string; thinking?: string }; prompt_eval_count?: number; eval_count?: number; done_reason?: string };
    return {
      text: d.message?.content ?? "",
      meta: { model, promptTokens: d.prompt_eval_count ?? null, completionTokens: d.eval_count ?? null, doneReason: d.done_reason ?? null, reasoningChars: (d.message?.thinking ?? "").length, ms: Date.now() - started },
    };
  };
}

/**
 * Before a run: what is loaded on the card. Any model other than the NPC's that the owner did not name
 * in `mayDisplace` stops the run -- it belongs to someone else. `displaced` lists the named ones this run
 * will push off the card and must see restored.
 */
export async function preflightCard(options: { baseUrl: string; model?: string; mayDisplace?: readonly string[]; fetchFn?: typeof fetch }): Promise<{ loaded: string[]; displaced: string[] }> {
  const fetchFn = options.fetchFn ?? fetch;
  const model = options.model ?? NPC_MODEL_ID;
  const response = await fetchFn(`${options.baseUrl}/api/ps`);
  if (!response.ok) throw new Error(`preflight: HTTP ${response.status} from ${options.baseUrl}/api/ps`);
  const loaded = (((await response.json()) as { models?: { name?: string }[] }).models ?? []).map((m) => String(m.name));
  const others = loaded.filter((name) => name !== model);
  const foreign = others.filter((name) => !(options.mayDisplace ?? []).includes(name));
  if (foreign.length) throw new Error(`preflight: ${foreign.join(", ")} is loaded and belongs to someone else; ask the owner before displacing it`);
  return { loaded, displaced: others };
}

/**
 * Load the NPC model before the first timed call (npc-minds#1). A turn's timeout (NPC_TIMEOUT_MS) is sized
 * for a turn, not a load: on a cold card it fired mid-load, Ollama ABORTED the load when the client went
 * away, and every retry started the load over. One load-only request (no prompt) under a load-sized
 * timeout, then `/api/ps` must show the model resident, or the run does not start.
 */
export async function warmNpcModel(options: { baseUrl: string; model?: string; fetchFn?: typeof fetch; timeoutMs?: number; numCtx?: number }): Promise<{ model: string; ms: number }> {
  const fetchFn = options.fetchFn ?? fetch;
  const model = options.model ?? NPC_MODEL_ID;
  const started = Date.now();
  const response = await fetchFn(`${options.baseUrl}/api/generate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model, keep_alive: "10m", ...(options.numCtx ? { options: { num_ctx: options.numCtx } } : {}) }),
    signal: AbortSignal.timeout(options.timeoutMs ?? NPC_WARM_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`warm-up: HTTP ${response.status} loading ${model} at ${options.baseUrl}/api/generate`);
  await response.json();
  const ps = await fetchFn(`${options.baseUrl}/api/ps`);
  const loaded = (((await ps.json()) as { models?: { name?: string }[] }).models ?? []).map((m) => String(m.name));
  if (!loaded.includes(model)) throw new Error(`warm-up: ${model} is not resident after loading (loaded: ${loaded.join(", ") || "nothing"})`);
  return { model, ms: Date.now() - started };
}
