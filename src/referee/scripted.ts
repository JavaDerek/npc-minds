import type { ReadRequest, ReaderTransport, TransportAnswer } from "run-dmcp";
import { RECORDS_SOURCE_ID, STEP_SOURCE_ID } from "./referee.js";

/**
 * Scripted referee transports for tests: each call takes the next scripted ruling and answers every
 * question it names, citing `cite` (default: the whole step) from the step by quote -- so the engine
 * still checks every citation, exactly as it checks a live model's. A question the script does not name
 * gets no answer and falls to its safe default.
 */
export interface ScriptedRuling {
  ruling: string;
  target?: string;
  instrument?: string;
  destination?: string;
  property?: string;
  degree?: string;
  shape?: string;
  tier?: string;
  direction?: string;
  why?: string;
  target_2?: string;
  target_3?: string;
  target_4?: string;
  released?: string;
  released_2?: string;
  scope?: string;
  pieces?: string;
  length?: string;
  spans_to?: string;
  consequence?: string;
  consequence_2?: string;
  consequence_3?: string;
  consequence_4?: string;
  value?: string;
  value_2?: string;
  value_3?: string;
  value_4?: string;
  consequence_tier?: string;
  consequence_direction?: string;
  /** Words of the step to cite; must occur verbatim in it or the engine discards the answer. */
  cite?: string;
  /** Per-question citations, overriding `cite` (F1: a consequence cites its own words). */
  cites?: Record<string, string>;
}

const stepOf = (req: ReadRequest) => req.sources.find((s) => s.id === STEP_SOURCE_ID)?.text ?? "";

export function scriptedRefereeTransport(script: ScriptedRuling[], seen?: ReadRequest[]): ReaderTransport {
  const queue = [...script];
  return async (req) => {
    seen?.push(req);
    const next = queue.shift();
    if (!next) throw new Error("scripted referee: script exhausted");
    const quote = next.cite ?? stepOf(req);
    const answers: TransportAnswer[] = [];
    for (const [questionId, answerKey] of Object.entries(next)) {
      if (questionId === "cite" || questionId === "cites" || typeof answerKey !== "string") continue;
      if (!req.questions.some((q) => q.id === questionId)) continue;
      answers.push({ questionId, answerKey, citation: { sourceId: STEP_SOURCE_ID, quote: next.cites?.[questionId] ?? quote } });
    }
    return answers;
  };
}

/** A scripted confirm chair. A step's confirmation ("confirm") is answered yes/no citing the step. A closing
 *  review's confirmation ("confirm:<value>") is answered with the question's own met key for "yes" and its other
 *  key for "no", citing the records' first word -- the shape a real independent confirmation has. */
export function scriptedConfirm(answers: ("yes" | "no")[]): ReaderTransport {
  const queue = [...answers];
  return async (req) => {
    const next = queue.shift();
    if (!next) throw new Error("scripted confirm: script exhausted");
    const q = req.questions[0];
    if (q.id.startsWith("confirm:")) {
      const records = req.sources.find((s) => s.id === RECORDS_SOURCE_ID)?.text ?? "";
      return [{ questionId: q.id, answerKey: next === "yes" ? q.answerKeys[0] : q.answerKeys[1], citation: { sourceId: RECORDS_SOURCE_ID, quote: records.split(/\s+/)[0] } }];
    }
    return [{ questionId: "confirm", answerKey: next, citation: { sourceId: STEP_SOURCE_ID, quote: stepOf(req) } }];
  };
}

/** A scripted closing-review confirmation: each call answers the asked clause with the next key, citing `cite`
 *  from the records (it must occur verbatim there). */
export function scriptedReviewConfirm(keys: string[], cite: string): ReaderTransport {
  const queue = [...keys];
  return async (req) => {
    const next = queue.shift();
    if (!next) throw new Error("scripted review confirm: script exhausted");
    return [{ questionId: req.questions[0].id, answerKey: next, citation: { sourceId: RECORDS_SOURCE_ID, quote: cite } }];
  };
}

/** A scripted closing review: each call answers the named values with their keys, citing `cite` from
 *  the records (it must occur verbatim there, or the engine discards it). Unnamed values default to none. */
export function scriptedReview(script: Record<string, string>[], cite: string): ReaderTransport {
  const queue = [...script];
  return async (req) => {
    const next = queue.shift();
    if (!next) throw new Error("scripted review: script exhausted");
    return Object.entries(next)
      .filter(([id]) => req.questions.some((q) => q.id === id))
      .map(([questionId, answerKey]) => ({ questionId, answerKey, citation: { sourceId: RECORDS_SOURCE_ID, quote: cite } }));
  };
}

/** A scripted whole-attempt check: each call answers the "attempt" question with the next key ("works" | "fails"),
 *  citing the attempt's first word. */
export function scriptedAttemptCheck(keys: ("works" | "fails")[]): ReaderTransport {
  const queue = [...keys];
  return async (req) => {
    const next = queue.shift();
    if (!next) throw new Error("scripted attempt check: script exhausted");
    const text = req.sources.find((s) => s.id === "attempt")?.text ?? "";
    return [{ questionId: "attempt", answerKey: next, citation: { sourceId: "attempt", quote: text.split(/\s+/)[0] } }];
  };
}
