import { createHash } from "node:crypto";
import { REFEREE_MODEL_ID } from "../referee/claudeCli.js";
import { firstJsonArray, type RefereeModel } from "../referee/transport.js";
import type { World } from "../world/schema.js";

/**
 * The audit chair (Derek, 2026-10-18): every authored world is judged against every audit line in the
 * lessons ledger by a model, before it may be played. The validator (src/world/schema.ts) reads ids and
 * structure only; the audit lines are judgements about prose -- a condition left in a description (L12),
 * one thing declared twice (L13) -- that only a reader can make. Until this chair existed those lines were
 * checked by hand on a sample of six, and a sample of six showed them broken in five.
 *
 * The chair answers in closed keys, one per checklist line: `pass` or `fail`, and every `fail` quotes the
 * world's own text. Code checks the keys and that each quote is verbatim in the world it judged; it never
 * reads what a quote means. A reply that breaks the format is re-asked with the reason, up to
 * AUDIT_MAX_CALLS calls, then the audit is an `error` -- which, like a `fail`, keeps the world out of play.
 *
 * The auditor is the referee's own model, pinned by id, through the same keyless CLI (Derek's choice over
 * a paste route to another family: fully automatic).
 */
export const AUDITOR_MODEL_ID = REFEREE_MODEL_ID;
export const AUDIT_MAX_CALLS = 3;
/**
 * Independent audits per world (Derek, 2026-10-18): one call flipped 3-4 of 24 verdicts between runs,
 * so a line fails only when a majority of readable votes fail it -- one noisy call can neither let a
 * world through nor keep it out. Fewer than two readable votes is an error.
 */
export const AUDIT_VOTES = 3;

export type ChecklistLine = { lesson: string; line: string };
export type AuditResult = { lesson: string; verdict: "pass"; quote?: undefined } | { lesson: string; verdict: "fail"; quote: string };
export interface AuditCall {
  prompt: string;
  reply: string | null;
  meta: Record<string, unknown>;
  error: string | null;
}

export const AUDITOR_SYSTEM = `You audit a world file before it is used in an experiment. The world is a JSON model of a short everyday physical puzzle, written by another model from the problem text alone. A solver will later act inside it one step at a time and a referee will rule on each step, so a world that breaks a checklist line measures its author, not the solver.

Judge the world against each checklist line, literally, using only the problem text and the world. Do not solve the puzzle and do not suggest fixes.

How to read the world: "scene" is where the person is; "places" are spots beyond the person's reach, each with a "distance" in cm; "items" are things, each "at" the person ("you"), the scene, or a place. Every property is {"value", "min", "max", "unit"}; a property with an "improvisable" field (a list of "tiers") is one the referee may change by a ruling, and one without it is fixed unless a listed effect (moving, joining, bending, cutting, lengthening) changes it. The "goal" is a list of conditions under "all" or "any"; a property condition compares a value with "op" ("<", "<=", "==", "!=", ">=", ">") against a number.

Reply with ONE JSON array and nothing else: one object per checklist line, in the order given, each {"lesson": "<the line's id>", "verdict": "pass" | "fail"}. Every "fail" also carries "quote": the shortest exact span of the world's JSON, copied character for character from the world as shown, that breaks the line (for example a description's words, or an id). A fail without an exact quote is not accepted.`;

/** Changes whenever the auditor's instructions change, so every audit made under the old ones is stale. */
export const AUDITOR_VERSION = createHash("sha256").update(`${AUDITOR_SYSTEM}\nmajority of ${AUDIT_VOTES}`).digest("hex").slice(0, 12);

/** The world exactly as the auditor sees it; every quote must be a span of this text. */
export function worldText(world: World): string {
  return JSON.stringify(world, null, 1);
}

export function worldHash(world: World): string {
  return createHash("sha256").update(JSON.stringify(world)).digest("hex").slice(0, 16);
}

export function buildAuditPrompt(world: World, checklist: readonly ChecklistLine[]): string {
  return `PROBLEM:
${world.source.problemText}

WORLD:
${worldText(world)}

CHECKLIST:
${checklist.map((c) => `[${c.lesson}] ${c.line}`).join("\n")}`;
}

export function parseAuditReply(reply: string, checklist: readonly ChecklistLine[], world: World): { ok: true; results: AuditResult[] } | { ok: false; error: string } {
  const arr = firstJsonArray(reply);
  if (!arr) return { ok: false, error: "the reply has no JSON array" };
  const known = checklist.map((c) => c.lesson);
  const squeeze = (t: string) => t.replace(/\s+/g, "");
  const squeezed = squeeze(worldText(world));
  const seen = new Map<string, AuditResult>();
  for (const raw of arr) {
    if (typeof raw !== "object" || raw === null) return { ok: false, error: "every entry must be an object" };
    const { lesson, verdict, quote } = raw as Record<string, unknown>;
    if (typeof lesson !== "string" || !known.includes(lesson)) return { ok: false, error: `'${String(lesson)}' is not a checklist line (${known.join(", ")})` };
    if (seen.has(lesson)) return { ok: false, error: `${lesson} is answered twice` };
    if (verdict === "pass") seen.set(lesson, { lesson, verdict });
    else if (verdict === "fail") {
      if (typeof quote !== "string" || quote.trim().length === 0) return { ok: false, error: `${lesson}: a fail needs a quote` };
      // Whitespace aside: a model re-spacing the JSON it quotes is the same words, and a real finding (the lab, 2026-11-02).
      if (!squeezed.includes(squeeze(quote))) return { ok: false, error: `${lesson}: the quote is not verbatim in the world as shown` };
      seen.set(lesson, { lesson, verdict, quote });
    } else return { ok: false, error: `${lesson}: verdict must be "pass" or "fail", not '${String(verdict)}'` };
  }
  const missing = known.filter((l) => !seen.has(l));
  if (missing.length) return { ok: false, error: `no verdict for ${missing.join(", ")}` };
  return { ok: true, results: known.map((l) => seen.get(l) as AuditResult) };
}

export async function auditWorld(options: { model: RefereeModel; world: World; checklist: readonly ChecklistLine[]; maxCalls?: number }): Promise<{ verdict: "pass" | "fail" | "error"; results: AuditResult[]; calls: AuditCall[] }> {
  const base = buildAuditPrompt(options.world, options.checklist);
  const calls: AuditCall[] = [];
  let prompt = base;
  for (let i = 0; i < (options.maxCalls ?? AUDIT_MAX_CALLS); i++) {
    let text: string;
    let meta: Record<string, unknown> = {};
    try {
      ({ text, meta } = await options.model({ system: AUDITOR_SYSTEM, prompt }));
    } catch (e) {
      calls.push({ prompt, reply: null, meta, error: e instanceof Error ? e.message : String(e) });
      return { verdict: "error", results: [], calls };
    }
    const parsed = parseAuditReply(text, options.checklist, options.world);
    calls.push({ prompt, reply: text, meta, error: parsed.ok ? null : parsed.error });
    if (parsed.ok) return { verdict: parsed.results.some((r) => r.verdict === "fail") ? "fail" : "pass", results: parsed.results, calls };
    prompt = `${base}\n\nYour previous reply was refused: ${parsed.error}. Reply again with the JSON array only.`;
  }
  return { verdict: "error", results: [], calls };
}

export type AuditVote = Awaited<ReturnType<typeof auditWorld>>;

/** AUDIT_VOTES independent audits, in turn; a line fails when at least two readable votes fail it. */
export async function auditByMajority(options: { model: RefereeModel; world: World; checklist: readonly ChecklistLine[] }): Promise<{ verdict: "pass" | "fail" | "error"; results: AuditResult[]; calls: AuditCall[]; votes: AuditVote[] }> {
  const votes: AuditVote[] = [];
  for (let i = 0; i < AUDIT_VOTES; i++) votes.push(await auditWorld(options));
  const calls = votes.flatMap((v) => v.calls);
  const readable = votes.filter((v) => v.verdict !== "error");
  if (readable.length < 2) return { verdict: "error", results: [], calls, votes };
  const results: AuditResult[] = options.checklist.map(({ lesson }) => {
    const fails = readable.map((v) => v.results.find((r) => r.lesson === lesson)).filter((r): r is Extract<AuditResult, { verdict: "fail" }> => r?.verdict === "fail");
    return fails.length >= 2 ? { lesson, verdict: "fail", quote: fails[0].quote } : { lesson, verdict: "pass" };
  });
  return { verdict: results.some((r) => r.verdict === "fail") ? "fail" : "pass", results, calls, votes };
}
