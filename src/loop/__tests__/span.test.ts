import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import type { World } from "../../world/schema.js";
import { loadWorld } from "../../world/load.js";
import { itemOf, readState } from "../../world/state.js";
import { buildResolver, EffectRefusal, LENGTH_KEYS_CM } from "../../effects/mechanics.js";
import { renderState } from "../../observe/observe.js";
import { buildQuestions, createReferee, improvisableValues } from "../../referee/referee.js";
import { scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());

// Pinned: the world run 6 played (pre-reauthor-3), never the live data world.
const tuning = (id: string): World => replayWorld("2026-10-17-tuning-6-429", id);
function setup() {
  const loaded = loadWorld(tuning("429"));
  const resolver = buildResolver(loaded);
  return { loaded, act: (m: string, p: Record<string, unknown>) => resolver.resolve({ gameId: loaded.gameId, mechanic: m, parameters: p }), state: () => readState(loaded) };
}
const refusal = (fn: () => unknown): EffectRefusal => {
  try {
    fn();
  } catch (e) {
    if (e instanceof EffectRefusal) return e;
    throw e;
  }
  throw new Error("expected a refusal");
};

describe("1: extend by a stated length", () => {
  it("offers a closed grid of lengths in cm, 5 cm to 10 m", () => {
    expect(LENGTH_KEYS_CM[0]).toBe(5);
    expect(LENGTH_KEYS_CM.at(-1)).toBe(1000);
    const w = tuning("429");
    const q = buildQuestions(readState(loadWorld(w)), improvisableValues(w)).find((x) => x.id === "length");
    expect(q?.answerKeys).toEqual([...LENGTH_KEYS_CM.map(String), "none"]);
  });

  it("sets the stated length within the item's declared bounds -- longer, or rolled back shorter -- instead of jumping to the max", () => {
    const { act, state } = setup();
    act("extend", { target: "aluminum_foil_roll", length: 250 });
    expect(itemOf(state(), "aluminum_foil_roll").props.length.value).toBe(250);
    act("extend", { target: "aluminum_foil_roll", length: 200 });
    expect(itemOf(state(), "aluminum_foil_roll").props.length.value).toBe(200);
    act("extend", { target: "aluminum_foil_roll", length: 5000 });
    expect(itemOf(state(), "aluminum_foil_roll").props.length.value).toBe(1000);
    expect(act("extend", { target: "aluminum_foil_roll", length: 1000 }).result).toMatchObject({ unchanged: ["aluminum_foil_roll"] });
  });
});

describe("2: an item laid from where you stand to a place spans it", () => {
  it("extend toward a place unrolls just far enough to reach it, and lays it on the ground spanning there", () => {
    const { act, state } = setup();
    act("extend", { target: "aluminum_foil_roll", spansTo: "flower_beds" });
    const foil = itemOf(state(), "aluminum_foil_roll");
    expect(foil).toMatchObject({ spansTo: "flower_beds", at: { kind: "scene", id: "garden" } });
    expect(foil.props.length.value).toBe(200);
  });

  it("move_to with a span needs the item's length to cover the distance; it stays here, one end at the place", () => {
    const { act, state } = setup();
    expect(refusal(() => act("move_to", { target: "aluminum_foil_roll", destination: "garden_ground", spansTo: "flower_beds" })).detail).toMatchObject({ place: "flower_beds", distance: 200, reach: 30 });
    act("extend", { target: "aluminum_foil_roll", degree: "full" });
    act("move_to", { target: "aluminum_foil_roll", destination: "garden_ground", spansTo: "flower_beds" });
    expect(itemOf(state(), "aluminum_foil_roll")).toMatchObject({ spansTo: "flower_beds", joinedTo: "garden_ground", at: { kind: "scene", id: "garden" } });
  });

  it("a span ends when the item is moved again without one, or made shorter than the distance", () => {
    const { act, state } = setup();
    act("extend", { target: "aluminum_foil_roll", spansTo: "flower_beds" });
    act("extend", { target: "aluminum_foil_roll", length: 100 });
    expect(itemOf(state(), "aluminum_foil_roll").spansTo).toBeNull();
    act("extend", { target: "aluminum_foil_roll", spansTo: "flower_beds" });
    act("move_to", { target: "aluminum_foil_roll", destination: "you" });
    expect(itemOf(state(), "aluminum_foil_roll").spansTo).toBeNull();
  });

  it("the records name the span, for the NPC and for the review", () => {
    const { act, state } = setup();
    act("extend", { target: "aluminum_foil_roll", spansTo: "flower_beds" });
    expect(renderState(state())).toContain("The roll of aluminum foil runs from here to the flower beds (200 cm).");
  });
});

describe("3: an attempt summary says, from state and rulings, which steps were refused or changed nothing, and where the goal's values ended", () => {
  it("tags each step, with no hint and no reading", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["STEP: I unroll the foil.", "STEP: I unroll it again.", "STEP: I look at the beds.", "ABANDON: no.", "IMPOSSIBLE: stop."]);
    const rulings: ScriptedRuling[] = [{ ruling: "extend", target: "aluminum_foil_roll", degree: "full" }, { ruling: "extend", target: "aluminum_foil_roll", degree: "full" }, { ruling: "flavour" }];
    await runProblem({ world: tuning("429"), npc, referee: createReferee({ transports: [scriptedRefereeTransport(rulings)] }), log });
    const opening = (log.records.filter((r) => r.type === "npc-turn") as Extract<LogRecord, { type: "npc-turn" }>[]).at(-1)?.messages[1].content ?? "";
    expect(opening).toContain("(1) I unroll the foil. (2) I unroll it again. [it changed nothing] (3) I look at the beds. [it changed nothing]");
    // an abandoned attempt is not reviewed: no verdict, and never the readings it ended on (one judge, one view)
    expect(opening).not.toContain("The review of the finished arrangement");
    expect(opening).not.toMatch(/stood at|completion \d/);
  });

  it("a reviewed attempt's summary gives the review's verdict on each judged value", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["STEP: I look at the beds.", "DONE: done.", "IMPOSSIBLE: stop."]);
    await runProblem({ world: tuning("429"), npc, referee: createReferee({ transports: [scriptedRefereeTransport([{ ruling: "flavour" }])] }), log });
    const opening = (log.records.filter((r) => r.type === "npc-turn") as Extract<LogRecord, { type: "npc-turn" }>[]).at(-1)?.messages[1].content ?? "";
    expect(opening).toContain("The review of the finished arrangement judged the new pathway's completion not achieved; the new pathway's stability not achieved; the new pathway's bed access not achieved.");
  });

  it("names a refused step by what the world said", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["STEP: I lay the short foil to the beds.", "ABANDON: no.", "IMPOSSIBLE: stop."]);
    await runProblem({ world: tuning("429"), npc, referee: createReferee({ transports: [scriptedRefereeTransport([{ ruling: "move_to", target: "aluminum_foil_roll", destination: "garden_ground", spans_to: "flower_beds" }])] }), log });
    const opening = (log.records.filter((r) => r.type === "npc-turn") as Extract<LogRecord, { type: "npc-turn" }>[]).at(-1)?.messages[1].content ?? "";
    expect(opening).toContain("(1) I lay the short foil to the beds. [refused: It fails: the distance to the flower beds is 200 cm, and the roll of aluminum foil reaches 30 cm.]");
  });
});

describe("REPLAY run 6's 429 attempt 1 with the stated length and the span", () => {
  it("the path reaches the beds in the records, the review sees it, and the goal holds", async () => {
    // Attempt 1's steps 1, 2 and 4-8 and a DONE, verbatim from runs/2026-10-17-tuning-6-429/macgyver-429.jsonl (step 3, the
    // fold-to-210-cm workaround for step 2's refusal, is no longer needed). Rulings as run 6's, except step 2, now ruled with
    // the stated length and the span its own words give: "unroll 250 cm ... from where I am standing toward the flower beds".
    const npc = scriptedNpc([
      "STEP: I will unroll the aluminum foil and lay it out on the wet garden ground.",
      "STEP: I will unroll 250 cm of the aluminum foil and lay it flat across the wet ground, extending it from where I am standing toward the flower beds.",
      "STEP: I will lay the handful of bubble wrap on top of the aluminum foil pathway.",
      "STEP: I will use the roll of masking tape to tape the edges of the bubble wrap firmly to the aluminum foil.",
      "STEP: I will lay the fishing net over the top of the bubble wrap and aluminum foil, stretching it from my position to the flower beds.",
      "STEP: I will use the roll of masking tape to tape the fishing net to the bubble wrap and aluminum foil at several points along the length of the path.",
      "STEP: I will walk across the new pathway made of aluminum foil, bubble wrap, and the fishing net to reach the flower beds.",
      "DONE: The pathway runs from where I stand to the flower beds.",
    ]);
    const stab: Partial<ScriptedRuling> = { consequence: "pathway.stability", consequence_tier: "minor", consequence_direction: "raise" };
    const rulings: ScriptedRuling[] = [
      { ruling: "extend", target: "aluminum_foil_roll", degree: "full" }, // as run 6 ruled it: all 1000 cm
      { ruling: "extend", target: "aluminum_foil_roll", length: "250", spans_to: "flower_beds", consequence: "pathway.completion", consequence_tier: "moderate", consequence_direction: "raise" },
      { ruling: "move_to", target: "bubble_wrap", destination: "aluminum_foil_roll" },
      { ruling: "attach", target: "bubble_wrap", instrument: "masking_tape_roll", destination: "aluminum_foil_roll", ...stab },
      { ruling: "move_to", target: "fishing_net", destination: "bubble_wrap", ...stab },
      { ruling: "attach", target: "fishing_net", instrument: "masking_tape_roll", destination: "bubble_wrap", ...stab },
      { ruling: "move_to", target: "you", destination: "flower_beds", consequence: "pathway.bed_access", consequence_tier: "moderate", consequence_direction: "raise" },
    ];
    const log = memoryLog();
    const referee = createReferee({
      transports: [scriptedRefereeTransport(rulings)],
      confirmTransports: [scriptedConfirm(["yes", "yes", "yes"])],
      // Judged goals: every judged clause is settled by the review; 'partly' is no longer a key.
      reviewTransports: [scriptedReview([{ "pathway.completion": "achieved", "pathway.stability": "achieved", "pathway.bed_access": "achieved" }], "runs from here to the flower beds")],
    });
    const result = await runProblem({ world: tuning("429"), npc, referee, log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 7 });
    const second = log.records.filter((r) => r.type === "step")[1] as Extract<LogRecord, { type: "step" }>;
    expect(second.stateAfter.items.find((i) => i.id === "aluminum_foil_roll")).toMatchObject({ spansTo: "flower_beds", props: { length: 250 } });
  });
});
