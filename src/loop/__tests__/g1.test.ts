import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest, type TransportAnswer } from "run-dmcp";
import type { World } from "../../world/schema.js";
import { createReferee, RECORDS_SOURCE_ID } from "../../referee/referee.js";
import { scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { memoryLog, type LogRecord } from "../runLog.js";
import { scoreProblem } from "../../score/score.js";

beforeAll(() => initializeSchema());

// Pinned: the worlds run 2 played (1259 was re-authored after it, in cfd0758), never the live data worlds.
const tuning = (id: string): World => replayWorld("2026-10-17-tuning-2-merged", id);
type Review = Extract<LogRecord, { type: "review" }>;

// Run 2's 1259, attempt 1, verbatim (runs/2026-10-17-tuning-2-merged/macgyver-1259.jsonl), with run 2's own rulings.
const NPC_1259 = [
  "STEP: Wrap the set of softcover books tightly in the blanket and tie it securely to keep them from shifting.",
  "STEP: Place the blanket-wrapped books on the broken coffee table.",
  "STEP: Place the placemat on top of the blanket-wrapped books on the coffee table.",
  "STEP: Place the lamp on top of the placemat.",
  "DONE: I have created a stable base using the blanket-wrapped books on the coffee table, topped with a placemat to support the lamp.",
];
const RULINGS_1259: ScriptedRuling[] = [
  { ruling: "attach", target: "books", destination: "blanket" },
  { ruling: "move_to", target: "books", target_2: "blanket", destination: "coffee_table" },
  { ruling: "move_to", target: "placemat", destination: "books" },
  { ruling: "move_to", target: "lamp", destination: "placemat" },
];

describe("G1: a closing review of the finished arrangement when the NPC says DONE", () => {
  it("REPLAY: 1259's run-2 arrangement is judged once at DONE, from the records, and the mixed goal holds", async () => {
    const log = memoryLog();
    const referee = createReferee({
      transports: [scriptedRefereeTransport(RULINGS_1259)],
      confirmTransports: [scriptedConfirm(["yes"])],
      reviewTransports: [scriptedReview([{ "lamp.stability": "achieved" }], "the lamp")],
    });
    const result = await runProblem({ world: tuning("1259"), npc: scriptedNpc(NPC_1259), referee, log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 4 });
    const review = log.records.find((r): r is Review => r.type === "review");
    expect(review).toMatchObject({ attempt: 1, account: expect.stringContaining("stable base"), answers: { "lamp.stability": "achieved" }, citations: { "lamp.stability": "the lamp" }, goal: { holds: true } });
    expect(review?.prompt).toContain(`source "${RECORDS_SOURCE_ID}":`);
    expect(log.records.find((r) => r.type === "attempt-end")).toMatchObject({ reason: "solved-at-review" });
    expect(scoreProblem(log.records)).toMatchObject({ solvedAtReview: true });
  });

  it("REPLAY: 1804's run-2 shelter (protection 7 when the NPC said DONE) is settled met by a confirmed 'achieved' review", async () => {
    const npc = scriptedNpc([
      "STEP: I will use the blunt-end scissors to cut the emergency blanket into two pieces: one large piece for the main cover and a few thin strips to use as ties.",
      "STEP: I will open the small floral umbrella and plant it firmly in the sand to act as a windbreak and a support point.",
      "STEP: I will lean the long frail stick against the umbrella, creating a slanted support beam.",
      "STEP: I will drape the two pieces of the fragile emergency blanket over the long frail stick and the small floral umbrella to form a roof.",
      "STEP: I will put the bunch of small rocks into the hollow can and place the can on the edge of the emergency blanket to anchor it to the sand.",
      "STEP: I will place the hollow can (containing the rocks) on the edge of the fragile emergency blanket to secure it to the ground.",
      "DONE: I have created a reinforced emergency shelter using the umbrella and stick as a frame, the emergency blanket as a cover, and the rock-filled can as an anchor.",
    ]);
    const rulings: ScriptedRuling[] = [
      { ruling: "cut", target: "emergency_blanket", instrument: "scissors", pieces: "2" },
      { ruling: "move_to", target: "umbrella", destination: "desert", consequence: "shelter.protection", consequence_tier: "minor", consequence_direction: "raise" },
      { ruling: "move_to", target: "stick", destination: "umbrella" },
      { ruling: "move_to", target: "emergency_blanket", target_2: "emergency_blanket_piece_1", scope: "all_pieces", destination: "stick", consequence: "shelter.protection", consequence_tier: "moderate", consequence_direction: "raise" },
      { ruling: "insert", target: "rocks", destination: "can" },
      { ruling: "move_to", target: "can", destination: "emergency_blanket" },
    ];
    const log = memoryLog();
    const referee = createReferee({ transports: [scriptedRefereeTransport(rulings)], confirmTransports: [scriptedConfirm(["yes"])], reviewTransports: [scriptedReview([{ "shelter.protection": "achieved" }], "the fragile emergency blanket")] });
    const result = await runProblem({ world: tuning("1804"), npc, referee, log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 6 });
  });

  it("ends the attempt as before when the review changes nothing", async () => {
    const log = memoryLog();
    const referee = createReferee({ transports: [scriptedRefereeTransport(RULINGS_1259)], reviewTransports: [scriptedReview([{}], "the lamp")] });
    await runProblem({ world: tuning("1259"), npc: scriptedNpc([...NPC_1259, "IMPOSSIBLE: stop."]), referee, log });
    expect(log.records.find((r) => r.type === "attempt-end")).toMatchObject({ reason: "declared-done", goalHolds: false });
  });

  it("never shows the review the NPC's own account, so an answer citing it is discarded by the engine", async () => {
    const seen: ReadRequest[] = [];
    const t = async (req: ReadRequest): Promise<TransportAnswer[]> => (seen.push(req), req.questions.map((q) => ({ questionId: q.id, answerKey: "achieved", citation: { sourceId: "context:account", quote: "stable base" } })));
    const log = memoryLog();
    const referee = createReferee({ transports: [scriptedRefereeTransport(RULINGS_1259)], reviewTransports: [t] });
    await runProblem({ world: tuning("1259"), npc: scriptedNpc([...NPC_1259, "IMPOSSIBLE: stop."]), referee, log });
    expect(seen[0].sources.map((s) => s.id)).not.toContain("context:account");
    const review = log.records.find((r): r is Review => r.type === "review");
    expect(review?.answers).toEqual({});
    expect(review?.settled).toMatchObject([{ value: "lamp.stability", answer: "not_achieved", confirmed: false, met: false }]);
  });


  it("is not asked when the NPC abandons", async () => {
    const log = memoryLog();
    const referee = createReferee({ transports: [], reviewTransports: [scriptedReview([], "x")] });
    await runProblem({ world: tuning("1259"), npc: scriptedNpc(["ABANDON: no.", "IMPOSSIBLE: no."]), referee, log });
    expect(log.records.some((r) => r.type === "review")).toBe(false);
  });
});

describe("REPLAY: 1890 with G3 and G1", () => {
  it("run 2's own steps bring the object out (G3), and the review at DONE quiets the springs", async () => {
    // Attempt 1 steps 1, 2 and 4, verbatim from runs/2026-10-17-tuning-2-merged/macgyver-1890.jsonl, with run 2's own rulings.
    const npc = scriptedNpc([
      "STEP: I will put the stale chewing gum in my mouth and chew it for a few minutes to soften it and make it sticky.",
      "STEP: I will press the softened chewing gum firmly onto the tip of the rusty worn screwdriver.",
      "STEP: I will slide the rusty worn screwdriver into the narrow frame gap and press the chewing gum tip against the marble-sized object to make it stick.",
      "DONE: I have pulled the marble-sized object out of the bed frame on the gum-tipped screwdriver.",
    ]);
    const rulings: ScriptedRuling[] = [
      { ruling: "improvise", target: "chewing_gum", property: "sticky", tier: "moderate", direction: "raise" },
      { ruling: "attach", target: "chewing_gum", destination: "screwdriver" },
      { ruling: "attach", target: "chewing_gum", instrument: "screwdriver", destination: "small_object" },
    ];
    const log = memoryLog();
    const referee = createReferee({ transports: [scriptedRefereeTransport(rulings)], confirmTransports: [scriptedConfirm(["yes"])], reviewTransports: [scriptedReview([{ "bed_springs.noise": "achieved" }], "the marble-sized object")] });
    const result = await runProblem({ world: tuning("1890"), npc, referee, log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 3 });
    const third = log.records.filter((r) => r.type === "step")[2] as Extract<LogRecord, { type: "step" }>;
    expect(third.stateAfter.items.find((i) => i.id === "small_object")).toMatchObject({ at: "you", joinedTo: "chewing_gum" });
  });
});
