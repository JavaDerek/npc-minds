import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { parseWorld, type World } from "../../world/schema.js";
import { fixture } from "../../world/__fixtures__/index.js";
import { createReferee, buildQuestions, improvisableValues } from "../../referee/referee.js";
import { scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { loadWorld } from "../../world/load.js";
import { readState } from "../../world/state.js";
import { runProblem } from "../run.js";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());

type Step = Extract<LogRecord, { type: "step" }>;
const steps = (log: LogRecord[]) => log.filter((r): r is Step => r.type === "step");
// Pinned: the world run 2 played.
const world1226 = (): World => replayWorld("2026-10-17-tuning-2-merged", "1226");
const value = (s: Step, item: string, key: string) => s.stateAfter.items.find((i) => i.id === item)?.props[key];

describe("G2: an improvised ruling names its values from the closed list, several at once", () => {
  it("asks value, value_2..value_4 with the declared improvisable values as keys", () => {
    const w = world1226();
    const q = buildQuestions(readState(loadWorld(w)), improvisableValues(w));
    for (const id of ["value", "value_2", "value_3", "value_4"]) expect(q.find((x) => x.id === id)?.answerKeys).toEqual([...improvisableValues(w), "none"]);
  });

  it("moves every named value in one ruling, each held to its own tiers", async () => {
    const log = memoryLog();
    const scrub: ScriptedRuling = { ruling: "improvise", value: "pruning_shears.rust_coverage", value_2: "rake.rust_coverage", tier: "moderate", direction: "lower" };
    await runProblem({ world: world1226(), npc: scriptedNpc(["STEP: I use the steel wool to scrub the rust off the pruning shears and the rake.", "IMPOSSIBLE: stop."]), referee: createReferee({ transports: [scriptedRefereeTransport([scrub])] }), log });
    const s = steps(log.records)[0];
    expect([value(s, "pruning_shears", "rust_coverage"), value(s, "rake", "rust_coverage")]).toEqual([45, 45]);
    expect(s.resolution).toMatchObject({ mechanic: "improvised_ruling", parameters: { targets: [{ tier: "moderate", amount: -35 }, { tier: "moderate", amount: -35 }] } });
    // both are judged goal values: the NPC is told their direction, never their readings (the readings above are state)
    expect(s.observation).toContain("The pruning shears's rust coverage goes down. The rake's rust coverage goes down.");
  });

  it("asks one confirmation for a top tier across all its values, and steps every value down if refused", async () => {
    const log = memoryLog();
    const scrub: ScriptedRuling = { ruling: "improvise", value: "pruning_shears.rust_coverage", value_2: "rake.rust_coverage", tier: "major", direction: "lower" };
    await runProblem({ world: world1226(), npc: scriptedNpc(["STEP: I scrub both.", "IMPOSSIBLE: stop."]), referee: createReferee({ transports: [scriptedRefereeTransport([scrub])], confirmTransports: [scriptedConfirm(["no"])] }), log });
    const s = steps(log.records)[0];
    expect(s.confirmation).toMatchObject({ confirmed: false });
    expect(s.resolution.parameters).toMatchObject({ targets: [{ tier: "moderate" }, { tier: "moderate" }] });
  });

  it("an improvise naming no declared value happens and changes nothing; it never reaches the engine as an undeclared value", async () => {
    const log = memoryLog();
    const free: ScriptedRuling = { ruling: "improvise", target: "steel_wool", property: "length", tier: "minor", direction: "lower" };
    await runProblem({ world: world1226(), npc: scriptedNpc(["STEP: I fluff the steel wool.", "IMPOSSIBLE: stop."]), referee: createReferee({ transports: [scriptedRefereeTransport([free])] }), log });
    const s = steps(log.records)[0];
    expect(s.outcome).toEqual({ kind: "flavour" });
    expect(s.resolution.error).toBeNull();
  });

  it("REPLAY (offline): run 2's own 1226 steps now solve inside one attempt", async () => {
    // Intents verbatim from runs/2026-10-17-tuning-2-merged/macgyver-1226.jsonl (attempt 1 steps 1, 2 and 7).
    const npc = scriptedNpc([
      "STEP: I put on the garden gloves.",
      "STEP: I use the steel wool to scrub the rust off the pruning shears and the rake.",
      "STEP: I apply the clear nail polish to the metal surfaces of the pruning shears and the rake.",
      "STEP: I apply the clear nail polish to the metal surfaces of the pruning shears and the rake.",
      "DONE: both tools are scrubbed clean and sealed against rust.",
    ]);
    const rulings: ScriptedRuling[] = [
      { ruling: "move_to", target: "garden_gloves", destination: "you" },
      { ruling: "improvise", value: "pruning_shears.rust_coverage", value_2: "rake.rust_coverage", tier: "major", direction: "lower" },
      { ruling: "improvise", value: "pruning_shears.protection", value_2: "rake.protection", tier: "moderate", direction: "raise" },
      { ruling: "improvise", value: "pruning_shears.protection", value_2: "rake.protection", tier: "moderate", direction: "raise" },
    ];
    const log = memoryLog();
    // Judged goals (2026-10-17): the steps bring all four values to their targets, but only DONE's review settles them.
    const all = { "pruning_shears.rust_coverage": "achieved", "pruning_shears.protection": "achieved", "rake.rust_coverage": "achieved", "rake.protection": "achieved" };
    const result = await runProblem({
      world: world1226(),
      npc,
      referee: createReferee({ transports: [scriptedRefereeTransport(rulings)], confirmTransports: [scriptedConfirm(["yes", "yes", "yes", "yes", "yes"])], reviewTransports: [scriptedReview([all], "the pruning shears")] }),
      log,
    });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 4 });
    expect(steps(log.records)[3].goal.holds).toBe(false);
    expect(steps(log.records)[0].observation).toContain("What happened: The garden gloves is in your hands."); // names carry no number; the renderer never guesses one from prose
  });
});

describe("G2 keeps the old single-value form working", () => {
  it("still reads target + property when no value is named, if that value is declared", async () => {
    const log = memoryLog();
    await runProblem({ world: parseWorld(fixture("macgyver-1253")), npc: scriptedNpc(["STEP: I plug it.", "IMPOSSIBLE: stop."]), referee: createReferee({ transports: [scriptedRefereeTransport([{ ruling: "improvise", target: "vase", property: "leak", tier: "moderate", direction: "lower" }])] }), log });
    expect(value(steps(log.records)[0], "vase", "leak")).toBe(5);
  });
});

describe("an engine refusal still never crashes a turn", () => {
  it("records a cut the engine's bounds refuse, rolls it back, and renders what stands", async () => {
    const w = fixture("macgyver-1890");
    w.items.push(
      { id: "knife", name: "the knife", description: "A knife.", at: "you", properties: { length: { value: 10, min: 0, max: 10, unit: "cm" }, cutting_edge: { value: 1, min: 0, max: 1, unit: "flag" } } },
      { id: "pole", name: "the pole", description: "A pole.", at: "you", properties: { length: { value: 30, min: 30, max: 90, unit: "cm" } } }
    );
    const log = memoryLog();
    await runProblem({ world: parseWorld(w), npc: scriptedNpc(["STEP: I cut the pole in half with the knife.", "IMPOSSIBLE: stop."]), referee: createReferee({ transports: [scriptedRefereeTransport([{ ruling: "cut", target: "pole", instrument: "knife", pieces: "2" }])] }), log });
    const s = steps(log.records)[0];
    expect(s.outcome).toMatchObject({ kind: "engine-refused" });
    expect(s.resolution.error).toMatch(/ConstraintViolationError/);
    expect(s.stateAfter.items.find((i) => i.id === "pole")?.props.length).toBe(30);
    expect(s.observation).toContain("It fails: the pole's length is 30 cm.");
  });
});
