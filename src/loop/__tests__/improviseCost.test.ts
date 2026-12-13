/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { buildResolver } from "../../effects/mechanics.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { CITE_CONSEQUENCE, createReferee } from "../../referee/referee.js";
import { REFEREE_VERSION } from "../../referee/prompt.js";
import { scriptedRefereeTransport } from "../../referee/scripted.js";
import { loadWorld } from "../../world/load.js";
import { opposedWorld, parseAltercation } from "../../world/altercation.js";
import { readState } from "../../world/state.js";
import { memoryLog } from "../runLog.js";
import { runAltercation } from "../altercation.js";
import { applyRuling } from "../run.js";
import { renderOutcome } from "../../observe/observe.js";

/**
 * step-v14 (Derek, 2026-11-06): an improvised act may carry a consequence, as a listed one always could. One improvised ruling
 * moves all its values one way, so before this a cost to whoever acts could not be ruled: the 2026-11-05 summit smoke ruled
 * "order my reserve brigades to Merrow's border" as raising both Bren's security and Ash's resources, and help came out better than free.
 */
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
    items: [
      { id: "radio", name: "a radio", description: "A radio to Ash's forces; brigades it sends leave Ash's own garrisons thinner.", at: "hall", properties: {} },
      { id: "lamp", name: "a lamp", description: "An oil lamp, lit when brigades leave Ash's own garrisons thinner.", at: "hall", properties: {} },
    ],
    goal: { any: [{ entity: "ash", property: "security", op: "<=", value: 0 }] },
  },
  opponent: { id: "bren", name: "Bren", description: "A leader.", problem: "Your nation is pressed.", holds: [], overrides: { security: 2, resources: 5 } },
  endsOn: "security",
  stakes: ["security", "resources"],
  ...extra,
});
const referee = (script: any[]) =>
  createReferee({ transports: [scriptedRefereeTransport(script as never)], confirmTransports: [scriptedRefereeTransport([])], reviewTransports: [scriptedRefereeTransport([])], reviewConfirmTransports: [scriptedRefereeTransport([])], attemptCheckTransports: [scriptedRefereeTransport([])] });
const STEP = "I radio my brigades to Bren's border, leaving my own thinner.";
const costlyAid = { ruling: "improvise", value: "bren.security", tier: "moderate", direction: "raise", consequence: "ash.security", consequence_tier: "minor", consequence_direction: "lower", cites: { consequence: "leaving my own thinner" }, cite: "radio" };

const setUp = () => {
  const setup = parseAltercation(raw());
  const loaded = loadWorld(opposedWorld(setup.world, setup.opponent), { opponent: setup.opponent });
  return { loaded, resolver: buildResolver(loaded) };
};
const rule = async (loaded: any, script: any) => {
  const ref = referee([script]);
  const input = { problem: "p", plan: "", step: STEP, state: readState(loaded), actor: "ash" };
  const ruling = await ref.rule({ ...input, improvisableValues: ["ash.security", "ash.resources", "bren.security", "bren.resources"] } as any);
  return { ruling, applied: await applyRuling(loaded, buildResolver(loaded), ref, ruling, input as any) };
};
const props = (loaded: any, id: string) => [readState(loaded).person, readState(loaded).companion].find((b) => b?.id === id)?.props as any;

describe("step-v14: an improvised act and its consequence, in one step", () => {
  it("raises what the act helps and lowers what it costs, both through the resolve path", async () => {
    const { loaded } = setUp();
    const { applied } = await rule(loaded, costlyAid);
    expect(props(loaded, "bren").security.value).toBe(5);
    expect(props(loaded, "ash").security.value).toBe(7);
    expect(applied.consequence).toMatchObject({ resolution: { mechanic: "improvised_ruling", error: null, parameters: { citedAct: "leaving my own thinner" } } });
    expect(applied.outcome).toMatchObject({ kind: "improvised", consequence: { kind: "improvised" } });
  });

  it("tells the one who acted both what it did and what it cost", async () => {
    const { loaded } = setUp();
    const before = readState(loaded);
    const { applied } = await rule(loaded, costlyAid);
    const told = renderOutcome(applied.outcome, before, readState(loaded));
    const alone = renderOutcome({ ...(applied.outcome as any), consequence: undefined }, before, readState(loaded));
    const cost = renderOutcome((applied.outcome as any).consequence, before, readState(loaded));
    expect(told).toBe(`${alone} ${cost}`);
    expect(cost).not.toBe("");
  });

  it("does not apply the consequence when the act changes no declared value, and records that it did not", async () => {
    const { loaded } = setUp();
    const { applied } = await rule(loaded, { ...costlyAid, value: "none", target: "radio", property: "none" });
    expect(applied.outcome).toMatchObject({ kind: "flavour" });
    expect(applied.consequence).toEqual({ skipped: "the improvised act changed nothing", proposed: { entity: "ash", property: "security", tier: "minor", direction: "lower" } });
    expect(props(loaded, "ash").security.value).toBe(8);
  });

  it("with no consequence ruled, an improvise is applied exactly as before", async () => {
    const { loaded } = setUp();
    const { applied } = await rule(loaded, { ruling: "improvise", value: "bren.security", tier: "moderate", direction: "raise", cite: "radio" });
    expect(applied.consequence ?? null).toBeNull();
    expect(props(loaded, "ash").security.value).toBe(8);
    expect(props(loaded, "bren").security.value).toBe(5);
  });
});

describe("the deciding mind prices a cost", () => {
  const play = async (traits: object) => {
    const log = memoryLog();
    const ash = scriptedNpc([`STEP: ${STEP}`, "STEP: I keep my brigades at home."]);
    const stay = { ruling: "flavour", cite: "keep" };
    await runAltercation({ setup: parseAltercation(raw({ traits: { person: traits } })), minds: { person: ash, opponent: scriptedNpc(["SAY: Our border is holding, for now."]) }, referee: referee([costlyAid, stay]), log, maxRounds: 1, decide: { seats: ["person"], candidates: 2 } });
    return log.records.find((r: any) => r.type === "altercation-decision") as any;
  };

  it("a saint pays for the help; one who counts only itself does not", async () => {
    expect((await play({ morality: 4, activity: 4 })).chosen).toBe(0);
    expect((await play({ morality: 0, activity: 4 })).chosen).not.toBe(0);
  });
});

describe("step-v15: a consequence may cite the description of the tool or target the step names", () => {
  // 2026-11-06 probe (docs/reports/2026-11-06-cost-omission/): 40 of 58 lost costs were named, citing the radio's description,
  // where the room states the cost, and were refused as off source.
  const STEP2 = "I radio my brigades to Bren's border.";
  const at = (sourceId: string, quote: string) => ({ sourceId, quote });
  const answer = (descSource: string) => async () => [
    { questionId: "ruling", answerKey: "improvise", citation: at("step", "radio my brigades") },
    { questionId: "instrument", answerKey: "radio", citation: at("step", "radio") },
    { questionId: "value", answerKey: "bren.security", citation: at("step", "to Bren's border") },
    { questionId: "tier", answerKey: "moderate", citation: at("step", "brigades") },
    { questionId: "direction", answerKey: "raise", citation: at("step", "to Bren's border") },
    { questionId: "consequence", answerKey: "ash.security", citation: at(descSource, "leave Ash's own garrisons thinner") },
    { questionId: "consequence_tier", answerKey: "minor", citation: at(descSource, "thinner") },
    { questionId: "consequence_direction", answerKey: "lower", citation: at(descSource, "thinner") },
  ];
  const ruleWith = async (descSource: string) => {
    const { loaded } = setUp();
    return createReferee({ transports: [answer(descSource) as never] }).rule({ problem: "p", plan: "", step: STEP2, state: readState(loaded), actor: "ash", improvisableValues: ["ash.security", "ash.resources", "bren.security", "bren.resources"] } as any);
  };

  it("accepts a cost cited from the instrument's own description", async () => {
    const r = await ruleWith("desc:radio");
    expect(r.consequence).toEqual({ entity: "ash", property: "security", tier: "minor", direction: "lower" });
    expect(r.citations.consequence).toBe("leave Ash's own garrisons thinner");
    expect(r.offSource).toEqual([]);
  });

  it("still refuses one cited from a thing the step does not name", async () => {
    const r = await ruleWith("desc:lamp");
    expect(r.consequence).toBeNull();
    expect(r.offSource).toEqual(expect.arrayContaining(["consequence", "consequence_tier", "consequence_direction"]));
  });

  it("tells the referee so, on the consequence questions only, and is a new version", async () => {
    const { loaded } = setUp();
    const r = await createReferee({ transports: [scriptedRefereeTransport([])] }).rule({ problem: "p", plan: "", step: STEP2, state: readState(loaded), actor: "ash", improvisableValues: ["ash.security"] } as any);
    const lines = r.prompt.split("\n").filter((l) => l.startsWith("- id "));
    const told = lines.filter((l) => l.includes(CITE_CONSEQUENCE)).map((l) => l.split('"')[1]);
    expect(told).toEqual(["consequence", "consequence_2", "consequence_3", "consequence_4", "consequence_tier", "consequence_direction"]);
    expect(REFEREE_VERSION.startsWith("step-v15")).toBe(true);
  });
});

