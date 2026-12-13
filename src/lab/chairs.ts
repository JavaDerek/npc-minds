import { AuthorTransportError, type AuthorModel } from "../author/author.js";
import { TransportError } from "../infra/retry.js";
import { NPC_MODEL_ID } from "../npc/ollama.js";
import type { ChatMessage } from "../npc/model.js";
import type { RefereeModel } from "../referee/transport.js";

/**
 * Gemma in the author's chair and in the referee's/auditor's, for the lab page only. The chairs of record are
 * the OpenAI author and the Sonnet referee and auditor (CLAUDE.md); a Gemma referee was never measured, so a run
 * on one is a look, not a measurement. The same model as the NPC, thinking off, on the same Ollama host.
 *
 * The context is wider than the NPC's 8192: the author prompt carries the whole lessons ledger and the auditor
 * is shown the problem, the whole world and every checklist line.
 */
export const LAB_NUM_CTX = 16384;
const LAB_TIMEOUT_MS = 300_000;

interface ChatCall {
  baseUrl: string;
  model?: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

async function chat(options: ChatCall, messages: readonly ChatMessage[], format?: "json"): Promise<{ text: string; meta: Record<string, unknown> }> {
  const fetchFn = options.fetchFn ?? fetch;
  const model = options.model ?? NPC_MODEL_ID;
  const started = Date.now();
  const response = await fetchFn(`${options.baseUrl}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model, messages, stream: false, think: false, keep_alive: "10m", ...(format ? { format } : {}), options: { temperature: 0, num_ctx: LAB_NUM_CTX } }),
    signal: AbortSignal.timeout(options.timeoutMs ?? LAB_TIMEOUT_MS),
  });
  if (!response.ok) throw new TransportError(`${model}: HTTP ${response.status} from ${options.baseUrl}/api/chat`, response.status >= 500);
  const d = (await response.json()) as { message?: { content?: string }; prompt_eval_count?: number; eval_count?: number };
  return { text: d.message?.content ?? "", meta: { model, usage: { prompt_tokens: d.prompt_eval_count ?? 0, completion_tokens: d.eval_count ?? 0 }, ms: Date.now() - started } };
}

export function ollamaAuthorModel(options: ChatCall): AuthorModel {
  return async (messages) => {
    try {
      return await chat(options, messages, "json");
    } catch (e) {
      // A missing model or a refused request will not get better on a retry; a 5xx or a timeout may.
      if (e instanceof TransportError && !e.retryable) throw new AuthorTransportError(e.message, true);
      throw e;
    }
  };
}

export function ollamaRefereeModel(options: ChatCall): RefereeModel {
  return ({ system, prompt }) =>
    chat(options, [
      { role: "system", content: system },
      { role: "user", content: prompt },
    ]);
}

/** The model the lab's Fable author chair asks the claude CLI for, pinned by id like the referee's (owner, 2026-11-03). */
export const FABLE_AUTHOR_ID = "claude-fable-5-1";

/**
 * An author chair over any one-shot model (the keyless claude CLI in the lab): the system message is the system
 * prompt, and the turns after it become the prompt. A lone user message goes through unchanged; after a retry the
 * earlier turns are shown in order with their roles, ending on the latest user message.
 */
export function claudeAuthorModel(oneShot: RefereeModel): AuthorModel {
  return async (messages) => {
    const [first, ...turns] = messages;
    if (!first || first.role !== "system") throw new Error("author: the conversation must begin with a system message");
    const prompt = turns.length === 1 ? turns[0].content : turns.map((m) => `[${m.role}]\n${m.content}`).join("\n\n");
    return oneShot({ system: first.content, prompt });
  };
}
