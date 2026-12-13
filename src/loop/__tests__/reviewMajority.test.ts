import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { createReferee } from "../../referee/referee.js";
import { scriptedConfirm, scriptedRefereeTransport, scriptedReview } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());

type Review = Extract<LogRecord, { type: "review" }>;

/**
 * A closing review is settled by the MAJORITY of up to three blind answers to its own question (tuning 1633, run 10:
 * the same records drew achieved 3 of 5 times from the review and 1 of 3 from the confirmation -- sampling noise at
 * the margin; requiring two agreeing "achieved" passed such an arrangement about a quarter of the time). The review
 * answers; one blind confirmation always follows; when the two agree that is the verdict, and when they disagree a
 * third blind answer decides. Symmetric: a first "not_achieved" is checked too.
 */
async function play(review: string, confirms: ("yes" | "no")[]) {
  // step 1 is a major improvised ruling, whose own step confirmation takes the first "yes".
  const referee = createReferee({
    transports: [scriptedRefereeTransport([{ ruling: "improvise", target: "window", instrument: "butter_knife", property: "opening", tier: "major", direction: "raise", cite: "slide the window open." }])],
    confirmTransports: [scriptedConfirm(["yes", ...confirms])],
    reviewTransports: [scriptedReview([{ "window.opening": review }], "window")],
  });
  const log = memoryLog();
  const result = await runProblem({ world: replayWorld("2026-10-18-tuning-10", "652"), npc: scriptedNpc(["STEP: I will use the butter knife to slide the window open.", "DONE: open.", "IMPOSSIBLE: stop."]), referee, log, maxAttempts: 1 });
  return { result, settled: (log.records.find((r): r is Review => r.type === "review") as Review).settled[0] };
}

describe("a closing review is settled by the majority of up to three blind answers", () => {
  it("achieved, confirmed achieved: met on two votes", async () => {
    const { result, settled } = await play("achieved", ["yes"]);
    expect(result.outcome).toBe("solved");
    expect(settled).toMatchObject({ votes: ["achieved", "achieved"], met: true });
  });
  it("achieved, then not_achieved: a third blind answer decides -- achieved", async () => {
    const { result, settled } = await play("achieved", ["no", "yes"]);
    expect(result.outcome).toBe("solved");
    expect(settled).toMatchObject({ votes: ["achieved", "not_achieved", "achieved"], met: true });
  });
  it("achieved, then not_achieved, then not_achieved: not met", async () => {
    const { result, settled } = await play("achieved", ["no", "no"]);
    expect(result.outcome).not.toBe("solved");
    expect(settled).toMatchObject({ votes: ["achieved", "not_achieved", "not_achieved"], met: false });
  });
  it("a first not_achieved is checked too: not_achieved, achieved, achieved is met", async () => {
    const { result, settled } = await play("not_achieved", ["yes", "yes"]);
    expect(result.outcome).toBe("solved");
    expect(settled).toMatchObject({ votes: ["not_achieved", "achieved", "achieved"], met: true });
  });
  it("not_achieved twice: not met on two votes, no third call", async () => {
    const { settled } = await play("not_achieved", ["no"]);
    expect(settled).toMatchObject({ votes: ["not_achieved", "not_achieved"], met: false });
  });
});
