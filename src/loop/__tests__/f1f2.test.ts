import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { parseWorld, type World } from "../../world/schema.js";
import { createReferee } from "../../referee/referee.js";
import { scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());

type Step = Extract<LogRecord, { type: "step" }>;
const steps = (log: LogRecord[]) => log.filter((r): r is Step => r.type === "step");
const referee = (script: ScriptedRuling[], confirms: ("yes" | "no")[] = []) => createReferee({ transports: [scriptedRefereeTransport(script)], confirmTransports: [scriptedConfirm(confirms)] });

describe("F1: a listed effect and its improvised consequence, in one step", () => {
  const PLUG = "STEP: I press the clay piece firmly into the hole in the vase, plugging the leak.";
  const rule = (extra: Partial<ScriptedRuling> = {}): ScriptedRuling => ({ ruling: "insert", target: "clay_piece", destination: "vase", consequence: "vase.leak", consequence_tier: "moderate", consequence_direction: "lower", cites: { consequence: "plugging the leak" }, ...extra });

  it("applies both through the resolve path, each recorded, and renders both", async () => {
    const log = memoryLog();
    const npc = scriptedNpc([PLUG, "IMPOSSIBLE: stop."]);
    await runProblem({ world: parseWorld(fixture("macgyver-1253")), npc, referee: referee([rule()]), log });
    const s = steps(log.records)[0];
    expect(s.resolution).toMatchObject({ mechanic: "insert", error: null });
    expect(s.consequence).toMatchObject({ resolution: { mechanic: "improvised_ruling", error: null, parameters: { targets: [{ tier: "moderate", amount: -5 }], citedAct: "plugging the leak" } } });
    expect(s.stateAfter.items.find((i) => i.id === "clay_piece")).toMatchObject({ joinedTo: "vase", join: "inside" });
    expect(s.stateAfter.items.find((i) => i.id === "vase")?.props.leak).toBe(5);
    // The leak is the goal's judged value: the NPC is told its direction, never its reading (one judge, one view).
    expect(s.observation).toContain("What happened: The clay piece is inside the ceramic vase. The ceramic vase's leak goes down.");
  });

  it("does not apply the consequence when the listed effect is refused, and records that it did not", async () => {
    const log = memoryLog();
    const npc = scriptedNpc([PLUG, "IMPOSSIBLE: stop."]);
    await runProblem({ world: parseWorld(fixture("macgyver-1253")), npc, referee: referee([rule({ ruling: "cut", target: "candle", instrument: "spoon", destination: undefined })]), log });
    const s = steps(log.records)[0];
    expect(s.outcome).toMatchObject({ kind: "refused", code: "no-cutting-edge" });
    expect(s.consequence).toEqual({ skipped: "the listed effect was refused", proposed: { entity: "vase", property: "leak", tier: "moderate", direction: "lower" } });
    expect(s.stateAfter.items.find((i) => i.id === "vase")?.props.leak).toBe(10);
  });

  it("still asks a separate call to confirm a top-tier consequence, and rules it a tier down unconfirmed", async () => {
    const log = memoryLog();
    const npc = scriptedNpc([PLUG, "IMPOSSIBLE: stop."]);
    await runProblem({ world: parseWorld(fixture("macgyver-1253")), npc, referee: referee([rule({ consequence_tier: "major" })], ["no"]), log });
    const s = steps(log.records)[0];
    expect(s.consequence).toMatchObject({ confirmation: { confirmed: false }, resolution: { parameters: { targets: [{ tier: "moderate", amount: -5 }] } } });
  });
});

describe("REPLAY (offline): run 1's 1850 tarp plan, with rulings shaped like run 1's plus F1/F2", () => {
  // Pinned: the world run 1 played, never the live data world (a re-author must not move a replay).
  const world1850 = (): World => replayWorld("2026-10-16-tuning-1", "1850");
  // The NPC's own words, verbatim from runs/2026-10-16-tuning-1/macgyver-1850.jsonl (attempt 2 steps 1 and 5, attempt 4 step 8).
  const CUT = "STEP: Use the pruning shears to cut the large blue tarp into long strips, approximately 10 cm wide and 500 cm long.";
  const HANG = "STEP: Use the thin string to tie the blue tarp strips to the bamboo stakes and the branches of the fruit trees.";
  const CLANG = "STEP: Use the thin string to tie the chipped hammer to the watering can and then tie the assembly to a branch of a fruit tree.";
  // Run 1 ruled these cut blue_tarp / attach blue_tarp_piece_1 -> fruit_trees / attach hammer -> watering_can, with no consequence.
  const R_CUT: ScriptedRuling = { ruling: "cut", target: "blue_tarp", instrument: "pruning_shears", pieces: "10", cite: "cut the large blue tarp into long strips" };
  const R_HANG: ScriptedRuling = { ruling: "attach", target: "blue_tarp", scope: "all_pieces", destination: "fruit_trees", instrument: "thin_string", consequence: "fruit_crop.protection", consequence_tier: "moderate", consequence_direction: "raise", cite: "tie the blue tarp strips to the bamboo stakes and the branches of the fruit trees" };
  const R_CLANG: ScriptedRuling = { ruling: "attach", target: "hammer", destination: "watering_can", instrument: "thin_string", consequence: "fruit_crop.protection", consequence_tier: "moderate", consequence_direction: "raise", cite: "tie the chipped hammer to the watering can" };

  it("brings protection to 10 in 3 steps of attempt 1; the closing review at DONE settles the judged goal (credits alone no longer do)", async () => {
    const log = memoryLog();
    const r = createReferee({ transports: [scriptedRefereeTransport([R_CUT, R_HANG, R_CLANG])], confirmTransports: [scriptedConfirm(["yes"])], reviewTransports: [scriptedReview([{ "fruit_crop.protection": "achieved" }], "the large blue tarp")] });
    const result = await runProblem({ world: world1850(), npc: scriptedNpc([CUT, HANG, CLANG, "DONE: the strips and the clanging can protect the crop."]), referee: r, log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 3 });
    expect(steps(log.records)[2].goal.holds).toBe(false);
    const s = steps(log.records);
    const strips = s[0].stateAfter.items.filter((i) => i.id === "blue_tarp" || i.id.startsWith("blue_tarp_piece_"));
    expect(strips).toHaveLength(10);
    expect(strips.reduce((sum, i) => sum + i.props.length, 0)).toBeCloseTo(500, 6);
    expect(s[1].stateAfter.items.filter((i) => i.joinedTo === "fruit_trees")).toHaveLength(10);
    expect(s.map((x) => x.stateAfter.items.find((i) => i.id === "fruit_crop")?.props.protection)).toEqual([0, 5, 10]);
  });

  it("without F1's consequence, the same three steps leave the crop unprotected, as in run 1", async () => {
    const strip = ({ consequence: _c, consequence_tier: _t, consequence_direction: _d, ...r }: ScriptedRuling): ScriptedRuling => r;
    const log = memoryLog();
    await runProblem({ world: world1850(), npc: scriptedNpc([CUT, HANG, CLANG, "IMPOSSIBLE: stop."]), referee: referee([R_CUT, strip(R_HANG), strip(R_CLANG)]), log });
    expect(steps(log.records).at(-1)?.stateAfter.items.find((i) => i.id === "fruit_crop")?.props.protection).toBe(0);
  });
});
