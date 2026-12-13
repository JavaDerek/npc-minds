import type { RefereeCase } from "./cases.js";
import type { CaseResult } from "./score.js";
import type { Prediction, Summary } from "./summary.js";

export interface ReportInput {
  cases: readonly RefereeCase[];
  results: readonly CaseResult[];
  summary: Summary;
  prediction: Prediction;
  calls: number;
  stopped: string | null;
  /** Each pre-committed range that became unreachable mid-run, and the case after which it did. */
  deaths: { metric: keyof Prediction; afterCase: string; casesDone: number }[];
  refereeVersion: string;
  model: string;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const range = ([lo, hi]: [number, number]) => `${pct(lo)}–${pct(hi)}`;
const inside = (x: number, [lo, hi]: [number, number]) => (x >= lo && x <= hi ? "inside" : "outside");
const counts = (c: Record<string, number>) =>
  Object.entries(c)
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `${k} ${n}`)
    .join(", ");
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

/** The markdown report: the headline numbers beside the prediction, then every case. Numbers only from keys. */
export function renderReport(r: ReportInput): string {
  const s = r.summary;
  const byId = new Map(r.cases.map((c) => [c.id, c]));
  const out: string[] = [];
  out.push(`# Referee set -- results`, "");
  out.push(`Referee: \`${r.model}\`, ${r.refereeVersion}. ${r.results.length} of ${r.cases.length} cases scored, ${r.calls} referee calls.`);
  if (r.stopped) out.push("", `**The run stopped early:** ${r.stopped}`);
  out.push("", "## Against the prediction", "", "| measure | prediction | result | |", "|---|---|---|---|");
  out.push(`| consistency (ruling key = the case's own majority, consistency cases) | ${range(r.prediction.consistency)} | ${pct(s.consistency.rulingShare)} (${s.consistency.trials} trials, ${s.consistency.unanimousCases} of ${s.consistency.cases} cases unanimous) | ${inside(s.consistency.rulingShare, r.prediction.consistency)} |`);
  out.push(`| near-repeat flip rate (cross-member ruling pairs that differ) | ${range(r.prediction.flipRate)} | ${pct(s.nearRepeat.flipRate)} (${s.nearRepeat.pairs.length} pairs, ${s.nearRepeat.pairsWithDifferentMajorities} with different majorities) | ${inside(s.nearRepeat.flipRate, r.prediction.flipRate)} |`);
  out.push(`| generous-solve agreement with the prose referee | ${range(r.prediction.generousAgreement)} | ${pct(s.generous.agreement)} (${s.generous.trials} verdicts; ${s.generous.falsePass} false pass, ${s.generous.falseFail} false fail) | ${inside(s.generous.agreement, r.prediction.generousAgreement)} |`);
  if (r.deaths.length) {
    out.push("", "**Predictions that became impossible mid-run:**");
    for (const d of r.deaths) out.push(`- ${d.metric}: no longer reachable after case ${d.afterCase} (${d.casesDone} cases done).`);
  }
  out.push("", "Secondary:", "");
  out.push(`- consistency of the deciding keys (ruling, targets, instrument, destination, values, direction): ${pct(s.consistency.coreShare)}; of the outcome the engine applied: ${pct(s.consistency.outcomeShare)}.`);
  out.push(`- every rule trial in the set (all categories): ruling-key consistency ${pct(s.allRule.rulingShare)} over ${s.allRule.trials} trials; prompts differing from the logged one: ${s.allRule.promptMismatches}.`);
  out.push(`- near-repeat flip rate on the outcome the engine applied: ${pct(s.nearRepeat.outcomeFlipRate)}.`);
  out.push(`- the logged whole-attempt check agreed with prose on ${pct(s.generous.loggedAgreement)} of these generous-solve cases.`);

  out.push("", "## Rule cases", "", "| case | category | step (as logged) | logged | rulings | outcomes | targets | instruments |", "|---|---|---|---|---|---|---|---|");
  for (const x of s.rule) {
    const c = byId.get(x.id);
    const step = c && c.kind === "rule" ? c.step : "";
    const logged = c && c.kind === "rule" && c.logged ? `${c.logged.ruling} → ${c.logged.outcome}` : "";
    out.push(`| ${x.id} | ${x.category} | ${cell(step)} | ${cell(logged)} | ${counts(x.rulings)} | ${counts(x.outcomes)} | ${counts(x.targets)} | ${counts(x.instruments)} |`);
  }
  if (s.nearRepeat.pairs.length) {
    out.push("", "## Near-repeat pairs", "", "| pair | a | b | a majority | b majority | ruling agreement | outcome agreement |", "|---|---|---|---|---|---|---|");
    for (const p of s.nearRepeat.pairs) out.push(`| ${p.pair} | ${p.a} | ${p.b} | ${p.aModal} | ${p.bModal} | ${pct(p.agreement)} | ${pct(p.outcomeAgreement)} |`);
  }
  if (s.actor.cases.length) {
    out.push("", "## Actor (companion acts; descriptive, no correct key yet)", "");
    for (const a of s.actor.cases) out.push(`- ${a.id}: rulings ${counts(a.rulings)}; outcomes ${counts(a.outcomes)}; targets ${counts(a.targets)}; instruments ${counts(a.instruments)}.`);
  }
  if (s.generous.cases.length) {
    out.push("", "## Generous solves", "", "| case | prose (2 calls) | logged check | today's verdicts | today's votes |", "|---|---|---|---|---|");
    for (const g of s.generous.cases) out.push(`| ${g.id} | ${g.prose.map((w) => (w ? "works" : "fails")).join(", ")} | ${g.logged ? "works" : "fails"} | ${g.verdicts.map((w) => (w ? "works" : "fails")).join(", ")} | ${g.votes.map((v) => v.join("/")).join("; ")} |`);
  }
  if (s.reviews.length) {
    out.push("", "## Closing reviews (descriptive)", "");
    for (const v of s.reviews) for (const [i, t] of v.trials.entries()) out.push(`- ${v.id} #${i + 1}: ${t.settled.map((x) => `${x.value} ${x.votes.join("/")} → ${x.met ? "met" : "not met"}`).join("; ")}; check ${t.checkVotes ? t.checkVotes.join("/") : "not asked"} → ${t.solved ? "solved" : "not solved"}.`);
  }
  out.push("");
  return out.join("\n");
}
