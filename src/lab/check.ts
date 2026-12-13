import { createHash } from "node:crypto";
import { authorWithRetries, AuthorTransportError, type AuthorModel } from "../author/author.js";
import { AUTHORING_LESSONS } from "../author/lessons.js";
import type { BrokenLesson } from "../author/prompt.js";
import { AUDIT_CHECKLIST } from "../audit/audit.js";
import { auditByMajority, worldHash } from "../audit/chair.js";
import type { RefereeModel } from "../referee/transport.js";
import { VALIDATOR_RULES, worldWarnings, type ValidatorRule, type World } from "../world/schema.js";

/**
 * The guardrails, on one typed problem. Exactly what a stored world must pass before it may be played:
 * the author turns the text into a world, the validator refuses what is mechanically wrong (`parseWorld`,
 * inside the author's own retries), and the audit chair judges the prose against every audit line in the
 * lessons ledger by majority of three. Warnings are shown and never block, as for a stored world. Nothing
 * here is new: it calls the same functions, so a pass here means what a pass means for a stored world.
 *
 * Every finding says what is wrong, which rule or lesson it comes from, and (for an audit line) the world's
 * own words that break it -- so the person can change the problem text and ask again.
 */
export interface Finding {
  source: "author" | "validator" | "audit";
  /** A validator rule, an audit lesson id, or "audit-error". */
  id: string;
  lesson: string | null;
  title: string;
  says: string;
  quote?: string;
  where?: string;
  blocking: boolean;
}

export type CheckEvent =
  | { type: "stage"; stage: "author" | "audit"; note: string }
  | { type: "world"; world: World }
  | { type: "audit-call"; n: number; of: number };

export interface CheckResult {
  ok: boolean;
  /** One entry per re-author: the ledger lessons the earlier world's audit failed, and the audit's quotes of the words that broke them. */
  rounds: { lessons: string[]; quotes: Record<string, string> }[];
  world: World | null;
  worldHash: string | null;
  findings: Finding[];
}

export interface CheckOptions {
  problemText: string;
  author: { model: AuthorModel; id: string };
  auditor: { model: RefereeModel; id: string };
  /** How many times a world whose audit failed is written again, citing only the failed lessons (default 0). */
  reauthorRounds?: number;
  onEvent?: (event: CheckEvent) => void;
  now?: () => string;
}

const lessonOfRule = (rule: string): { id: string; title: string } | null => {
  const l = AUTHORING_LESSONS.lessons.find((x) => x.enforcement.some((e) => e.kind === "validator" && e.rule === rule));
  return l ? { id: l.id, title: l.title } : null;
};
const lessonById = (id: string) => AUTHORING_LESSONS.lessons.find((l) => l.id === id);

/** The id a typed problem gets: the same text is the same world. */
export const labProblemId = (text: string): string => createHash("sha256").update(text.trim()).digest("hex").slice(0, 8);

function authorFinding(error: string): Finding {
  const rule = /\[([a-z-]+)\]/.exec(error)?.[1];
  if (rule && rule in VALIDATOR_RULES) {
    const l = lessonOfRule(rule);
    return { source: "validator", id: rule, lesson: l?.id ?? null, title: l?.title ?? rule, says: VALIDATOR_RULES[rule as ValidatorRule].says, where: error.replace(/^Error: world: (\[[a-z-]+\] )?/, ""), blocking: true };
  }
  const refused = /^Error: world: (.*)$/s.exec(error);
  if (refused) return { source: "validator", id: "shape", lesson: null, title: "The world did not parse", says: "the world is malformed or contradicts itself", where: refused[1], blocking: true };
  return { source: "author", id: "author", lesson: null, title: "The author gave nothing usable", says: error.replace(/^Error: /, ""), blocking: true };
}

export async function checkSetup(options: CheckOptions): Promise<CheckResult> {
  const emit = options.onEvent ?? (() => undefined);
  const problemText = options.problemText.trim();
  const rounds: CheckResult["rounds"] = [];
  const maxRounds = options.reauthorRounds ?? 0;
  let broken: BrokenLesson[] | undefined;
  for (;;) {
    emit({ type: "stage", stage: "author", note: broken ? `${options.author.id} is writing the world again, held to ${broken.map((b) => b.lesson).join(", ")}` : `${options.author.id} is writing the world` });
    let authored;
    try {
      authored = await authorWithRetries({ model: options.author.model, modelId: options.author.id, problem: { dataset: "LAB", problemId: labProblemId(problemText), problemText }, now: options.now, broken });
    } catch (e) {
      if (!(e instanceof AuthorTransportError)) throw e;
      return { ok: false, rounds, world: null, worldHash: null, findings: [{ source: "author", id: "author", lesson: null, title: "The author could not be reached", says: e.message, blocking: true }] };
    }
    if (!authored.world) {
      const last = authored.provenance.calls[authored.provenance.calls.length - 1];
      return { ok: false, rounds, world: null, worldHash: null, findings: [authorFinding(last.error ?? "the author gave no world")] };
    }
    const world = authored.world;
    emit({ type: "world", world });

    const findings: Finding[] = worldWarnings(world).map((w) => ({ source: "validator", id: w.rule, lesson: lessonOfRule(w.rule)?.id ?? null, title: lessonOfRule(w.rule)?.title ?? w.rule, says: w.why, where: w.where, blocking: false }));

    emit({ type: "stage", stage: "audit", note: `${options.auditor.id} is auditing the world against ${AUDIT_CHECKLIST.length} lines, three times` });
    let calls = 0;
    const audited = await auditByMajority({
      model: async (request) => {
        emit({ type: "audit-call", n: ++calls, of: 3 });
        return options.auditor.model(request);
      },
      world,
      checklist: AUDIT_CHECKLIST,
    });
    if (audited.verdict === "error") {
      findings.unshift({ source: "audit", id: "audit-error", lesson: null, title: "The audit could not be read", says: `fewer than two of three audits gave a readable answer${audited.calls.find((c) => c.error)?.error ? ` (${audited.calls.find((c) => c.error)?.error})` : ""}; a world with no audit does not pass`, blocking: true });
    }
    for (const r of audited.results) {
      if (r.verdict !== "fail") continue;
      const l = lessonById(r.lesson);
      findings.unshift({ source: "audit", id: r.lesson, lesson: r.lesson, title: l?.title ?? r.lesson, says: AUDIT_CHECKLIST.find((c) => c.lesson === r.lesson)?.line ?? "", quote: r.quote, blocking: true });
    }
    const ok = audited.verdict === "pass";
    // A failed audit names ledger lessons; the author is asked again citing those ids and nothing else.
    const failed = audited.results.filter((r) => r.verdict === "fail");
    if (ok || failed.length === 0 || rounds.length >= maxRounds) return { ok, rounds, world, worldHash: worldHash(world), findings };
    rounds.push({ lessons: failed.map((r) => r.lesson), quotes: Object.fromEntries(failed.map((r) => [r.lesson, r.quote as string])) });
    broken = failed.map((r) => ({ lesson: r.lesson, quote: r.quote as string }));
  }
}
