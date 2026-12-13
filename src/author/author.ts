import { parseWorld, WORLD_SCHEMA_ID, type World } from "../world/schema.js";
import { buildAuthorMessages, AUTHOR_PROMPT_VERSION, AUTHOR_SYSTEM, type BrokenLesson } from "./prompt.js";

/**
 * The world author (D3). A model turns messages into text; `authorWithRetries` asks it for a world
 * BODY (scene, person, places, items, goal) from the problem text only, then stamps the provenance in
 * code -- the problem text, the pinned model id, the prompt version, the time -- so a world can never
 * misreport what it was authored from or by. Whatever provenance the model wrote is discarded. Every
 * world goes through the same `parseWorld` as every other.
 *
 * A malformed reply (no JSON object, or one the validator refuses) is retried AT MOST TWICE, each
 * retry telling the model only what the validator said; after that the problem is recorded as an
 * authoring failure. Nothing is ever fixed by hand. Every call's messages, raw reply, usage and error
 * go into the provenance record, which is committed beside the world.
 */
export interface AuthorReply {
  text: string;
  meta: Record<string, unknown>;
}
export type AuthorMessage = { role: "system" | "user" | "assistant"; content: string };
export type AuthorModel = (messages: AuthorMessage[]) => Promise<AuthorReply>;

export interface ProblemRef {
  dataset: string;
  problemId: string;
  problemText: string;
}

export const MAX_AUTHOR_RETRIES = 2;

/** A transport failure. `fatal` (no credit, bad key, no permission) stops the whole authoring run at
 *  once and records nothing: it says nothing about the problem, so it must never be filed as an
 *  authoring failure. A retryable one (a server error) spends a try like a malformed reply. */
export class AuthorTransportError extends Error {
  constructor(
    message: string,
    public readonly fatal: boolean
  ) {
    super(message);
    this.name = "AuthorTransportError";
  }
}

/** The first top-level JSON object in a reply (a fenced block is fine). Syntax only. */
export function firstJsonObject(text: string): unknown {
  for (let start = text.indexOf("{"); start !== -1; start = text.indexOf("{", start + 1)) {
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
      else if (ch === "{") depth++;
      else if (ch === "}" && --depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1));
        } catch {
          break;
        }
      }
    }
  }
  throw new Error("author: no JSON object in the reply");
}

/** A model's reply as a validated world, with provenance stamped by code. Throws naming the fault. */
export function worldFromReply(reply: string, modelId: string, problem: ProblemRef, at: string): World {
  const raw = firstJsonObject(reply) as Record<string, unknown>;
  return parseWorld({
    schema: WORLD_SCHEMA_ID,
    id: `${problem.dataset.toLowerCase()}-${problem.problemId}`,
    source: { dataset: problem.dataset, problemId: problem.problemId, problemText: problem.problemText },
    author: { kind: "model", model: modelId, promptVersion: AUTHOR_PROMPT_VERSION, at },
    scene: raw.scene,
    person: raw.person,
    places: raw.places,
    items: raw.items,
    goal: raw.goal,
  });
}

export interface AuthorCall {
  messages: AuthorMessage[];
  rawReply: string | null;
  meta: Record<string, unknown>;
  error: string | null;
}

export interface Provenance {
  status: "authored" | "failed";
  modelId: string;
  promptVersion: string;
  systemPrompt: string;
  problem: ProblemRef;
  at: string;
  calls: AuthorCall[];
  usage: Record<string, number>;
}

export interface AuthorResult {
  status: "authored" | "failed";
  world: World | null;
  provenance: Provenance;
}

function addUsage(total: Record<string, number>, usage: unknown): void {
  if (typeof usage !== "object" || usage === null) return;
  for (const [k, v] of Object.entries(usage)) if (typeof v === "number") total[k] = (total[k] ?? 0) + v;
}

export async function authorWithRetries(options: { model: AuthorModel; modelId: string; problem: ProblemRef; now?: () => string; broken?: readonly BrokenLesson[] }): Promise<AuthorResult> {
  if (!options.modelId) throw new Error("author: a pinned model id is required (D3: recorded with each world)");
  const at = (options.now ?? (() => new Date().toISOString()))();
  const calls: AuthorCall[] = [];
  const usage: Record<string, number> = {};
  let messages: AuthorMessage[] = buildAuthorMessages(options.problem.problemText, options.broken);
  for (let attempt = 0; attempt <= MAX_AUTHOR_RETRIES; attempt++) {
    const call: AuthorCall = { messages: messages.map((m) => ({ ...m })), rawReply: null, meta: {}, error: null };
    calls.push(call);
    try {
      const reply = await options.model(call.messages);
      call.rawReply = reply.text;
      call.meta = reply.meta;
      addUsage(usage, reply.meta.usage);
      const world = worldFromReply(reply.text, options.modelId, options.problem, at);
      const provenance: Provenance = { status: "authored", modelId: options.modelId, promptVersion: AUTHOR_PROMPT_VERSION, systemPrompt: AUTHOR_SYSTEM, problem: options.problem, at, calls, usage };
      return { status: "authored", world, provenance };
    } catch (e) {
      if (e instanceof AuthorTransportError && e.fatal) throw e;
      call.error = String(e);
      if (call.rawReply !== null) {
        messages = [
          ...messages,
          { role: "assistant", content: call.rawReply },
          { role: "user", content: `That reply could not be used: ${call.error}\nReply again with the whole corrected JSON object only.` },
        ];
      }
    }
  }
  return { status: "failed", world: null, provenance: { status: "failed", modelId: options.modelId, promptVersion: AUTHOR_PROMPT_VERSION, systemPrompt: AUTHOR_SYSTEM, problem: options.problem, at, calls, usage } };
}

/** One call, no retries: a world or a thrown fault. */
export async function authorWorld(options: { model: AuthorModel; modelId: string; problem: ProblemRef; now?: () => string }): Promise<World> {
  if (!options.modelId) throw new Error("author: a pinned model id is required (D3: recorded with each world)");
  const reply = await options.model(buildAuthorMessages(options.problem.problemText));
  return worldFromReply(reply.text, options.modelId, options.problem, (options.now ?? (() => new Date().toISOString()))());
}
