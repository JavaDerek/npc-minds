import type { LogRecord, Snapshot } from "../loop/runLog.js";
import type { ReviewAct } from "../referee/referee.js";
import { COMPANION_ID } from "../world/load.js";
import type { ReplayStep, Restore } from "./cases.js";

/**
 * Reading a logged ruling's exact input back out of its run log. The state BEFORE a record is rebuilt by replaying,
 * from the start of its attempt (runProblem reloads the world each attempt; together mode loads it once), every
 * logged change before it: each step's and each companion act's logged RULING through the loop's own applyRuling,
 * and each closing review's settle_goal resolutions. The expected state is the logged one: the previous record's
 * stateAfter, or the attempt's starting state.
 */
type Rec = LogRecord;

function segmentStart(records: readonly Rec[], index: number): number {
  for (let i = index - 1; i >= 0; i--) {
    const t = records[i].type;
    if (t === "attempt-start" || t === "together-start") return i;
  }
  throw new Error(`record ${index}: no attempt-start or together-start before it`);
}

function rulingStep(r: Rec, companion: boolean): ReplayStep | null {
  if (r.type === "step" || (r.type === "human-turn" && r.kind === "act" && r.ruling)) {
    const consequence = r.consequence && "resolution" in r.consequence ? r.consequence : null;
    const confirms = [r.confirmation?.confirmed, consequence?.confirmation?.confirmed].filter((c): c is boolean => typeof c === "boolean");
    const plan = r.type === "step" ? r.plan : "";
    const step = r.type === "step" ? r.intent : r.text;
    const actor = companion && r.type === "human-turn" ? { actor: COMPANION_ID } : {};
    return { kind: "ruling", ruling: r.ruling as NonNullable<typeof r.ruling>, plan, step, confirms, ...actor };
  }
  return null;
}

export function extractRestore(records: readonly Rec[], index: number): Restore {
  const start = segmentStart(records, index);
  const first = records[start];
  let expected: Snapshot = (first as Extract<Rec, { type: "attempt-start" | "together-start" }>).state;
  const companion = first.type === "together-start" && first.companion === true;
  const replay: ReplayStep[] = [];
  for (let i = start + 1; i < index; i++) {
    const r = records[i];
    const s = rulingStep(r, companion);
    if (s) {
      replay.push(s);
      expected = (r as { stateAfter: Snapshot }).stateAfter;
    } else if (r.type === "review") {
      for (const res of r.resolutions) if (res.mechanic) replay.push({ kind: "resolution", mechanic: res.mechanic, parameters: res.parameters ?? {} });
      expected = r.stateAfter;
    }
  }
  return { replay, expected, ...(companion ? { companion } : {}) };
}

/** The plan and step words the loop gave referee.rule for this record: an NPC step's plan and intent, or a companion
 *  act's words with the empty plan together mode rules it under -- and, when the log loaded the companion's body (B1),
 *  the companion as its actor. */
export function ruleInputOf(records: readonly Rec[], index: number): { plan: string; step: string; actor?: string } {
  const r = records[index];
  if (r.type === "step") return { plan: r.plan, step: r.intent };
  if (r.type === "human-turn" && r.kind === "act") {
    const first = records[segmentStart(records, index)];
    return { plan: "", step: r.text, ...(first.type === "together-start" && first.companion === true ? { actor: COMPANION_ID } : {}) };
  }
  throw new Error(`record ${index} is a ${r.type}, not a ruled step`);
}

/**
 * What reviewFinished was given for a logged review: the plan in force (the last step's), the NPC's account, the
 * trigger, and the acts that happened -- each step or companion act that was not refused or failed, as the loop
 * collects them (the companion's prefixed as together mode prefixes them).
 */
export function reviewInputOf(records: readonly Rec[], index: number): { plan: string; account: string; trigger: "done" | "step-budget"; acts: ReviewAct[] } {
  const r = records[index];
  if (r.type !== "review") throw new Error(`record ${index} is a ${r.type}, not a review`);
  const start = segmentStart(records, index);
  let plan = "";
  const acts: ReviewAct[] = [];
  const refused = (k: string) => k === "refused" || k === "engine-refused" || k === "failed";
  for (let i = start + 1; i < index; i++) {
    const s = records[i];
    if (s.type === "step") {
      plan = s.plan;
      if (!refused(s.outcome.kind)) acts.push({ step: s.step, text: s.intent });
    } else if (s.type === "human-turn" && s.kind === "act" && s.outcome && s.step !== undefined) {
      if (!refused(s.outcome.kind)) acts.push({ step: s.step, text: `Your companion: ${s.text}` });
    }
  }
  return { plan, account: r.account, trigger: r.trigger, acts };
}
