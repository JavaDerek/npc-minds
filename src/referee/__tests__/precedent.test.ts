import { createHash } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest } from "run-dmcp";
import { buildResolver } from "../../effects/mechanics.js";
import { applyRuling, runProblem, resolveSafely } from "../../loop/run.js";
import { memoryLog } from "../../loop/runLog.js";
import { runTogether } from "../../loop/together.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { fixture } from "../../world/__fixtures__/index.js";
import { COMPANION_ID, loadWorld, type LoadedWorld } from "../../world/load.js";
import { parseWorld } from "../../world/schema.js";
import { readState } from "../../world/state.js";
import { readPrecedents } from "../precedent.js";
import { PRECEDENTS_SOURCE_ID, createReferee, improvisableValues, type RefereeRuling, CONSEQUENCE_QUESTION, CONSEQUENCE_QUESTION_V13, CITE_CONSEQUENCE, CITE_V14 } from "../referee.js";
import { REFEREE_VERSION } from "../prompt.js";
import { scriptedConfirm, scriptedRefereeTransport, type ScriptedRuling } from "../scripted.js";

beforeAll(() => initializeSchema());

/**
 * B2, precedent (plan 2026-10-31). The referee is told what it already ruled in this world, read from the engine's own
 * timeline (exportTimeline, and the result each resolution recorded) -- no engine change and no second store. The
 * together-mode look on 1633 refused an act in round 3 and let it succeed in round 4 with nothing changed in between.
 */
const W1890 = () => parseWorld(fixture("macgyver-1890"));
const CHEW = "I chew the stale gum until it is soft and sticky.";
const R_CHEW: ScriptedRuling = { ruling: "improvise", target: "chewing_gum", property: "sticky", tier: "moderate", direction: "raise", cite: "chew" };
const R_PRESS: ScriptedRuling = { ruling: "attach", target: "chewing_gum", destination: "screwdriver", instrument: "pop_stick", cite: "press" };
const PRESS = "I press the gum onto the screwdriver.";

/** One step ruled and applied through the loop's own functions, as runProblem does. */
async function play(loaded: LoadedWorld, step: string, scripted: ScriptedRuling, actor?: string) {
  const referee = createReferee({ transports: [scriptedRefereeTransport([scripted])], confirmTransports: [scriptedConfirm(["yes"])] });
  const state = readState(loaded);
  const input = { problem: loaded.world.source.problemText, plan: "", step, state, ...(actor ? { actor } : {}) };
  const ruling: RefereeRuling = await referee.rule({ ...input, improvisableValues: improvisableValues(loaded.world) });
  return applyRuling(loaded, resolverOf(loaded), referee, ruling, input);
}
const resolvers = new Map<string, ReturnType<typeof buildResolver>>();
function resolverOf(loaded: LoadedWorld) {
  if (!resolvers.has(loaded.gameId)) resolvers.set(loaded.gameId, buildResolver(loaded));
  return resolvers.get(loaded.gameId) as ReturnType<typeof buildResolver>;
}

describe("B2: reading earlier rulings from the engine", () => {
  it("a world with no rulings has no precedents", () => {
    expect(readPrecedents(loadWorld(W1890()))).toEqual([]);
  });

  it("a listed effect: the whole step as written, the ruling, and the things it named", async () => {
    const loaded = loadWorld(W1890());
    await play(loaded, PRESS, R_PRESS);
    const [p, ...rest] = readPrecedents(loaded);
    expect(rest).toEqual([]);
    expect(p.step).toBe(PRESS);
    expect(p.ruling).toBe("attach, target chewing_gum, instrument pop_stick, destination screwdriver");
    expect(p.outcome).toBe("It happened.");
    expect(p.entities.sort()).toEqual(["chewing_gum", "pop_stick", "screwdriver"]);
  });

  it("an improvised ruling names its value in world ids and the amount it moved", async () => {
    const loaded = loadWorld(W1890());
    await play(loaded, CHEW, R_CHEW);
    const [p] = readPrecedents(loaded);
    expect(p.step).toBe(CHEW);
    expect(p.ruling).toBe("improvise, tier moderate");
    expect(p.outcome).toBe("It happened: chewing_gum.sticky moved by 1.");
    expect(p.entities).toEqual(["chewing_gum"]);
  });

  it("flavour names the things the step was about, and says the records stood", async () => {
    const loaded = loadWorld(W1890());
    await play(loaded, "I look at the screwdriver.", { ruling: "flavour", target: "screwdriver", cite: "look" });
    const [p] = readPrecedents(loaded);
    expect(p.ruling).toBe("flavour, target screwdriver");
    expect(p.outcome).toBe("It happened, and the records stayed as they stood.");
    expect(p.entities).toEqual(["screwdriver"]);
  });

  it("a ruled failure carries why and what it was about", async () => {
    const loaded = loadWorld(W1890());
    await play(loaded, "I bend the spoon with my teeth.", { ruling: "fails", why: "lacks_property", target: "spoon", property: "bendable", cite: "bend" });
    const [p] = readPrecedents(loaded);
    expect(p.ruling).toBe("fails, why lacks_property, target spoon, property bendable");
    expect(p.outcome).toBe("It was ruled not to work, and the records stayed as they stood.");
    expect(p.entities).toEqual(["spoon"]);
  });

  it("an act the world refused keeps what it was aimed at, and the refusal from the records", async () => {
    const loaded = loadWorld(W1890());
    await play(loaded, "I bend the spoon into a hook.", { ruling: "bend", target: "spoon", shape: "hook", cite: "bend" });
    const [p] = readPrecedents(loaded);
    expect(p.step).toBe("I bend the spoon into a hook.");
    expect(p.ruling).toBe("bend, target spoon");
    expect(p.outcome).toMatch(/^The world's records refused it: not-bendable /);
    expect(p.outcome).toContain("the records stayed as they stood.");
    expect(p.entities).toEqual(["spoon"]);
  });

  it("keeps the order rulings were made in, even when nothing written separates them", async () => {
    const loaded = loadWorld(W1890());
    const words = Array.from({ length: 12 }, (_, i) => `I look around, time ${i}.`);
    await play(loaded, PRESS, R_PRESS);
    for (const w of words) await play(loaded, w, { ruling: "flavour", cite: "look" });
    expect(readPrecedents(loaded).map((p) => p.step)).toEqual([PRESS, ...words]);
  });

  it("a closing review's settlement is the world's own, not a ruling on a step", async () => {
    const loaded = loadWorld(W1890());
    resolveSafely(loaded, resolverOf(loaded), "flavour", { citedAct: "x" }, undefined, "I wait.");
    resolveSafely(loaded, resolverOf(loaded), "settle_goal", { value: "nope.value", met: true });
    expect(readPrecedents(loaded).map((p) => p.step)).toEqual(["I wait."]);
  });

  it("says when a ruling was made on the world exactly as it stands: a ruling that wrote nothing, with nothing written since", async () => {
    const loaded = loadWorld(W1890());
    await play(loaded, "I look at the spoon.", { ruling: "flavour", target: "spoon", cite: "look" });
    expect(readPrecedents(loaded).map((p) => p.onWorldAsItStands)).toEqual([true]);
    await play(loaded, CHEW, R_CHEW);
    await play(loaded, "I look at the gum.", { ruling: "flavour", target: "chewing_gum", cite: "look" });
    expect(readPrecedents(loaded).map((p) => p.onWorldAsItStands)).toEqual([false, false, true]);
  });

  it("narrows to rulings on given things (the read B3's first call will use)", async () => {
    const loaded = loadWorld(W1890());
    await play(loaded, CHEW, R_CHEW);
    await play(loaded, "I look at the spoon.", { ruling: "flavour", target: "spoon", cite: "look" });
    expect(readPrecedents(loaded, { entities: ["spoon"] }).map((p) => p.step)).toEqual(["I look at the spoon."]);
    expect(readPrecedents(loaded, { entities: ["chewing_gum", "spoon"] })).toHaveLength(2);
    expect(readPrecedents(loaded, { entities: [] })).toEqual([]);
  });

  it("names the actor only where there are two people", async () => {
    const solo = loadWorld(W1890());
    await play(solo, CHEW, R_CHEW);
    expect(readPrecedents(solo)[0].actor).toBeNull();
    const shared = loadWorld(W1890(), { companion: true });
    await play(shared, CHEW, R_CHEW, COMPANION_ID);
    await play(shared, "I look at the spoon.", { ruling: "flavour", target: "spoon", cite: "look" });
    expect(readPrecedents(shared).map((p) => p.actor)).toEqual([COMPANION_ID, "you"]);
  });

  it("recording it changes no state and no resolution's logged parameters", async () => {
    const loaded = loadWorld(W1890());
    const a = await play(loaded, PRESS, R_PRESS);
    expect(a.resolution.parameters).not.toHaveProperty("step");
    expect(a.resolution.result).toMatchObject({ step: PRESS, order: 1 });
  });
});

describe("B2: the referee's input", () => {
  const sha = (s: string) => createHash("sha256").update(s).digest("hex");
  const inputOf = (loaded: LoadedWorld) => ({ problem: loaded.world.source.problemText, plan: "Stick the gum on the screwdriver and fish it out.", step: "I press the softened gum onto the tip of the screwdriver.", state: readState(loaded) });
  const R = { ruling: "attach", target: "chewing_gum", destination: "screwdriver", cite: "press the softened gum onto the tip of the screwdriver" };

  it("with no earlier rulings the prompt is byte-identical to step-v11's", async () => {
    const loaded = loadWorld(W1890());
    const r = await createReferee({ transports: [scriptedRefereeTransport([R])] }).rule({ ...inputOf(loaded), precedents: readPrecedents(loaded) });
    // step-v14 changed only the consequence question and step-v15 only the consequence questions' citation sentence: put both back
    // and the prompt is byte for byte what it was.
    expect(sha(r.prompt.replaceAll(CITE_CONSEQUENCE, CITE_V14).replace(CONSEQUENCE_QUESTION, CONSEQUENCE_QUESTION_V13))).toBe("eca6f2d16404275ae4621df83594ed8a1feb152ed902a3c00c15c434e9f47611");
  });

  it("earlier rulings are context, never citable, and are told oldest first with the standard they set", async () => {
    const loaded = loadWorld(W1890());
    await play(loaded, CHEW, R_CHEW);
    await play(loaded, "I look at the spoon.", { ruling: "flavour", target: "spoon", cite: "look" });
    const r = await createReferee({ transports: [scriptedRefereeTransport([R])] }).rule({ ...inputOf(loaded), precedents: readPrecedents(loaded) });
    expect(r.prompt).toContain("EARLIER RULINGS:\n");
    expect(r.prompt).not.toContain(`source "${PRECEDENTS_SOURCE_ID}"`);
    expect(r.prompt.indexOf(CHEW)).toBeLessThan(r.prompt.indexOf("I look at the spoon."));
    expect(r.prompt).toContain("the same act on the same things, standing as they stood, gets the same ruling");
    expect(r.prompt).toContain('2. "I look at the spoon." Ruled: flavour, target spoon. It happened, and the records stayed as they stood. It was ruled on the world exactly as it stands now.');
    expect(r.prompt.split("EARLIER RULINGS:")[1].split("\n\n")[0]).not.toContain('1. "I chew the stale gum until it is soft and sticky." Ruled: improvise, tier moderate. It happened: chewing_gum.sticky moved by 1. It was ruled');
  });

  it("an answer citing an earlier ruling, not the step, is off source", async () => {
    const loaded = loadWorld(W1890());
    await play(loaded, CHEW, R_CHEW);
    const transport = async () => [{ questionId: "ruling", answerKey: "fails", citation: { sourceId: PRECEDENTS_SOURCE_ID, quote: "chew" } }];
    const r = await createReferee({ transports: [transport] }).rule({ ...inputOf(loaded), precedents: readPrecedents(loaded) });
    expect(r.ruling).toBe("flavour");
  });

  it("a step's confirmation sees the same earlier rulings", async () => {
    const loaded = loadWorld(W1890());
    await play(loaded, CHEW, R_CHEW);
    const seen: ReadRequest[] = [];
    const referee = createReferee({ transports: [], confirmTransports: [async (req) => (seen.push(req), scriptedConfirm(["yes"])(req))] });
    await referee.confirm({ ...inputOf(loaded), precedents: readPrecedents(loaded), proposal: "x" });
    expect(seen[0].sources.find((s) => s.id === PRECEDENTS_SOURCE_ID)?.text).toContain(CHEW);
  });

  it("is a new referee version", () => {
    expect(REFEREE_VERSION).toContain("step-v13 precedent");
  });
});

describe("B2: the loops hand the referee what they read", () => {
  const STEP_A = "STEP: I look at the spoon.";
  const STEP_B = "STEP: I look at the screwdriver.";
  const looks: ScriptedRuling[] = [{ ruling: "flavour", target: "spoon", cite: "look" }, { ruling: "flavour", target: "screwdriver", cite: "look" }, { ruling: "flavour", target: "spoon", cite: "look" }];

  it("in the measured loop a step sees this attempt's earlier rulings, and a fresh attempt starts with none", async () => {
    const seen: ReadRequest[] = [];
    const referee = createReferee({ transports: [scriptedRefereeTransport(looks, seen)] });
    await runProblem({ world: W1890(), npc: scriptedNpc([STEP_A, STEP_B, "ABANDON: no.", STEP_A, "IMPOSSIBLE: no."]), referee, log: memoryLog() });
    const told = seen.map((r) => r.sources.find((s) => s.id === PRECEDENTS_SOURCE_ID)?.text);
    expect(told[0]).toBeUndefined();
    expect(told[1]).toContain("I look at the spoon.");
    expect(told[2]).toBeUndefined();
  });

  it("together, the NPC's step sees the companion's act, named as the companion's", async () => {
    const seen: ReadRequest[] = [];
    const referee = createReferee({ transports: [scriptedRefereeTransport(looks, seen)] });
    const human = async () => (human.turn++ === 0 ? { kind: "act" as const, text: "I look at the spoon." } : { kind: "end" as const });
    human.turn = 0;
    await runTogether({ world: W1890(), npc: scriptedNpc([STEP_B]), referee, human, log: memoryLog() });
    const told = seen.map((r) => r.sources.find((s) => s.id === PRECEDENTS_SOURCE_ID)?.text);
    expect(told[0]).toBeUndefined();
    expect(told[1]).toContain(`1. The companion ("${COMPANION_ID}"): "I look at the spoon."`);
  });
});
