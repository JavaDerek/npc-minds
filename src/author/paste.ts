import type { World } from "../world/schema.js";
import { firstJsonObject, worldFromReply, type AuthorCall, type Provenance } from "./author.js";
import { lessonLine, lessonsById } from "./lessons.js";
import { AUTHOR_PROMPT_VERSION, AUTHOR_SYSTEM } from "./prompt.js";
import { isProblemSet, PROBLEM_SETS, type ProblemSet } from "../sets.js";

/**
 * The paste route for D3's author (Derek, 2026-10-16): instead of the API, a batch of problems goes to
 * the author through the ChatGPT app by hand, and the reply comes back as a file. The author prompt is
 * the same `AUTHOR_SYSTEM`, verbatim; each world is still validated and stamped in code. What changes is
 * honest in the provenance: the model is whatever the app says it is (`modelLabel`, e.g.
 * "chatgpt-ui:GPT-5.5 Thinking"), not a dated API snapshot, and the call is the whole pasted packet.
 *
 * A world that fails validation is PENDING, not failed: its validator message goes back to the author in
 * a retry packet, in the same chat. The API route's budget holds here too (one call plus at most two
 * retries); after the last call a still-invalid world is failed, never hand-fixed.
 */
export const PASTE_MAX_CALLS = 3;

export interface PasteProblem {
  id: string;
  problem: string;
}

export function buildPastePacket(problems: PasteProblem[]): string {
  const keys = problems.map((p) => `"${p.id}"`).join(", ");
  return `${AUTHOR_SYSTEM}

Below are ${problems.length} separate problems, each with its id. Write one world per problem, treating each as if it were the only problem you were given: nothing from one problem's world may appear in another's.

Reply with ONE JSON object and nothing else. Its keys are exactly the problem ids (${keys}); each value is that problem's world object with the fields described above.

${problems.map((p) => `PROBLEM ${p.id}:\n${p.problem}`).join("\n\n")}`;
}

/**
 * A re-author request: the same packet as a batch, plus the ledger lessons the earlier worlds broke,
 * each by its id and its own ledger text. It takes NO free text, by construction: a correction that is
 * not yet a lesson must be added to `data/authoring-lessons.json` first, which also puts it in the
 * prompt and the checks for every future world (CLAUDE.md).
 */
export function buildReauthorPacket(problems: PasteProblem[], lessonIds: readonly string[]): string {
  if (problems.length === 0) throw new Error("paste: a re-author request names at least one problem");
  const lessons = lessonsById(lessonIds);
  return `${buildPastePacket(problems)}

These were authored before, and their worlds broke the lessons below. Write each world again from its problem text alone, holding to every lesson above and to these in particular:
${lessons.map((l) => `- ${lessonLine(l)}`).join("\n")}`;
}

export const PASTE_SETS = PROBLEM_SETS;
export type PasteSet = ProblemSet;

/**
 * `npm run paste -- reauthor <set> <problemId...> --lessons L2,L5`: problem ids from the set and lesson
 * ids from the ledger, and nothing else. Any other word is free text, and is refused.
 */
export function parseReauthorArgs(args: readonly string[], knownProblemIds: readonly string[]): { set: PasteSet; problemIds: string[]; lessons: string[] } {
  const [set, ...rest] = args;
  if (!isProblemSet(set)) throw new Error(`paste: reauthor needs a set (${PASTE_SETS.join(" or ")}), not '${set ?? ""}'`);
  const problemIds: string[] = [];
  let lessonArg: string | undefined;
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--lessons") lessonArg = rest[++i];
    else if (a.startsWith("--lessons=")) lessonArg = a.slice("--lessons=".length);
    else if (knownProblemIds.includes(a)) {
      if (problemIds.includes(a)) throw new Error(`paste: problem ${a} is named twice`);
      problemIds.push(a);
    } else
      throw new Error(`paste: '${a}' is neither a ${set} problem id nor --lessons; a re-author request takes no free text -- add the correction to data/authoring-lessons.json as a lesson, then cite its id`);
  }
  if (problemIds.length === 0) throw new Error("paste: reauthor names at least one problem id");
  if (lessonArg === undefined) throw new Error("paste: reauthor needs --lessons <ids from data/authoring-lessons.json>, e.g. --lessons L2,L5");
  const lessons = lessonArg.split(",").map((x) => x.trim());
  lessonsById(lessons);
  return { set, problemIds, lessons };
}

export function buildRetryPacket(pending: { problemId: string; error: string }[]): string {
  return `Some of those worlds did not pass the engine's validator. For each problem below, here is the validator's message. Reply with ONE JSON object and nothing else, keyed by these problem ids only, each value the corrected world object for that problem. Change only what the message requires.

${pending.map((p) => `PROBLEM ${p.problemId}: ${p.error}`).join("\n")}`;
}

export interface PasteResult {
  problemId: string;
  status: "authored" | "pending" | "failed";
  world: World | null;
  provenance: Provenance;
}

export function importPasteReply(options: {
  reply: string;
  packet: string;
  problems: PasteProblem[];
  modelLabel: string;
  at: string;
  /** Earlier calls for a problem in this chat, when this reply answers a retry packet. */
  priorCalls?: Record<string, AuthorCall[]>;
  /** Recorded on this call beside its source, e.g. the re-author round and the lesson ids it cited. */
  callMeta?: Record<string, unknown>;
}): PasteResult[] {
  let parsed: Record<string, unknown> | null = null;
  let parseError: string | null = null;
  try {
    const obj = firstJsonObject(options.reply);
    if (typeof obj !== "object" || obj === null || Array.isArray(obj)) throw new Error("author: the reply's JSON is not an object keyed by problem id");
    parsed = obj as Record<string, unknown>;
  } catch (e) {
    parseError = String(e);
  }
  return options.problems.map((p) => {
    const problem = { dataset: "MacGyver", problemId: p.id, problemText: p.problem };
    const body = parsed?.[p.id];
    const call: AuthorCall = {
      messages: [{ role: "user", content: options.packet }],
      rawReply: body === undefined ? (parsed ? null : options.reply) : JSON.stringify(body),
      meta: { source: "chatgpt-paste", ...options.callMeta },
      error: null,
    };
    let world: World | null = null;
    if (parseError) call.error = parseError;
    else if (body === undefined) call.error = `author: problem ${p.id} is missing from the reply`;
    else {
      try {
        world = worldFromReply(JSON.stringify(body), options.modelLabel, problem, options.at);
      } catch (e) {
        call.error = String(e);
      }
    }
    const calls = [...(options.priorCalls?.[p.id] ?? []), call];
    const status = world ? "authored" : calls.length >= PASTE_MAX_CALLS ? "failed" : "pending";
    const provenance: Provenance = {
      status: world ? "authored" : "failed",
      modelId: options.modelLabel,
      promptVersion: AUTHOR_PROMPT_VERSION,
      systemPrompt: AUTHOR_SYSTEM,
      problem,
      at: options.at,
      calls,
      usage: {},
    };
    return { problemId: p.id, status, world, provenance };
  });
}

export const PASTE_BATCH_SIZE = 6;

/** Batch `n` (from 1) of a problem list, in list order. */
export function batchOf<T>(list: T[], n: number): T[] {
  const count = Math.ceil(list.length / PASTE_BATCH_SIZE);
  if (!Number.isInteger(n) || n < 1 || n > count) throw new Error(`paste: batch ${n} is outside 1..${count}`);
  return list.slice((n - 1) * PASTE_BATCH_SIZE, n * PASTE_BATCH_SIZE);
}
