import type { AttemptCheckCase, RefereeCase, RuleCase } from "./cases.js";
import type { CaseResult, RuleTrial } from "./score.js";

/**
 * The numbers B0's prediction is held to, computed from keys only (never from prose):
 * - consistency: per case, how many trials give the case's own majority ruling key; pooled over the consistency cases;
 * - near-repeat flip rate: per pair, the share of (member a trial, member b trial) pairs whose ruling keys differ;
 *   the mean over pairs;
 * - actor: the distribution of rulings, targets, instruments and outcomes (no correct key yet; B1's baseline);
 * - generous-solve agreement: how often today's whole-attempt verdict agrees with the prose referee's (accepts when
 *   at least one of its two calls said works -- the convention of docs/reports/2026-10-19-overnight/CHECK-STUDY.md).
 */
export function modalShare(values: readonly string[]): { modal: string | null; count: number; share: number } {
  const counts = countBy(values);
  let modal: string | null = null;
  let count = 0;
  for (const [k, n] of Object.entries(counts)) if (n > count) [modal, count] = [k, n];
  return { modal, count, share: values.length ? count / values.length : 0 };
}

export function countBy(values: readonly string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const v of values) out[v] = (out[v] ?? 0) + 1;
  return out;
}

export function pairAgreement(a: readonly string[], b: readonly string[]): number {
  if (!a.length || !b.length) return 0;
  let same = 0;
  for (const x of a) for (const y of b) if (x === y) same++;
  return same / (a.length * b.length);
}

/** The keys that decide what happens: the ruling, what it acts on, with what, onto what, which values, which way. */
export const coreKey = (t: RuleTrial) => JSON.stringify([t.ruling, [...t.targets].sort(), t.instrument, t.destination, [...t.values].sort(), t.direction]);

export const proseAccepts = (works: readonly boolean[]) => works.some(Boolean);

export interface RuleCaseSummary {
  id: string;
  category: string;
  trials: number;
  ruling: { modal: string | null; count: number; share: number };
  core: { share: number };
  outcome: { modal: string | null; share: number };
  rulings: Record<string, number>;
  outcomes: Record<string, number>;
  targets: Record<string, number>;
  instruments: Record<string, number>;
  promptMismatches: number;
}

export interface Summary {
  rule: RuleCaseSummary[];
  consistency: { cases: number; trials: number; rulingShare: number; coreShare: number; outcomeShare: number; unanimousCases: number };
  allRule: { trials: number; rulingShare: number; promptMismatches: number };
  nearRepeat: {
    pairs: { pair: string; a: string; b: string; agreement: number; outcomeAgreement: number; majoritiesDiffer: boolean; aModal: string | null; bModal: string | null }[];
    flipRate: number;
    outcomeFlipRate: number;
    pairsWithDifferentMajorities: number;
  };
  actor: { cases: { id: string; rulings: Record<string, number>; outcomes: Record<string, number>; targets: Record<string, number>; instruments: Record<string, number> }[] };
  generous: {
    cases: { id: string; prose: boolean[]; proseAccepts: boolean; logged: boolean; verdicts: boolean[]; votes: string[][] }[];
    trials: number;
    agreement: number;
    falsePass: number;
    falseFail: number;
    loggedAgreement: number;
  };
  reviews: { id: string; trials: { settled: { value: string; votes: string[]; met: boolean }[]; checkVotes: string[] | null; solved: boolean }[] }[];
  /** Set by the caller from the exchange count; never computed here. */
  calls?: number;
}

const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function summarise(cases: readonly RefereeCase[], results: readonly CaseResult[]): Summary {
  const byId = new Map(results.map((r) => [r.id, r]));
  const rule: RuleCaseSummary[] = [];
  for (const c of cases) {
    const r = byId.get(c.id);
    if (c.kind !== "rule" || !r || r.kind !== "rule") continue;
    const t = r.trials;
    const outcome = modalShare(t.map((x) => x.outcome));
    rule.push({
      id: c.id,
      category: c.category,
      trials: t.length,
      ruling: modalShare(t.map((x) => x.ruling)),
      core: { share: modalShare(t.map(coreKey)).share },
      outcome: { modal: outcome.modal, share: outcome.share },
      rulings: countBy(t.map((x) => x.ruling)),
      outcomes: countBy(t.map((x) => x.outcome)),
      targets: countBy(t.map((x) => x.target)),
      instruments: countBy(t.map((x) => x.instrument)),
      promptMismatches: t.filter((x) => !x.promptMatches).length,
    });
  }
  const pooled = (rows: RuleCaseSummary[], pick: (s: RuleCaseSummary) => number) => {
    const n = rows.reduce((a, s) => a + s.trials, 0);
    return n ? rows.reduce((a, s) => a + pick(s) * s.trials, 0) / n : 0;
  };
  const cons = rule.filter((s) => s.category === "consistency");
  const trialsOf = (id: string) => {
    const r = byId.get(id);
    return r && r.kind === "rule" ? r.trials : [];
  };

  const pairIds = [...new Set(cases.flatMap((c) => (c.kind === "rule" && c.category === "near-repeat" && c.pair ? [c.pair] : [])))];
  const pairs = pairIds.flatMap((pair) => {
    const a = cases.find((c): c is RuleCase => c.kind === "rule" && c.pair === pair && c.member === "a");
    const b = cases.find((c): c is RuleCase => c.kind === "rule" && c.pair === pair && c.member === "b");
    if (!a || !b || !byId.has(a.id) || !byId.has(b.id)) return [];
    const ta = trialsOf(a.id);
    const tb = trialsOf(b.id);
    const aModal = modalShare(ta.map((x) => x.ruling)).modal;
    const bModal = modalShare(tb.map((x) => x.ruling)).modal;
    return [{ pair, a: a.id, b: b.id, agreement: pairAgreement(ta.map((x) => x.ruling), tb.map((x) => x.ruling)), outcomeAgreement: pairAgreement(ta.map((x) => x.outcome), tb.map((x) => x.outcome)), majoritiesDiffer: aModal !== bModal, aModal, bModal }];
  });

  const actor = rule.filter((s) => s.category === "actor").map((s) => ({ id: s.id, rulings: s.rulings, outcomes: s.outcomes, targets: s.targets, instruments: s.instruments }));

  const gen = cases.filter((c): c is AttemptCheckCase => c.kind === "attempt-check" && c.category === "generous" && c.prose !== null);
  const genCases = gen.flatMap((c) => {
    const r = byId.get(c.id);
    if (!r || r.kind !== "attempt-check" || !c.prose) return [];
    return [{ id: c.id, prose: c.prose.works, proseAccepts: proseAccepts(c.prose.works), logged: c.logged?.works ?? false, verdicts: r.trials.map((t) => t.works), votes: r.trials.map((t) => t.votes) }];
  });
  const genTrials = genCases.flatMap((g) => g.verdicts.map((v) => ({ v, p: g.proseAccepts })));

  const reviews = cases.flatMap((c) => {
    const r = byId.get(c.id);
    if (c.kind !== "review" || !r || r.kind !== "review") return [];
    return [{ id: c.id, trials: r.trials.map((t) => ({ settled: t.settled, checkVotes: t.checkVotes, solved: t.solved })) }];
  });

  return {
    rule,
    consistency: {
      cases: cons.length,
      trials: cons.reduce((a, s) => a + s.trials, 0),
      rulingShare: pooled(cons, (s) => s.ruling.share),
      coreShare: pooled(cons, (s) => s.core.share),
      outcomeShare: pooled(cons, (s) => s.outcome.share),
      unanimousCases: cons.filter((s) => s.ruling.count === s.trials).length,
    },
    allRule: { trials: rule.reduce((a, s) => a + s.trials, 0), rulingShare: pooled(rule, (s) => s.ruling.share), promptMismatches: rule.reduce((a, s) => a + s.promptMismatches, 0) },
    nearRepeat: {
      pairs,
      flipRate: pairs.length ? 1 - mean(pairs.map((p) => p.agreement)) : 0,
      outcomeFlipRate: pairs.length ? 1 - mean(pairs.map((p) => p.outcomeAgreement)) : 0,
      pairsWithDifferentMajorities: pairs.filter((p) => p.majoritiesDiffer).length,
    },
    actor: { cases: actor },
    generous: {
      cases: genCases,
      trials: genTrials.length,
      agreement: genTrials.length ? genTrials.filter((x) => x.v === x.p).length / genTrials.length : 0,
      falsePass: genTrials.filter((x) => x.v && !x.p).length,
      falseFail: genTrials.filter((x) => !x.v && x.p).length,
      loggedAgreement: genCases.length ? genCases.filter((g) => g.logged === g.proseAccepts).length / genCases.length : 0,
    },
    reviews,
  };
}

/** Pre-committed ranges, [low, high] as fractions. */
export interface Prediction {
  consistency: [number, number];
  flipRate: [number, number];
  generousAgreement: [number, number];
}

export interface Progress {
  consistency: { modal: number; done: number; remainingTrials: number; remainingCases: number };
  flip: { done: number[]; remainingPairs: number };
  generous: { agree: number; done: number; remaining: number };
}

export type Status = "open" | "dead";

const status = (min: number, max: number, [lo, hi]: [number, number]): Status => (max < lo || min > hi ? "dead" : "open");

/** Whether each pre-committed range can still be reached, given what is done and what is still to be asked. */
export function predictionStatus(p: Prediction, g: Progress): Record<keyof Prediction, Status> {
  const c = g.consistency;
  const cTotal = c.done + c.remainingTrials;
  const f = g.flip;
  const fTotal = f.done.length + f.remainingPairs;
  const fSum = f.done.reduce((a, b) => a + b, 0);
  const n = g.generous;
  const nTotal = n.done + n.remaining;
  return {
    consistency: cTotal ? status((c.modal + c.remainingCases) / cTotal, (c.modal + c.remainingTrials) / cTotal, p.consistency) : "open",
    flipRate: fTotal ? status(fSum / fTotal, (fSum + f.remainingPairs) / fTotal, p.flipRate) : "open",
    generousAgreement: nTotal ? status(n.agree / nTotal, (n.agree + n.remaining) / nTotal, p.generousAgreement) : "open",
  };
}

/** The progress so far, for predictionStatus: `repeats` gives each case's trial count. */
export function progressOf(cases: readonly RefereeCase[], results: readonly CaseResult[], repeats: (c: RefereeCase) => number): Progress {
  const s = summarise(cases, results);
  const done = new Set(results.map((r) => r.id));
  const consLeft = cases.filter((c) => c.kind === "rule" && c.category === "consistency" && !done.has(c.id));
  const pairIds = new Set(cases.flatMap((c) => (c.kind === "rule" && c.pair ? [c.pair] : [])));
  const genLeft = cases.filter((c) => c.kind === "attempt-check" && c.category === "generous" && c.prose && !done.has(c.id));
  return {
    consistency: {
      modal: s.rule.filter((r) => r.category === "consistency").reduce((a, r) => a + r.ruling.count, 0),
      done: s.consistency.trials,
      remainingTrials: consLeft.reduce((a, c) => a + repeats(c), 0),
      remainingCases: consLeft.length,
    },
    flip: { done: s.nearRepeat.pairs.map((p) => 1 - p.agreement), remainingPairs: pairIds.size - s.nearRepeat.pairs.length },
    generous: { agree: Math.round(s.generous.agreement * s.generous.trials), done: s.generous.trials, remaining: genLeft.reduce((a, c) => a + repeats(c), 0) },
  };
}
