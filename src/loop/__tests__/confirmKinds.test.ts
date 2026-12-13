import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest, type TransportAnswer } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { parseWorld } from "../../world/schema.js";
import { createReferee, RECORDS_SOURCE_ID, STEP_SOURCE_ID } from "../../referee/referee.js";
import { scriptedRefereeTransport, scriptedReview, scriptedReviewConfirm, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());
type Review = Extract<LogRecord, { type: "review" }>;

/** A confirm-chair transport that records what it was asked, and answers with `answer`. */
function capturing(answer: (req: ReadRequest) => TransportAnswer[]) {
  const seen: ReadRequest[] = [];
  return { seen, transport: async (req: ReadRequest) => (seen.push(req), answer(req)) };
}

describe("GUARD: every confirmation asks the question of the thing it confirms, against that thing's own sources", () => {
  it("a step's top-tier confirmation asks the step question and cites the step", async () => {
    const c = capturing((req) => [{ questionId: "confirm", answerKey: "yes", citation: { sourceId: STEP_SOURCE_ID, quote: req.sources.find((s) => s.id === STEP_SOURCE_ID)?.text ?? "" } }]);
    const referee = createReferee({ transports: [scriptedRefereeTransport([{ ruling: "improvise", target: "vase", property: "leak", tier: "major", direction: "lower" }])], confirmTransports: [c.transport] });
    await runProblem({ world: parseWorld(fixture("macgyver-1253")), npc: scriptedNpc(["STEP: I seal the leak.", "IMPOSSIBLE: stop."]), referee, log: memoryLog() });
    expect(c.seen).toHaveLength(1);
    const q = c.seen[0].questions[0];
    expect(q.id).toBe("confirm");
    expect(q.prompt).toContain("A first reading of this step");
    expect(c.seen[0].sources.map((s) => s.id)).toContain(STEP_SOURCE_ID);
  });

  it("a closing review's confirmation asks the review's own whole-result question, blind, citing the records only", async () => {
    const c = capturing((req) => [{ questionId: req.questions[0].id, answerKey: "unharmed", citation: { sourceId: RECORDS_SOURCE_ID, quote: "the delicate fern" } }]);
    const reviewSeen: ReadRequest[] = [];
    const review = scriptedReview([{ "fern.damage": "unharmed" }], "the delicate fern");
    const referee = createReferee({ transports: [], confirmTransports: [c.transport], reviewTransports: [async (req) => (reviewSeen.push(req), review(req))] });
    await runProblem({ world: replayWorld("2026-10-17-heldout-1891-rerun2", "1891"), npc: scriptedNpc(["DONE: transplanted.", "IMPOSSIBLE: stop."]), referee, log: memoryLog(), maxAttempts: 1 });
    expect(c.seen).toHaveLength(1);
    const asked = c.seen[0].questions[0];
    const reviewed = reviewSeen[0].questions[0];
    expect(asked.id).toBe("confirm:fern.damage");
    expect(asked.prompt).toBe(reviewed.prompt); // the identical question
    expect(asked.answerKeys).toEqual(["unharmed", "harmed"]);
    expect(asked.prompt).not.toContain("A first reading of this step");
    const ids = c.seen[0].sources.map((s) => s.id);
    expect(ids).toContain(RECORDS_SOURCE_ID);
    expect(ids).not.toContain(STEP_SOURCE_ID);
    expect(ids.some((id) => id.includes("proposal"))).toBe(false); // blind: never sees the first answer
  });

  it("a review confirmation cited from anything but the records does not confirm", async () => {
    const c = capturing((req) => [{ questionId: req.questions[0].id, answerKey: "unharmed", citation: { sourceId: "context:account", quote: "transplanted" } }]);
    const referee = createReferee({ transports: [], confirmTransports: [c.transport], reviewTransports: [scriptedReview([{ "fern.damage": "unharmed" }], "the delicate fern")] });
    const log = memoryLog();
    await runProblem({ world: replayWorld("2026-10-17-heldout-1891-rerun2", "1891"), npc: scriptedNpc(["DONE: transplanted.", "IMPOSSIBLE: stop."]), referee, log, maxAttempts: 1 });
    expect(log.records.find((r): r is Review => r.type === "review")?.settled).toMatchObject([{ value: "fern.damage", answer: "unharmed", confirmed: false, met: false }]);
  });
});

describe("REPLAY rerun2's 1891 attempt 1 (the mis-asked confirmation)", () => {
  it("its eight steps, a scripted review 'unharmed' and a scripted independent confirmation 'unharmed' settle the clause; the goal holds", async () => {
    // Attempt 1 verbatim from runs/2026-10-17-heldout-1891-rerun2/macgyver-1891.jsonl, with its own rulings; it ran
    // to the step budget, the review answered unharmed, and the confirmation was sent the per-step question.
    const npc = scriptedNpc([
      "STEP: I will tear a long sheet of aluminum foil from the roll and wrap it tightly around the pencil, folding and compressing it to create a reinforced, rigid probe.",
      "STEP: I will wrap the aluminum foil tightly around the pencil, pressing it firmly to create a single, rigid rod.",
      "STEP: I will pour the cup of lukewarm water into the tall slim planter around the base of the fern to moisten and loosen the soil.",
      "STEP: I will insert the aluminum foil-wrapped pencil into the soil of the tall slim planter and move it around the edges of the fern's root ball to loosen the soil.",
      "STEP: I will push the aluminum foil-wrapped pencil deep into the soil against the inner wall of the tall slim planter, moving it in a circular motion to separate the root ball from the sides of the pot.",
      "STEP: I will slide the handle of the broom down into the tall slim planter, using the rough bristles to nudge the base of the fern upward.",
      "STEP: I will push the broom handle all the way to the bottom of the tall slim planter and then lift the fern upward by pushing against the base of the root ball.",
      "STEP: I will gently place the delicate fern into the shorter wide planter.",
    ]);
    const rulings: ScriptedRuling[] = [
      { ruling: "bend", target: "foil_roll" },
      { ruling: "attach", target: "foil_roll", destination: "pencil" },
      { ruling: "flavour" },
      { ruling: "insert", target: "pencil", destination: "tall_planter_interior" },
      { ruling: "flavour" },
      { ruling: "insert", target: "broom", destination: "tall_planter_interior" },
      { ruling: "move_to", target: "fern", instrument: "broom", destination: "you", consequence: "fern.damage", consequence_tier: "minor", consequence_direction: "raise" },
      { ruling: "insert", target: "fern", destination: "wide_planter" },
    ];
    const log = memoryLog();
    const referee = createReferee({
      transports: [scriptedRefereeTransport(rulings)],
      confirmTransports: [scriptedReviewConfirm(["unharmed"], "The delicate fern is inside the shorter wide planter.")],
      reviewTransports: [scriptedReview([{ "fern.damage": "unharmed" }], "The delicate fern is inside the shorter wide planter.")],
    });
    const result = await runProblem({ world: replayWorld("2026-10-17-heldout-1891-rerun2", "1891"), npc, referee, log, maxAttempts: 1 });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 8 });
    const r = log.records.find((x): x is Review => x.type === "review");
    expect(r).toMatchObject({ trigger: "step-budget", goal: { holds: true } });
    expect(r?.settled).toMatchObject([{ value: "fern.damage", answer: "unharmed", confirmed: true, met: true }]);
    expect(r?.stateAfter.items.find((i) => i.id === "fern")).toMatchObject({ joinedTo: "wide_planter", join: "inside" });
  });
});
