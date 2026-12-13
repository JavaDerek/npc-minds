import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import type { World } from "../../world/schema.js";
import { createReferee } from "../../referee/referee.js";
import { judgedClauses } from "../../world/goal.js";
import { scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());

// Pinned: the worlds run 4 played (429 was re-authored after runs 4-7), never the live data worlds.
const tuning = (id: string): World => replayWorld("2026-10-17-tuning-4-full", id);
type Step = Extract<LogRecord, { type: "step" }>;
type Review = Extract<LogRecord, { type: "review" }>;
const steps = (log: LogRecord[]) => log.filter((r): r is Step => r.type === "step");

describe("G10: the closing review judges whether the finished arrangement achieves what each goal value measures", () => {
  it("reviews only the values the goal is judged by, each with the direction the goal points", () => {
    expect(judgedClauses(tuning("1850")).map(({ value, direction }) => ({ value, direction }))).toEqual([{ value: "fruit_crop.protection", direction: "raise" }]);
    expect(judgedClauses(tuning("1890")).map(({ value, direction }) => ({ value, direction }))).toEqual([{ value: "bed_springs.noise", direction: "lower" }]);
    expect(judgedClauses(tuning("429")).map((v) => v.value)).toEqual(["pathway.completion", "pathway.stability", "pathway.bed_access"]);
  });

  it("REPLAY run 4's 1850 attempt 1 (protection 9 at DONE, review said none): 'achieved', confirmed, closes it", async () => {
    // Attempt 1 steps 1, 3, 4, 5 and 6 and the DONE, verbatim from runs/2026-10-17-tuning-4-full/macgyver-1850.jsonl, with its own rulings.
    const npc = scriptedNpc([
      "STEP: Use the pruning shears to cut the large blue tarp into several smaller, manageable strips.",
      "STEP: Use the thin string to tie the mesh tarp pieces around the fruit crop on the trees.",
      "STEP: Use the light bamboo stakes and the remaining thin string to create a supportive frame around the fruit trees.",
      "STEP: Use the thin string to hang the watering can from one of the bamboo stakes, and use the chipped hammer to strike the can to ensure it makes a loud noise.",
      "STEP: Use the thin string to tie the chipped hammer to the watering can so that it swings and hits the metal/plastic of the can.\n\nDONE: I have protected the fruit crop.",
    ]);
    const rulings: ScriptedRuling[] = [
      { ruling: "cut", target: "blue_tarp", instrument: "pruning_shears", pieces: "6" },
      { ruling: "attach", target: "blue_tarp_piece_1", scope: "all_pieces", instrument: "thin_string", destination: "fruit_crop", consequence: "fruit_crop.protection", consequence_tier: "moderate", consequence_direction: "raise" },
      { ruling: "attach", target: "bamboo_stakes", instrument: "thin_string", destination: "fruit_trees", consequence: "fruit_crop.protection", consequence_tier: "minor", consequence_direction: "raise" },
      { ruling: "attach", target: "watering_can", instrument: "thin_string", destination: "bamboo_stakes" },
      { ruling: "attach", target: "hammer", instrument: "thin_string", destination: "watering_can", consequence: "fruit_crop.protection", consequence_tier: "minor", consequence_direction: "raise" },
    ];
    const log = memoryLog();
    const referee = createReferee({ transports: [scriptedRefereeTransport(rulings)], confirmTransports: [scriptedConfirm(["yes"])], reviewTransports: [scriptedReview([{ "fruit_crop.protection": "achieved" }], "the large blue tarp")] });
    const result = await runProblem({ world: tuning("1850"), npc, referee, log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 5 });
    const review = log.records.find((r): r is Review => r.type === "review");
    expect(review).toMatchObject({ trigger: "done", answers: { "fruit_crop.protection": "achieved" }, goal: { holds: true } });
    expect(review?.settled).toMatchObject([{ value: "fruit_crop.protection", answer: "achieved", confirmed: true, met: true }]);
  });

  it("'achieved' unconfirmed does not settle the clause, and leaves the value where the steps put it", async () => {
    const log = memoryLog();
    const referee = createReferee({ transports: [], confirmTransports: [scriptedConfirm(["no"])], reviewTransports: [scriptedReview([{ "fruit_crop.protection": "achieved" }], "the large blue tarp")] });
    await runProblem({ world: tuning("1850"), npc: scriptedNpc(["DONE: protected.", "IMPOSSIBLE: stop."]), referee, log });
    const r = log.records.find((x): x is Review => x.type === "review");
    expect(r?.settled).toMatchObject([{ value: "fruit_crop.protection", answer: "achieved", confirmed: false, met: false }]);
    expect(r?.stateAfter.items.find((i) => i.id === "fruit_crop")?.props.protection).toBe(0);
    expect(r?.goal.holds).toBe(false);
  });
});

describe("G9: an attempt that runs to its step budget is reviewed as it stands", () => {
  it("REPLAY run 4's 429 attempt 2 (8 steps, no DONE, review never asked): reviewed at the budget and solved", async () => {
    // Attempt 2's eight steps, verbatim, with run 4's own rulings (completion 2, stability 8, bed access 0 after them).
    const npc = scriptedNpc([
      "STEP: I will unroll the aluminum foil and lay it flat on the wet garden ground to create the first waterproof layer.",
      "STEP: I will lay the handful of bubble wrap directly on top of the aluminum foil.",
      "STEP: I will use the roll of masking tape to tape the edges of the bubble wrap to the aluminum foil.",
      "STEP: I will spread the fishing net over the top of the bubble wrap and aluminum foil assembly.",
      "STEP: I will use the roll of masking tape to tape the edges of the fishing net to the bubble wrap and aluminum foil.",
      "STEP: I will place the empty paint can on one end of the fishing net/bubble wrap/foil assembly to weigh it down.",
      "STEP: I will place the jar of tomato sauce on the opposite end of the fishing net/bubble wrap/foil assembly to weigh it down.",
      "STEP: I will place the can of shaving cream in the middle of the fishing net/bubble wrap/foil assembly to weigh it down.",
    ]);
    const stab: Partial<ScriptedRuling> = { consequence: "pathway.stability", consequence_tier: "minor", consequence_direction: "raise" };
    const rulings: ScriptedRuling[] = [
      { ruling: "move_to", target: "aluminum_foil_roll", destination: "garden_ground", consequence: "pathway.completion", consequence_tier: "minor", consequence_direction: "raise" },
      { ruling: "move_to", target: "bubble_wrap", destination: "aluminum_foil_roll" },
      { ruling: "attach", target: "bubble_wrap", instrument: "masking_tape_roll", destination: "aluminum_foil_roll" },
      { ruling: "move_to", target: "fishing_net", destination: "bubble_wrap" },
      { ruling: "attach", target: "fishing_net", instrument: "masking_tape_roll", destination: "bubble_wrap", ...stab },
      { ruling: "move_to", target: "paint_can", destination: "fishing_net", ...stab },
      { ruling: "move_to", target: "tomato_sauce_jar", destination: "fishing_net", ...stab },
      { ruling: "move_to", target: "shaving_cream_can", destination: "fishing_net", ...stab },
    ];
    const log = memoryLog();
    const referee = createReferee({
      transports: [scriptedRefereeTransport(rulings)],
      confirmTransports: [scriptedConfirm(["yes", "yes", "yes"])],
      // Judged goals: stability reaching 8 by step credits no longer counts on its own -- it is judged too.
      reviewTransports: [scriptedReview([{ "pathway.completion": "achieved", "pathway.stability": "achieved", "pathway.bed_access": "achieved" }], "the fishing net")],
    });
    const result = await runProblem({ world: tuning("429"), npc, referee, log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 8 });
    expect(log.records.find((r): r is Review => r.type === "review")).toMatchObject({ trigger: "step-budget", goal: { holds: true } });
  });
});

describe("G8: a listed effect's consequence may move several values", () => {
  it("moves consequence, consequence_2.. in one improvised ruling", async () => {
    const log = memoryLog();
    const rule: ScriptedRuling = { ruling: "move_to", target: "aluminum_foil_roll", destination: "garden_ground", consequence: "pathway.completion", consequence_2: "pathway.bed_access", consequence_tier: "moderate", consequence_direction: "raise" };
    await runProblem({ world: tuning("429"), npc: scriptedNpc(["STEP: I lay the foil along the whole route to the beds.", "IMPOSSIBLE: stop."]), referee: createReferee({ transports: [scriptedRefereeTransport([rule])] }), log });
    const s = steps(log.records)[0];
    const p = s.stateAfter.items.find((i) => i.id === "pathway")?.props;
    expect([p?.completion, p?.bed_access]).toEqual([5, 5]);
  });
});

describe("G11: a cut with no instrument is a tear by hand", () => {
  it("REPLAY run 4's 1627 tear ('tear several pages out ... into thin strips'), refused seven times there, now makes the pieces", async () => {
    const log = memoryLog();
    await runProblem({ world: tuning("1627"), npc: scriptedNpc(["STEP: I will tear several pages out of the hardback encyclopedia and shred them into very fine, thin strips.", "IMPOSSIBLE: stop."]), referee: createReferee({ transports: [scriptedRefereeTransport([{ ruling: "cut", target: "encyclopedia", pieces: "12" }])] }), log });
    const s = steps(log.records)[0];
    expect(s.outcome).toMatchObject({ kind: "listed", effect: "cut" });
    expect(s.stateAfter.items.filter((i) => i.id === "encyclopedia" || i.id.startsWith("encyclopedia_piece_"))).toHaveLength(12);
  });
});

describe("REPLAY run 4's 1627 attempt 3 with G11 and G9", () => {
  it("the tears now land, and the arrangement standing at the step budget is reviewed and solves", async () => {
    // Attempt 3's eight steps, verbatim from runs/2026-10-17-tuning-4-full/macgyver-1627.jsonl, with run 4's own rulings.
    const npc = scriptedNpc([
      "STEP: I will tear several pages out of the hardback encyclopedia and shred them into very fine, thin strips.",
      "STEP: I will mix the shredded paper from the encyclopedia with the small pile of dry grass to form a loose tinder nest.",
      "STEP: I will lift the hardback encyclopedia off the small pile of dry grass.",
      "STEP: I will tear the mini chocolate wrapper into a very thin, hair-like strip of aluminum foil.",
      "STEP: I will place the thin, hair-like strip of aluminum foil across the terminals of the ancient battery.",
      "STEP: I will place the small pile of dry grass and shredded paper on top of the thin aluminum strip that is bridging the battery terminals.",
      "STEP: I will lift the hardback encyclopedia off the small pile of dry grass and the mini chocolate wrapper.",
      "STEP: I will check if the small pile of dry grass and shredded paper on the mini chocolate wrapper has caught fire.",
    ]);
    const rulings: ScriptedRuling[] = [
      { ruling: "cut", target: "encyclopedia", pieces: "12" },
      { ruling: "move_to", target: "encyclopedia", destination: "grass_pile" },
      { ruling: "move_to", target: "encyclopedia", destination: "you" },
      { ruling: "cut", target: "chocolate_wrapper", pieces: "2" },
      { ruling: "move_to", target: "chocolate_wrapper", destination: "battery" },
      { ruling: "move_to", target: "grass_pile", target_2: "encyclopedia", destination: "chocolate_wrapper" },
      { ruling: "move_to", target: "encyclopedia", destination: "you" },
      { ruling: "flavour" },
    ];
    const log = memoryLog();
    const referee = createReferee({ transports: [scriptedRefereeTransport(rulings)], confirmTransports: [scriptedConfirm(["yes"])], reviewTransports: [scriptedReview([{ "fire.burning": "achieved" }], "the ancient battery")] });
    const result = await runProblem({ world: tuning("1627"), npc, referee, log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 8 });
    expect(steps(log.records).filter((s) => s.outcome.kind === "refused")).toHaveLength(0);
    expect(log.records.find((r): r is Review => r.type === "review")).toMatchObject({ trigger: "step-budget", goal: { holds: true } });
  });
});

describe("429 with its flower beds in view (a constructed plan, not a replay: no run ever built toward the beds)", () => {
  it("unrolling the foil to its length and laying it to the beds puts it there, in the records the review reads", async () => {
    const rulings: ScriptedRuling[] = [
      { ruling: "extend", target: "aluminum_foil_roll", degree: "full" },
      { ruling: "move_to", target: "aluminum_foil_roll", destination: "flower_beds" },
    ];
    const log = memoryLog();
    await runProblem({ world: tuning("429"), npc: scriptedNpc(["STEP: I unroll the whole roll of aluminum foil.", "STEP: I lay the unrolled foil along the ground all the way to the flower beds.", "DONE: the foil path runs to the flower beds.", "IMPOSSIBLE: stop."]), referee: createReferee({ transports: [scriptedRefereeTransport(rulings)], reviewTransports: [scriptedReview([{}], "x")] }), log });
    const s = steps(log.records);
    expect(s[1].outcome).toMatchObject({ kind: "listed", effect: "move_to" });
    expect(log.records.find((r): r is Review => r.type === "review")?.prompt).toContain("In the flower beds, 200 cm beyond your reach: the roll of aluminum foil.");
  });
});
