import type { RangedCitation, ReadRequest, ReaderTransport, TransportAnswer } from "run-dmcp";
import { InfraError } from "../infra/retry.js";
import { REFEREE_SYSTEM, buildRefereePrompt } from "./prompt.js";

/**
 * A referee MODEL is a plain async function: a system prompt and a user prompt in, text out. The
 * keyless `claude` CLI (`claudeCli.ts`) is the real one; tests hand in their own. `modelTransport`
 * turns one into a run-dmcp `ReaderTransport`: it builds the prompt, calls the model, and reads a JSON
 * array of keyed answers out of the reply. It never reads what an answer says -- the engine checks each
 * citation, and the caller decides what a key means. Failure is an empty answer list, never a throw,
 * so the turn reader's safe defaults take over and the exchange record says why.
 */
export interface ModelReply {
  text: string;
  meta: Record<string, unknown>;
}
export type RefereeModel = (request: { system: string; prompt: string }) => Promise<ModelReply>;

export interface RefereeExchange {
  system: string;
  prompt: string;
  reply: string | null;
  meta: Record<string, unknown>;
  error: string | null;
  ms: number;
}

/** The first JSON array in a reply: the whole text if it parses as one, else a bracket scan that
 *  skips strings. Syntax only. */
export function firstJsonArray(text: string): unknown[] | null {
  try {
    const whole = JSON.parse(text);
    if (Array.isArray(whole)) return whole;
  } catch {
    // fall through to the scan.
  }
  for (let start = text.indexOf("["); start !== -1; start = text.indexOf("[", start + 1)) {
    let depth = 0;
    let inString = false;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (ch === "\\") i++;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === "[") depth++;
      else if (ch === "]" && --depth === 0) {
        try {
          const parsed = JSON.parse(text.slice(start, i + 1));
          if (Array.isArray(parsed)) return parsed;
        } catch {
          // try the next opening bracket.
        }
        break;
      }
    }
  }
  return null;
}

function coerce(raw: unknown[]): TransportAnswer[] {
  const out: TransportAnswer[] = [];
  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) continue;
    const r = entry as Record<string, unknown>;
    const c = r.citation as Record<string, unknown> | undefined;
    if (typeof r.questionId !== "string" || typeof r.answerKey !== "string" || !c || typeof c.sourceId !== "string") continue;
    if (c.from !== undefined || c.to !== undefined) {
      // Handed on as given; the engine rebuilds the range, clamps an overshoot and names a bad one.
      out.push({ questionId: r.questionId, answerKey: r.answerKey, citation: { sourceId: c.sourceId, from: c.from, to: c.to } as RangedCitation });
    } else if (typeof c.quote === "string") {
      out.push({ questionId: r.questionId, answerKey: r.answerKey, citation: { sourceId: c.sourceId, quote: c.quote } });
    }
  }
  return out;
}

/** A ReaderTransport that also reports, once, a model that failed to DELIVER a reply. The engine's turn
 *  reader swallows anything a rung throws, so the failure is held here and `createReferee` raises it
 *  after the read: a referee that never answered aborts the problem; it never becomes a safe default. */
export type ModelReaderTransport = ReaderTransport & { takeInfraFailure: () => InfraError | null };

/** `system`: the step referee's prompt by default; whole-attempt judgements pass WHOLE_ATTEMPT_SYSTEM (prompt.ts). */
export function modelTransport(model: RefereeModel, onExchange?: (e: RefereeExchange) => void, system: string = REFEREE_SYSTEM): ModelReaderTransport {
  let failure: InfraError | null = null;
  const transport = async (request: ReadRequest) => {
    const prompt = buildRefereePrompt(request);
    const start = Date.now();
    let reply: ModelReply | null = null;
    let error: string | null = null;
    let answers: TransportAnswer[] = [];
    try {
      reply = await model({ system, prompt });
      const parsed = firstJsonArray(reply.text);
      if (parsed === null) error = "no JSON array of answers in the reply";
      else answers = coerce(parsed);
    } catch (e) {
      error = String(e);
      if (reply === null) failure = e instanceof InfraError ? e : new InfraError("referee", 1, e instanceof Error ? `${e.name}: ${e.message}` : String(e));
    }
    onExchange?.({ system, prompt, reply: reply?.text ?? null, meta: reply?.meta ?? {}, error, ms: Date.now() - start });
    return answers;
  };
  return Object.assign(transport, {
    takeInfraFailure: () => {
      const f = failure;
      failure = null;
      return f;
    },
  });
}
