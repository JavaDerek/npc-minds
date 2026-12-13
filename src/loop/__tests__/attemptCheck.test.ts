import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest, type TransportAnswer } from "run-dmcp";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { createReferee } from "../../referee/referee.js";
import { scriptedAttemptCheck, scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());

/**
 * A solve counts only when a judgement of the whole attempt, as written, finds it would work (owner, 2026-10-18
 * afternoon). Every false pass of the day (tuning 1259, 359, 1890, 915; held-out 1766, 1940, 2098, 779) was a step
 * the problem's own words rule out, accepted by the step referee, then passed by a closing review that read the
 * records -- which state the accepted step as fact ("the candle is inside the bottle"). The prose referee, judging
 * the attempt as written, rejected every one. So before a solve counts, that judgement is asked in closed keys: the
 * problem and the steps that happened, no records; the majority of up to three. It can only veto a solve.
 */
function capturing(inner: (req: ReadRequest) => Promise<readonly TransportAnswer[]>) {
  const seen: ReadRequest[] = [];
  return { seen, transport: async (req: ReadRequest) => (seen.push(req), inner(req)) };
}
const RULE: ScriptedRuling = { ruling: "improvise", target: "window", instrument: "butter_knife", property: "opening", tier: "major", direction: "raise", cite: "slide the window open." };
const STEPS = ["STEP: I will use the butter knife to slide the window open.", "DONE: open."];
const end = (log: { records: LogRecord[] }) => log.records.filter((r): r is Extract<LogRecord, { type: "attempt-end" }> => r.type === "attempt-end");

async function play(checks: ("works" | "fails")[], attempts = 1) {
  const check = capturing(scriptedAttemptCheck(checks));
  const referee = createReferee({
    transports: [scriptedRefereeTransport(Array(attempts).fill(RULE))],
    confirmTransports: [scriptedConfirm(Array(attempts).fill(["yes", "yes"]).flat())],
    reviewTransports: [scriptedReview(Array(attempts).fill({ "window.opening": "achieved" }), "window")],
    attemptCheckTransports: [check.transport],
  });
  const log = memoryLog();
  const result = await runProblem({ world: replayWorld("2026-10-18-tuning-10", "652"), npc: scriptedNpc(Array(attempts).fill(STEPS).flat().concat("IMPOSSIBLE: stop.")), referee, log, maxAttempts: attempts });
  return { result, log, check };
}

describe("a solve counts only when the whole attempt, as written, is judged to work", () => {
  it("works, works: solved; the check saw the problem and the attempt's steps, not the records", async () => {
    const { result, check } = await play(["works", "works"]);
    expect(result.outcome).toBe("solved");
    const req = check.seen[0];
    expect(req.sources.map((s) => s.id).sort()).toEqual(["attempt", "context:problem"]);
    expect(req.sources.find((s) => s.id === "attempt")?.text).toBe("1. I will use the butter knife to slide the window open.");
    expect(req.questions[0].prompt).toContain("would plausibly solve the problem in the real world");
  });

  it("fails, fails: not solved -- the attempt ends, and the next attempt is told only the verdict", async () => {
    const { result, log } = await play(["fails", "fails", "works", "works", "works"], 2); // after a veto: three of three
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 2 });
    expect(end(log)[0]).toMatchObject({ attempt: 1, reason: "declared-done", goalHolds: true });
    const check = log.records.find((r): r is Extract<LogRecord, { type: "attempt-check" }> => r.type === "attempt-check");
    expect(check).toMatchObject({ attempt: 1, votes: ["fails", "fails"], works: false });
    const opening2 = (log.records.filter((r) => r.type === "npc-turn") as Extract<LogRecord, { type: "npc-turn" }>[]).find((r) => r.attempt === 2)?.messages[1].content ?? "";
    expect(opening2).toContain("A judgement of the whole attempt, as written, found it would not work.");
  });

  it("works, fails, works: the third decides -- solved", async () => {
    const { result, log } = await play(["works", "fails", "works"]);
    expect(result.outcome).toBe("solved");
    expect(log.records.find((r) => r.type === "attempt-check")).toMatchObject({ votes: ["works", "fails", "works"], works: true });
  });

  it("with no check chair configured (scripted tests), a solve counts as before", async () => {
    const referee = createReferee({ transports: [scriptedRefereeTransport([RULE])], confirmTransports: [scriptedConfirm(["yes", "yes"])], reviewTransports: [scriptedReview([{ "window.opening": "achieved" }], "window")] });
    const result = await runProblem({ world: replayWorld("2026-10-18-tuning-10", "652"), npc: scriptedNpc(STEPS), referee, log: memoryLog(), maxAttempts: 1 });
    expect(result.outcome).toBe("solved");
  });
});

/**
 * After a veto, a later solve in the same problem needs the check unanimous over three answers (owner, 2026-10-18,
 * after run 17c's 2098: attempt 1's spade plan was vetoed fails/fails; attempt 2 resubmitted it in softer words and
 * the check answered works/works -- a false pass through the check). From the day's recorded checks: a false-pass
 * plan draws works ~26% per call (majority of 2-3 passes ~17%, three of three ~2%); a sound plan ~90% (~97% / ~74%).
 */
describe("after a veto, a later solve needs three of three", () => {
  it("vetoed on attempt 1; attempt 2 works, works, fails: vetoed again", async () => {
    const { result, log } = await play(["fails", "fails", "works", "works", "fails"], 2);
    expect(result.outcome).not.toBe("solved");
    const checks = log.records.filter((r): r is Extract<LogRecord, { type: "attempt-check" }> => r.type === "attempt-check");
    expect(checks[1]).toMatchObject({ attempt: 2, votes: ["works", "works", "fails"], works: false });
  });

  it("vetoed on attempt 1; attempt 2 works three times: solved", async () => {
    const { result } = await play(["fails", "fails", "works", "works", "works"], 2);
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 2 });
  });

  it("after a veto the first 'fails' ends the check (no further calls)", async () => {
    const { log, check } = await play(["fails", "fails", "fails"], 2);
    const checks = log.records.filter((r): r is Extract<LogRecord, { type: "attempt-check" }> => r.type === "attempt-check");
    expect(checks[1]).toMatchObject({ votes: ["fails"], works: false });
    expect(check.seen).toHaveLength(3);
  });
});
