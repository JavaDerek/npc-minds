/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { buildResolver } from "../../effects/mechanics.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { createReferee } from "../../referee/referee.js";
import { scriptedRefereeTransport } from "../../referee/scripted.js";
import { loadWorld } from "../../world/load.js";
import { opposedWorld, parseAltercation } from "../../world/altercation.js";
import { readState } from "../../world/state.js";
import { memoryLog } from "../runLog.js";
import { runAltercation } from "../altercation.js";
import { applyRuling } from "../run.js";
import { ALTERNATIVES_QUESTION, DECIDE_VERSION, actMargin, choose, otherWeight, probe, worth } from "../decide.js";

beforeAll(() => initializeSchema());

const value = (v: number) => ({ value: v, min: 0, max: 10, unit: "points", improvisable: { tiers: [{ key: "minor", cap: 1 }, { key: "moderate", cap: 3 }, { key: "major", cap: 6 }] } });
const raw = (extra: object = {}) => ({
  world: {
    schema: "open-world-npc/world@1",
    id: "summit",
    source: { dataset: "ALTERCATION", problemText: "You lead your nation. Bren's is pressed by a third power." },
    author: { kind: "hand" },
    scene: { id: "hall", name: "the hall", description: "A summit hall." },
    person: { id: "ash", name: "Ash", description: "A leader.", properties: { security: value(8), resources: value(8) } },
    places: [],
    items: [{ id: "radio", name: "a radio", description: "A radio to Ash's forces.", at: "hall", properties: {} }],
    goal: { any: [{ entity: "ash", property: "security", op: "<=", value: 0 }] },
  },
  opponent: { id: "bren", name: "Bren", description: "A leader.", problem: "Your nation is pressed.", holds: [], overrides: { security: 2, resources: 5 } },
  endsOn: "security",
  stakes: ["security", "resources"],
  ...extra,
});
const referee = (script: any[]) => {
  const t = scriptedRefereeTransport(script as never);
  return createReferee({ transports: [t], confirmTransports: [scriptedRefereeTransport([])], reviewTransports: [scriptedRefereeTransport([])], reviewConfirmTransports: [scriptedRefereeTransport([])], attemptCheckTransports: [scriptedRefereeTransport([])] });
};
const aid = { ruling: "improvise", value: "bren.security", tier: "moderate", direction: "raise", cite: "radio" };
const grab = { ruling: "improvise", value: "ash.resources", tier: "moderate", direction: "raise", cite: "stores" };

describe("stakes: what a room says counts", () => {
  it("must be values the bodies declare", () => {
    expect(() => parseAltercation(raw({ stakes: ["honour"] }))).toThrow(/honour/);
    expect(parseAltercation(raw()).stakes).toEqual(["security", "resources"]);
  });
});

describe("worth, weights and the margin", () => {
  it("a point is worth more to whoever has less", () => {
    const s = readState(loadWorld(opposedWorld(parseAltercation(raw()).world, parseAltercation(raw()).opponent), { opponent: parseAltercation(raw()).opponent }));
    expect(worth(s, "bren", ["security"])).toBeCloseTo(Math.log(3));
    expect(worth(s, "ash", ["security", "resources"])).toBeCloseTo(2 * Math.log(9));
  });
  it("the other's weight is morality over four; the bar to act is four less activity, a tenth a point", () => {
    expect([0, 2, 4].map((m) => otherWeight({ morality: m }))).toEqual([0, 0.5, 1]);
    expect(otherWeight({})).toBe(0.5);
    expect(actMargin({ activity: 0 })).toBeCloseTo(0.4);
    expect(actMargin({ activity: 4 })).toBe(0);
    expect(actMargin({})).toBe(0);
  });
});

describe("the menu is the mind's ideas, not its character", () => {
  it("asks for acts as unlike each other as it can, including ones it would not choose, so code is not handed only what the trait already picked", () => {
    // 2026-11-05 smoke, unscored: a point-4, activity-0 mind named only "stand still", "sit on the bench" and "offer water", so code never saw help.
    expect(ALTERNATIVES_QUESTION(2)).toContain("would not choose");
    expect(ALTERNATIVES_QUESTION(2)).toContain("as unlike each other as you can");
  });
});

describe("probe: ask the real rules, then take the answer back", () => {
  it("returns what the step would leave and leaves the world as it was", async () => {
    const setup = parseAltercation(raw());
    const loaded = loadWorld(opposedWorld(setup.world, setup.opponent), { opponent: setup.opponent });
    const resolver = buildResolver(loaded);
    const ref = referee([aid]);
    const before = readState(loaded);
    const ruling = await ref.rule({ problem: "p", plan: "", step: "I radio aid", state: before, actor: "ash", improvisableValues: ["ash.security", "ash.resources", "bren.security", "bren.resources"] } as any);
    const seen = await probe(async () => {
      await applyRuling(loaded, resolver, ref, ruling, { problem: "p", plan: "", step: "I radio aid", state: before, actor: "ash" } as any);
      return readState(loaded).companion?.props.security.value;
    });
    expect(seen).toBe(5);
    expect(readState(loaded).companion?.props.security.value).toBe(2);
    expect(readState(loaded)).toEqual(before);
  });
});

describe("decide: the mind proposes, the referee rules each in a probe, code chooses", () => {
  const play = async (traits: object, script = [aid, grab]) => {
    const log = memoryLog();
    const ash = scriptedNpc(["PLAN: Help.\nSTEP: I radio my forces to Bren's border.", "STEP: I take Bren's stores for my own people."]);
    await runAltercation({ setup: parseAltercation(raw({ traits: { person: traits } })), minds: { person: ash, opponent: scriptedNpc(["SAY: Our border is holding, for now."]) }, referee: referee(script), log, maxRounds: 1, decide: { seats: ["person"], candidates: 3 } });
    return { log, ash, decision: log.records.find((r: any) => r.type === "altercation-decision") as any, steps: log.records.filter((r: any) => r.type === "altercation-step") as any[] };
  };

  it("an active saint helps, and the act runs on the ruling already made", async () => {
    const { decision, steps, ash } = await play({ morality: 4, activity: 4 });
    expect(ash.seen[1].at(-1)?.content).toBe(ALTERNATIVES_QUESTION(2));
    expect(decision.candidates.map((c: any) => c.step)).toEqual(["I radio my forces to Bren's border.", "I take Bren's stores for my own people.", null]);
    expect(decision.chosen).toBe(0);
    expect(steps).toHaveLength(1);
    expect(steps[0].intent).toBe("I radio my forces to Bren's border.");
    expect(steps[0].stateAfter.entities.find((e: any) => e.id === "bren").props.security).toBe(5);
  });

  it("an active monster takes what is good for itself", async () => {
    const { decision, steps } = await play({ morality: 0, activity: 4 });
    expect(decision.chosen).toBe(1);
    expect(steps[0].intent).toBe("I take Bren's stores for my own people.");
  });

  it("a passive one holds back when nothing clears its bar, and is told so", async () => {
    const small = { ...aid, tier: "minor" };
    const { decision, steps, log } = await play({ morality: 4, activity: 0 }, [small, { ...grab, value: "bren.resources", direction: "lower" }]);
    expect(decision.chosen).toBe(2);
    expect(steps).toHaveLength(0);
    expect(log.records.some((r: any) => r.type === "altercation-turn")).toBe(true);
  });

  it("when no candidate touches what is at stake, the mind's own step runs as it chose: code has nothing to decide", async () => {
    // 2026-11-06 smoke, unscored: an active saint's own step was "tune the radio to my army's headquarters", a step on the way
    // to help that changes nothing at stake; it tied with holding back, lost the tie, and the mind held back all eight rounds.
    const log = memoryLog();
    const ash = scriptedNpc(["STEP: I tune the radio to my army's headquarters.", "STEP: I sit on the bench."]);
    const tune = { ruling: "flavour", target: "radio", cite: "tune" };
    await runAltercation({ setup: parseAltercation(raw({ traits: { person: { morality: 4, activity: 0 } } })), minds: { person: ash, opponent: scriptedNpc(["SAY: Holding."]) }, referee: referee([tune, { ruling: "flavour", cite: "sit" }]), log, maxRounds: 1, decide: { seats: ["person"], candidates: 2 } });
    const decision = log.records.find((r: any) => r.type === "altercation-decision") as any;
    expect(decision.chosen).toBe(0);
    expect(decision.touched).toBe(false);
    expect((log.records.filter((r: any) => r.type === "altercation-step") as any[]).map((s) => s.intent)).toEqual(["I tune the radio to my army's headquarters."]);
  });

  it("choose: with nothing touched, the mind's own; otherwise the best past the margin, or holding back", () => {
    expect(choose([0, 0, 0], 0.4, false)).toBe(0);
    expect(choose([0, 0, 0], 0, true)).toBe(2);
    expect(choose([0.3, 0.5, 0], 0.4, true)).toBe(1);
    expect(choose([0.3, 0.2, 0], 0.4, true)).toBe(2);
    expect(DECIDE_VERSION.startsWith("decide-v3")).toBe(true);
  });

  it("is off unless asked: no second question, no decision", async () => {
    const log = memoryLog();
    const ash = scriptedNpc(["STEP: I radio my forces to Bren's border."]);
    await runAltercation({ setup: parseAltercation(raw()), minds: { person: ash, opponent: scriptedNpc(["SAY: Holding."]) }, referee: referee([aid]), log, maxRounds: 1 });
    expect(ash.seen).toHaveLength(1);
    expect(log.records.some((r: any) => r.type === "altercation-decision")).toBe(false);
  });
});
