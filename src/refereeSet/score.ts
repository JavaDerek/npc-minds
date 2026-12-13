import { applyRuling, judgeWholeAttempt, reviewFinished } from "../loop/run.js";
import { memoryLog, type LogRecord } from "../loop/runLog.js";
import { readPrecedents } from "../referee/precedent.js";
import { improvisableValues, type Referee } from "../referee/referee.js";
import type { World } from "../world/schema.js";
import { InfraError } from "../infra/retry.js";
import { promptSha256, type AttemptCheckCase, type RefereeCase, type ReviewCase, type RuleCase } from "./cases.js";
import { restore } from "./restore.js";
import type { StepOutcome } from "../observe/observe.js";

/**
 * The scorer: each case asked through the loop's own functions, on a referee wired exactly as the loop wires it
 * (play.ts's wireReferee). A rule case is restored afresh for every repeat, then ruled by referee.rule with the input
 * built as runProblem builds it, and applied by applyRuling (so a confirmation is asked when the loop would ask one).
 * An attempt-check case runs judgeWholeAttempt; a review case runs reviewFinished, then judgeWholeAttempt when the goal
 * then holds, as the loop's closing review does.
 */
export interface RuleTrial {
  ruling: string;
  target: string;
  targets: string[];
  instrument: string;
  destination: string;
  values: string[];
  direction: string;
  tier: string;
  why: string;
  consequenceValues: string[];
  /** The outcome's kind, with the effect, refusal code or failure reason: "listed:extend", "refused:out-of-reach". */
  outcome: string;
  /** The step confirmation's answer when applyRuling asked one, else null. */
  confirmed: boolean | null;
  /** Whether the prompt sent was the logged prompt, byte for byte. */
  promptMatches: boolean;
}
export interface AttemptCheckTrial {
  votes: string[];
  works: boolean;
}
export interface ReviewTrial {
  settled: { value: string; votes: string[]; met: boolean }[];
  goalHolds: boolean;
  checkVotes: string[] | null;
  solved: boolean;
}
export type CaseResult = { kind: "rule"; id: string; trials: RuleTrial[] } | { kind: "attempt-check"; id: string; trials: AttemptCheckTrial[] } | { kind: "review"; id: string; trials: ReviewTrial[] };

export interface CaseContext {
  referee: Referee;
  world: World;
  repeats: number;
}

export function outcomeKey(o: StepOutcome): string {
  if (o.kind === "listed") return `listed:${o.effect}`;
  if (o.kind === "gone") return `gone:${o.item}`;
  if (o.kind === "no-result") return "no-result";
  if (o.kind === "refused") return `refused:${o.code}`;
  if (o.kind === "failed") return `failed:${o.why ?? "none"}`;
  return o.kind;
}

async function ruleTrial(c: RuleCase, ctx: CaseContext): Promise<RuleTrial> {
  const { world, referee } = ctx;
  const { loaded, resolver, state } = await restore(world, c.restore.replay, c.restore.expected, { companion: c.restore.companion });
  const input = { problem: world.source.problemText, plan: c.plan, step: c.step, state, ...(c.actor ? { actor: c.actor } : {}), precedents: readPrecedents(loaded) };
  const ruling = await referee.rule({ ...input, improvisableValues: improvisableValues(world) });
  const applied = await applyRuling(loaded, resolver, referee, ruling, input);
  return {
    ruling: ruling.ruling,
    target: ruling.target,
    targets: ruling.targets,
    instrument: ruling.instrument,
    destination: ruling.destination,
    values: ruling.values,
    direction: ruling.direction,
    tier: ruling.tier,
    why: ruling.why,
    consequenceValues: ruling.consequenceValues,
    outcome: outcomeKey(applied.outcome),
    confirmed: applied.confirmation ? applied.confirmation.confirmed : null,
    promptMatches: promptSha256(ruling.prompt) === c.promptSha256,
  };
}

const checkRecord = (records: LogRecord[]) => records.filter((r): r is Extract<LogRecord, { type: "attempt-check" }> => r.type === "attempt-check").at(-1);

async function attemptCheckTrial(c: AttemptCheckCase, ctx: CaseContext): Promise<AttemptCheckTrial> {
  const log = memoryLog();
  const works = await judgeWholeAttempt({ referee: ctx.referee, world: ctx.world, acts: c.acts.map((a) => ({ ...a })), log, attempt: 1, vetoed: c.vetoed }, "step");
  return { votes: checkRecord(log.records)?.votes ?? [], works };
}

async function reviewTrial(c: ReviewCase, ctx: CaseContext): Promise<ReviewTrial> {
  const { world, referee } = ctx;
  const { loaded, resolver } = await restore(world, c.restore.replay, c.restore.expected, { companion: c.restore.companion });
  const log = memoryLog();
  const acts = c.acts.map((a) => ({ ...a }));
  const reviewed = await reviewFinished({ loaded, resolver, referee, world, plan: c.plan, acts, log, attempt: 1 }, c.trigger, c.account);
  if (reviewed.kind === "infra-error") {
    const e = log.records.find((r): r is Extract<LogRecord, { type: "infra-error" }> => r.type === "infra-error");
    throw new InfraError(e?.chair ?? "referee", e?.tries ?? 1, e?.error ?? "infra-error in the closing review");
  }
  const rec = log.records.find((r): r is Extract<LogRecord, { type: "review" }> => r.type === "review");
  const settled = (rec?.settled ?? []).map((s) => ({ value: s.value, votes: s.votes ?? [s.answer], met: s.met }));
  const goalHolds = reviewed.kind === "skipped" || reviewed.goalHolds;
  if (!goalHolds) return { settled, goalHolds, checkVotes: null, solved: false };
  const works = await judgeWholeAttempt({ referee, world, acts, log, attempt: 1, vetoed: c.vetoed }, "review");
  return { settled, goalHolds, checkVotes: checkRecord(log.records)?.votes ?? [], solved: works };
}

export async function runCase(c: RefereeCase, ctx: CaseContext): Promise<CaseResult> {
  if (c.kind === "rule") {
    const trials: RuleTrial[] = [];
    for (let i = 0; i < ctx.repeats; i++) trials.push(await ruleTrial(c, ctx));
    return { kind: "rule", id: c.id, trials };
  }
  if (c.kind === "attempt-check") {
    const trials: AttemptCheckTrial[] = [];
    for (let i = 0; i < ctx.repeats; i++) trials.push(await attemptCheckTrial(c, ctx));
    return { kind: "attempt-check", id: c.id, trials };
  }
  const trials: ReviewTrial[] = [];
  for (let i = 0; i < ctx.repeats; i++) trials.push(await reviewTrial(c, ctx));
  return { kind: "review", id: c.id, trials };
}

export interface SetContext {
  referee: Referee;
  worldOf: (id: string) => World;
  repeats: (c: RefereeCase) => number;
  /** Called after each finished case (the CLI writes results here, so a stop keeps everything done). */
  onCase?: (result: CaseResult, index: number) => void;
  /** Called before each case starts (the CLI labels its exchange records with the case id). */
  beforeCase?: (c: RefereeCase, index: number) => void;
}

/** Every case in order, one at a time (one driver: a shared referee under two drivers is not deterministic). The
 *  first infra failure stops the set; the case it hit is not kept and nothing is retried around it. */
export async function runSet(cases: readonly RefereeCase[], ctx: SetContext): Promise<{ results: CaseResult[]; stopped: string | null }> {
  const results: CaseResult[] = [];
  for (const [i, c] of cases.entries()) {
    ctx.beforeCase?.(c, i);
    try {
      const r = await runCase(c, { referee: ctx.referee, world: ctx.worldOf(c.world), repeats: ctx.repeats(c) });
      results.push(r);
      ctx.onCase?.(r, i);
    } catch (e) {
      if (e instanceof InfraError) return { results, stopped: `stopped at case ${c.id} (${i + 1} of ${cases.length}): infra failure -- ${e.message}` };
      throw e;
    }
  }
  return { results, stopped: null };
}
