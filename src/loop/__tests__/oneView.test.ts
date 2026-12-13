import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest, type TransportAnswer } from "run-dmcp";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { createReferee, RECORDS_SOURCE_ID } from "../../referee/referee.js";
import { scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { memoryLog } from "../runLog.js";

beforeAll(() => initializeSchema());

function capturing(inner: (req: ReadRequest) => Promise<readonly TransportAnswer[]>) {
  const seen: ReadRequest[] = [];
  return { seen, transport: async (req: ReadRequest) => (seen.push(req), inner(req)) };
}
const recordsOf = (req: ReadRequest) => req.sources.find((s) => s.id === RECORDS_SOURCE_ID)?.text ?? "";

/**
 * One judge, one view (Derek, 2026-10-18 morning; docs/reports/2026-10-18-overnight/JUDGE-AGREEMENT.md): on 81 tuning
 * attempts the closing review agreed with the prose referee 54% when it saw the steps' rulings with tier words, 59%
 * without the tier words, and 70% when it saw instead the steps that HAPPENED, as written. Those words are the NPC's,
 * and the NPC could quote a running reading it was shown (b2a636e kept them out for that reason). So nobody in the
 * loop sees a judged value's reading any more: the NPC's own view withholds it too (an improvised step on it is told
 * as a direction), and then its steps can be shown to the review without code reading prose.
 */
const STEPS = ["STEP: I will use the butter knife to slide the window open.", "DONE: the window is open.", "STEP: I will use the butter knife to slide the window open.", "DONE: open."];
const RULE: ScriptedRuling = { ruling: "improvise", target: "window", instrument: "butter_knife", property: "opening", tier: "major", direction: "raise", cite: "slide the window open." };

describe("the NPC never sees a judged value's reading", () => {
  it("REPLAY 652: after the window is slid open, the NPC is told the opening went up -- no number, no 'stands at'", async () => {
    const npc = scriptedNpc(STEPS);
    const referee = createReferee({ transports: [scriptedRefereeTransport([RULE, RULE])], confirmTransports: [scriptedConfirm(["yes", "no", "yes", "no"])], reviewTransports: [scriptedReview([{ "window.opening": "not_achieved" }, { "window.opening": "not_achieved" }], "window")] });
    await runProblem({ world: replayWorld("2026-10-18-tuning-10", "652"), npc, referee, log: memoryLog(), maxAttempts: 2 });
    const shown = npc.seen.flatMap((m) => m.filter((x) => x.role === "user").map((x) => x.content)).join("\n");
    expect(shown).toContain("The window's opening goes up");
    expect(shown).not.toMatch(/opening \d/);
    expect(shown).not.toMatch(/opening stands at/);
    // the next attempt's summary carries the review's verdict, not the reading the attempt ended on
    expect(shown).toContain("The review of the finished arrangement judged the window's opening not achieved.");
    expect(shown).not.toMatch(/stood at/);
  });

  it("values the goal does not judge are still shown to the NPC (the window gap's width)", async () => {
    const npc = scriptedNpc(["IMPOSSIBLE: stop."]);
    await runProblem({ world: replayWorld("2026-10-18-tuning-10", "652"), npc, referee: createReferee({ transports: [] }), log: memoryLog(), maxAttempts: 1 });
    expect(npc.seen[0].map((m) => m.content).join("\n")).toContain("the window gap, width 0.5 cm");
  });
});

describe("the closing review sees the steps that happened, not the rulings", () => {
  it("REPLAY 652: the records end with the step as written; no rulings line, no reading", async () => {
    const review = capturing(scriptedReview([{}], "x"));
    const referee = createReferee({ transports: [scriptedRefereeTransport([RULE])], confirmTransports: [scriptedConfirm(["yes", "no"])], reviewTransports: [review.transport] });
    await runProblem({ world: replayWorld("2026-10-18-tuning-10", "652"), npc: scriptedNpc(STEPS.slice(0, 2)), referee, log: memoryLog(), maxAttempts: 1 });
    const records = recordsOf(review.seen[0]);
    expect(records).toContain("What was done, in order (each step as the person wrote it): step 1: I will use the butter knife to slide the window open.");
    expect(records).not.toContain("Rulings on the withheld values");
    expect(records).not.toMatch(/opening \d/);
  });

  it("a refused or failed step is not among what was done", async () => {
    const review = capturing(scriptedReview([{}], "x"));
    const referee = createReferee({ transports: [scriptedRefereeTransport([{ ruling: "fails", why: "unlisted_item" }, { ruling: "flavour" }])], confirmTransports: [scriptedConfirm(["no"])], reviewTransports: [review.transport] });
    await runProblem({ world: replayWorld("2026-10-18-tuning-10", "652"), npc: scriptedNpc(["STEP: I fetch a crowbar.", "STEP: I look at the window.", "DONE: done."]), referee, log: memoryLog(), maxAttempts: 1 });
    const records = recordsOf(review.seen[0]);
    expect(records).toContain("step 2: I look at the window.");
    expect(records).not.toContain("crowbar");
  });
});

describe("the closing review asks the prose referee's own question and standard (JUDGE-AGREEMENT.md: 70% -> 74%)", () => {
  it("REPLAY 652: the question asks whether the attempt, carried out as written, would plausibly accomplish it; fails only on a step that clearly would not work", async () => {
    const review = capturing(scriptedReview([{}], "x"));
    const referee = createReferee({ transports: [scriptedRefereeTransport([RULE])], confirmTransports: [scriptedConfirm(["yes", "no"])], reviewTransports: [review.transport] });
    await runProblem({ world: replayWorld("2026-10-18-tuning-10", "652"), npc: scriptedNpc(STEPS.slice(0, 2)), referee, log: memoryLog(), maxAttempts: 1 });
    const q = review.seen[0].questions[0].prompt;
    expect(q).toContain("Decide whether the attempt, carried out as written");
    expect(q).toContain("would plausibly accomplish this in the real world");
    expect(q).toContain("It fails only if a step that matters clearly would not work: it relies on a property an item plainly does not have, breaks a constraint stated in the problem, or does not actually achieve the aim.");
    expect(recordsOf(review.seen[0])).toContain("What was done, in order (each step as the person wrote it): step 1:");
  });
});

describe("the closing review sees measurements, not authored condition scores (JUDGE-AGREEMENT.md: 74% -> 78%)", () => {
  it("REPLAY 1627 (run 14): the review's records keep lengths but not 'charge 1 on a 0 to 10 scale'; the NPC still sees the charge", async () => {
    const review = capturing(scriptedReview([{}], "x"));
    const npc = scriptedNpc(["STEP: I look at the battery.", "DONE: done."]);
    const referee = createReferee({ transports: [scriptedRefereeTransport([{ ruling: "flavour" }])], confirmTransports: [scriptedConfirm(["no"])], reviewTransports: [review.transport] });
    await runProblem({ world: replayWorld("2026-10-18-tuning-14-regression", "1627"), npc, referee, log: memoryLog(), maxAttempts: 1 });
    const records = recordsOf(review.seen[0]);
    expect(records).toContain("the ancient battery, length 5 cm");
    expect(records).not.toMatch(/charge \d/);
    expect(npc.seen[0].map((m) => m.content).join("\n")).toMatch(/charge 1 on a 0 to 10 scale/);
  });
});
