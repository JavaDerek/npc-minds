import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, IMPROVISED_RULING } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { parseWorld } from "../../world/schema.js";
import { loadWorld } from "../../world/load.js";
import { itemOf, readState } from "../../world/state.js";
import { goalStatus, judgedClauses } from "../../world/goal.js";
import { buildResolver, SETTLE_GOAL } from "../../effects/mechanics.js";
import { createReferee, REVIEW_KEYS } from "../../referee/referee.js";
import { scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());
type Review = Extract<LogRecord, { type: "review" }>;
const review = (log: LogRecord[]) => log.filter((r): r is Review => r.type === "review");

describe("judged goal clauses are settled by one whole-result judgement, not by a running total", () => {
  it("splits a goal into physical clauses (code reads state) and judged ones (on an improvisable value)", () => {
    expect(judgedClauses(parseWorld(fixture("macgyver-1253")))).toEqual([{ value: "vase.leak", kind: "reach", direction: "lower", op: "<=", target: 0, start: 10 }]);
    expect(judgedClauses(parseWorld(fixture("macgyver-1890")))).toEqual([]);
    expect(judgedClauses(replayWorld("2026-10-17-heldout-1891-rerun", "1891"))).toEqual([{ value: "fern.damage", kind: "keep", direction: "lower", op: "==", target: 0, start: 0 }]);
  });

  it("running values alone can no longer meet a judged clause; only a settlement does", () => {
    const loaded = loadWorld(parseWorld(fixture("macgyver-1253")));
    const resolver = buildResolver(loaded);
    const leak = itemOf(readState(loaded), "vase").props.leak;
    resolver.resolve({ gameId: loaded.gameId, mechanic: IMPROVISED_RULING, parameters: { targets: [{ entityId: leak.resourceId, tier: "major", amount: -10 }], rationale: "r", citedAct: "x", confirmation: "c" } });
    expect(itemOf(readState(loaded), "vase").props.leak.value).toBe(0);
    expect(goalStatus(loaded).holds).toBe(false);
    resolver.resolve({ gameId: loaded.gameId, mechanic: SETTLE_GOAL, parameters: { value: "vase.leak", met: true, citedAct: "x", confirmation: "c" } });
    expect(goalStatus(loaded).holds).toBe(true);
  });

  it("a physical-only goal is unchanged: code checks state, mid-attempt", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["STEP: I press the gum on the screwdriver.", "STEP: I fish the object out."]);
    const rulings: ScriptedRuling[] = [{ ruling: "attach", target: "chewing_gum", destination: "screwdriver" }, { ruling: "attach", target: "small_object", destination: "chewing_gum", instrument: "screwdriver" }];
    const result = await runProblem({ world: parseWorld(fixture("macgyver-1890")), npc, referee: createReferee({ transports: [scriptedRefereeTransport(rulings)] }), log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 2 });
    expect(review(log.records)).toHaveLength(0);
  });

  it("names its keys: achieved / not_achieved for a value to reach, unharmed / harmed for one to keep", () => {
    expect(REVIEW_KEYS).toEqual({ reach: ["achieved", "not_achieved"], keep: ["unharmed", "harmed"] });
  });
});

describe("REPLAY run 8's 429 attempt 1 (the false pass: four +2 credits summed to the >= 8 goal at step 4)", () => {
  // Attempt 1's four steps verbatim from runs/2026-10-17-tuning-8-429/macgyver-429.jsonl, with run 8's own rulings, then DONE.
  const npc = () =>
    scriptedNpc([
      "STEP: I will unroll the aluminum foil and lay it out on the ground, then place the bubble wrap on top of it.",
      "STEP: I will unroll the aluminum foil until it reaches the flower beds (200 cm) and use the masking tape to tape the bubble wrap firmly to the foil.",
      "STEP: I will lay the fishing net over the aluminum foil pathway and use the masking tape to secure the net to the foil at several points.",
      "STEP: I will place the bubble wrap on top of the aluminum foil and secure it under the fishing net using the masking tape.",
      "DONE: The pathway is finished.",
      "IMPOSSIBLE: stop.",
    ]);
  const credit: Partial<ScriptedRuling> = { consequence: "pathway.walkability", consequence_tier: "minor", consequence_direction: "raise" };
  const rulings = (): ScriptedRuling[] => [
    { ruling: "extend", target: "aluminum_foil", degree: "full", ...credit },
    { ruling: "extend", target: "aluminum_foil", degree: "slight", length: "200", spans_to: "flower_beds", ...credit },
    { ruling: "attach", target: "fishing_net", instrument: "masking_tape", destination: "aluminum_foil", ...credit },
    { ruling: "attach", target: "bubble_wrap", instrument: "masking_tape", destination: "aluminum_foil", ...credit },
  ];
  const world = () => replayWorld("2026-10-17-tuning-8-429", "429");

  it("the summed credits reach 8 but no longer pass by themselves; the review decides, and 'not_achieved' does not settle it", async () => {
    const log = memoryLog();
    const referee = createReferee({ transports: [scriptedRefereeTransport(rulings())], reviewTransports: [scriptedReview([{ "pathway.walkability": "not_achieved" }], "the roll of aluminum foil")] });
    const result = await runProblem({ world: world(), npc: npc(), referee, log, maxAttempts: 1 });
    const steps = log.records.filter((r) => r.type === "step") as Extract<LogRecord, { type: "step" }>[];
    expect(steps[3].stateAfter.items.find((i) => i.id === "pathway")?.props.walkability).toBe(8);
    expect(steps[3].goal.holds).toBe(false);
    expect(review(log.records)[0]).toMatchObject({ trigger: "done", answers: { "pathway.walkability": "not_achieved" }, goal: { holds: false } });
    expect(result.outcome).not.toBe("solved");
  });

  it("'achieved' unconfirmed does not settle it either; confirmed, it does", async () => {
    const run = async (confirm: "yes" | "no") => {
      const log = memoryLog();
      const referee = createReferee({ transports: [scriptedRefereeTransport(rulings())], confirmTransports: [scriptedConfirm([confirm])], reviewTransports: [scriptedReview([{ "pathway.walkability": "achieved" }], "the roll of aluminum foil")] });
      return runProblem({ world: world(), npc: npc(), referee, log, maxAttempts: 1 });
    };
    expect((await run("no")).outcome).not.toBe("solved");
    expect(await run("yes")).toMatchObject({ outcome: "solved", solvedAtAttempt: 1 });
  });
});

describe("REPLAY 1891's re-run attempt 2 (the false fail: one +2 debit left damage at 2 against == 0)", () => {
  // Attempt 2 verbatim from runs/2026-10-17-heldout-1891-rerun/macgyver-1891.jsonl, with its own rulings, then its DONE.
  const npc = () =>
    scriptedNpc([
      "STEP: I will tear a long piece of aluminum foil and wrap it tightly around the handle and bowl of the flexible plastic serving spoon.",
      "STEP: I will pour the cup of lukewarm water slowly down the inside edges of the tall slim planter.",
      "STEP: I will insert the reinforced plastic serving spoon into the gap between the soil and the wall of the tall slim planter.",
      "STEP: I will push the reinforced plastic serving spoon deeper into the soil along the side of the planter and lever the fern's root ball up and out.",
      "STEP: I will pick up the delicate fern and place it gently into the shorter wide planter.",
      "DONE: The fern has been transplanted into the wide planter.",
      "IMPOSSIBLE: stop.",
    ]);
  const rulings = (): ScriptedRuling[] => [
    { ruling: "attach", target: "foil_roll", destination: "serving_spoon" },
    { ruling: "flavour" },
    { ruling: "insert", target: "serving_spoon", destination: "tall_planter_interior" },
    { ruling: "move_to", target: "fern", destination: "transplant_setting", instrument: "serving_spoon", consequence: "fern.damage", consequence_tier: "minor", consequence_direction: "raise" },
    { ruling: "insert", target: "fern", destination: "wide_planter" },
  ];
  const world = () => replayWorld("2026-10-17-heldout-1891-rerun", "1891");
  const play = async (answer: "unharmed" | "harmed", confirm: ("yes" | "no")[]) => {
    const log = memoryLog();
    const referee = createReferee({ transports: [scriptedRefereeTransport(rulings())], confirmTransports: [scriptedConfirm(confirm)], reviewTransports: [scriptedReview([{ "fern.damage": answer }], "the delicate fern")] });
    const result = await runProblem({ world: world(), npc: npc(), referee, log, maxAttempts: 1 });
    return { result, log };
  };

  it("'unharmed', confirmed, settles the keep clause though a step debit nudged damage to 2: solved", async () => {
    const { result, log } = await play("unharmed", ["yes"]);
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1 });
    const r = review(log.records)[0];
    expect(r.stateAfter.items.find((i) => i.id === "fern")).toMatchObject({ joinedTo: "wide_planter", join: "inside", props: { damage: 2 } });
    expect(r.settled).toMatchObject([{ value: "fern.damage", answer: "unharmed", confirmed: true, met: true }]);
  });

  it("'harmed' does not settle it: not solved", async () => {
    const { result, log } = await play("harmed", []);
    expect(result.outcome).not.toBe("solved");
    expect(review(log.records)[0].settled).toMatchObject([{ value: "fern.damage", answer: "harmed", confirmed: false, met: false }]);
  });
});
