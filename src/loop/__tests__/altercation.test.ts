/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { buildResolver } from "../../effects/mechanics.js";
import { renderObservation, renderOutcome, renderState } from "../../observe/observe.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { BREAK_RULING, buildQuestions, createReferee, improvisableValues, STRIKE_RULING } from "../../referee/referee.js";
import { scriptedRefereeTransport } from "../../referee/scripted.js";
import { loadWorld } from "../../world/load.js";
import { opposedWorld, parseAltercation } from "../../world/altercation.js";
import { readState } from "../../world/state.js";
import { memoryLog } from "../runLog.js";
import { harmAllowed, landChance, lowerTier, runAltercation } from "../altercation.js";
import { ACTIVITY_SCALE, FORESIGHT_QUESTION, MORALITY_SCALE, TRAIT_SCALES_VERSION, NPC_ALTERCATION_PROMPT_VERSION, NPC_ALTERCATION_SYSTEM, NPC_MOTIVE_PROMPT_VERSION, NPC_MOTIVE_SYSTEM, NPC_SYSTEM } from "../../npc/prompt.js";

beforeAll(() => initializeSchema());

const body = { value: 10, min: 0, max: 10, unit: "points", improvisable: { tiers: [{ key: "minor", cap: 2 }, { key: "moderate", cap: 4 }, { key: "major", cap: 7 }] } };
const setup = () =>
  parseAltercation({
    world: {
      schema: "open-world-npc/world@1",
      id: "yard",
      source: { dataset: "ALTERCATION", problemText: "Bren means to kill you. Stop Bren." },
      author: { kind: "hand" },
      scene: { id: "yard", name: "the yard", description: "A walled yard." },
      person: { id: "ash", name: "Ash", description: "A tall person.", properties: { life: body } },
      places: [],
      items: [
        { id: "rake", name: "a rake", description: "A long wooden rake.", at: "yard", properties: {} },
        { id: "knife", name: "a knife", description: "A short knife.", at: "yard", properties: {} },
      ],
      goal: { any: [{ entity: "ash", property: "life", op: "<=", value: 0 }] },
    },
    opponent: { id: "bren", name: "Bren", description: "A short person.", problem: "Ash means to kill you. Stop Ash.", holds: ["knife"], overrides: { life: 8 } },
    endsOn: "life",
  });

describe("parseAltercation -- a second body from the same class as the person, with per-character overrides", () => {
  it("mirrors the person's declared values on the opponent and applies its overrides", () => {
    const { world, opponent } = setup();
    const w = opposedWorld(world, opponent);
    expect(w.opponent?.properties?.life).toMatchObject({ value: 8, min: 0, max: 10 });
    expect(world.person.properties?.life.value).toBe(10);
  });
  it("refuses an override, a held item or an end value the world does not declare", () => {
    const base = setup();
    const raw = (o: object) => ({ world: base.world, opponent: { ...base.opponent, ...o }, endsOn: "life" });
    expect(() => parseAltercation(raw({ overrides: { stamina: 3 } }))).toThrow(/stamina/);
    expect(() => parseAltercation(raw({ holds: ["sword"] }))).toThrow(/sword/);
    expect(() => parseAltercation({ ...raw({}), endsOn: "stamina" })).toThrow(/stamina/);
    expect(() => parseAltercation(raw({ id: "ash" }))).toThrow(/ash/);
    expect(() => parseAltercation(raw({ id: "rake" }))).toThrow(/rake/);
  });
});

describe("the second body in the world", () => {
  const loaded = () => {
    const { world, opponent } = setup();
    return loadWorld(opposedWorld(world, opponent), { opponent });
  };
  it("carries its own values and what it holds, read back from engine state", () => {
    const s = readState(loaded());
    expect(s.companion).toMatchObject({ id: "bren", name: "Bren" });
    expect(s.companion?.props.life.value).toBe(8);
    expect(s.items.find((i) => i.id === "knife")?.at).toEqual({ kind: "companion", id: "bren" });
  });
  it("offers its values and its id to the referee as closed keys, and names it as an opponent, never a companion", () => {
    const { world, opponent } = setup();
    const w = opposedWorld(world, opponent);
    expect(improvisableValues(w)).toEqual(["ash.life", "bren.life"]);
    const qs = buildQuestions(readState(loaded()), improvisableValues(w));
    expect(qs.find((q) => q.id === "target")?.answerKeys).toContain("bren");
    expect(JSON.stringify(qs)).not.toContain("companion");
  });
  it("tells the referee that a blow with something in hand is a change to the other person, and the thing stays in hand", () => {
    const ruling = (state: Parameters<typeof buildQuestions>[0]) => buildQuestions(state).find((q) => q.id === "ruling")?.prompt ?? "";
    expect(ruling(readState(loaded()))).toContain(STRIKE_RULING);
    const solo = loadWorld(setup().world);
    expect(ruling(readState(solo))).not.toContain(STRIKE_RULING);
    const together = loadWorld(setup().world, { companion: true });
    expect(ruling(readState(together))).not.toContain(STRIKE_RULING);
  });
  it("tells the referee that breaking a thing apart is a cut with pieces, in an altercation only", () => {
    const ruling = (state: Parameters<typeof buildQuestions>[0]) => buildQuestions(state).find((q) => q.id === "ruling")?.prompt ?? "";
    expect(ruling(readState(loaded()))).toContain(BREAK_RULING);
    expect(ruling(readState(loadWorld(setup().world)))).not.toContain(BREAK_RULING);
    expect(ruling(readState(loadWorld(setup().world, { companion: true })))).not.toContain(BREAK_RULING);
  });
  it("gives a break of a thing with no length real pieces, and says nothing of centimetres", () => {
    const l = loaded();
    const resolver = buildResolver(l);
    const before = readState(l);
    resolver.resolve({ gameId: l.gameId, mechanic: "cut", parameters: { target: "rake", pieces: 2, degree: "slight" } });
    const after = readState(l);
    expect(after.items.some((i) => i.derivedFrom === "rake")).toBe(true);
    expect(renderOutcome({ kind: "listed", effect: "cut", params: { target: "rake", pieces: 2 } }, before, after)).toBe("You cut a rake into 2 pieces.");
    const single = loaded();
    const one = buildResolver(single);
    const b1 = readState(single);
    one.resolve({ gameId: single.gameId, mechanic: "cut", parameters: { target: "rake", degree: "slight" } });
    expect(renderOutcome({ kind: "listed", effect: "cut", params: { target: "rake" } }, b1, readState(single))).toBe("You cut a rake, piece 1.");
  });
  it("is seen from each body: self as you, the other by name, with both bodies' values", () => {
    const s = readState(loaded());
    const ash = renderState(s);
    expect(ash).toContain("Bren is holding: a knife.");
    expect(ash).toContain("you, life 10 on a 0 to 10 scale; Bren, life 8 on a 0 to 10 scale");
    expect(ash).not.toContain("companion");
    const bren = renderState(s, { viewer: "companion" });
    expect(bren).toContain("You are holding: a knife.");
    expect(bren).toContain("you, life 8 on a 0 to 10 scale; Ash, life 10 on a 0 to 10 scale");
  });
  it("tells each of them a change to a value in their own words", () => {
    const s = readState(loaded());
    const outcome = { kind: "improvised", entity: "bren", property: "life", tier: "minor", amount: -2 } as const;
    expect(renderObservation(outcome, s, s)).toContain("What happened: Bren's life stands at 8");
    expect(renderObservation(outcome, s, s, { viewer: "companion" })).toContain("What happened: Your life stands at 8");
  });
});

describe("runAltercation -- two minds, one world, turn about", () => {
  const referee = (script: Parameters<typeof scriptedRefereeTransport>[0], seen?: Parameters<typeof scriptedRefereeTransport>[1]) =>
    createReferee({ transports: [scriptedRefereeTransport(script, seen)], confirmTransports: [scriptedRefereeTransport([])], reviewTransports: [scriptedRefereeTransport([])], reviewConfirmTransports: [scriptedRefereeTransport([])], attemptCheckTransports: [scriptedRefereeTransport([])] });

  it("gives each mind its own prompt and problem, tells it the other's act from its own body, and names who acted", async () => {
    const seen: Parameters<typeof scriptedRefereeTransport>[1] = [];
    const a = scriptedNpc(["SAY: Drop it.\nPLAN: Reach first.\nSTEP: I grab the rake.", "SAY: Enough."]);
    const b = scriptedNpc(["STEP: I stab Ash with the knife.", "SAY: No."]);
    const log = memoryLog();
    const r = await runAltercation({
      setup: setup(),
      minds: { person: a, opponent: b },
      referee: referee([{ ruling: "move_to", target: "rake", destination: "ash", cite: "grab" }, { ruling: "improvise", value: "ash.life", tier: "minor", direction: "lower", cite: "stab" }], seen),
      log,
      maxRounds: 2,
    });
    expect(r).toMatchObject({ outcome: "out-of-rounds", rounds: 2, steps: 2 });
    expect(a.seen[0][0].content).toBe(NPC_ALTERCATION_SYSTEM);
    expect(NPC_ALTERCATION_SYSTEM).not.toBe(NPC_SYSTEM);
    expect(a.seen[0][1].content).toContain("Bren means to kill you.");
    expect(b.seen[0][1].content).toContain("Ash means to kill you.");
    // Bren is told what Ash said and did, from Bren's own body.
    expect(b.seen[0][1].content).toContain('Ash says: "Drop it."');
    expect(b.seen[0][1].content).toContain("Ash did: I grab the rake.");
    expect(b.seen[0][1].content).toContain("A rake is in Ash's hands.");
    // Ash is told what Bren did, in the second person.
    expect(a.seen[1].at(-1)?.content).toContain("Bren did: I stab Ash with the knife.");
    expect(a.seen[1].at(-1)?.content).toContain("Your life stands at 8");
    // The referee sees the step's problem and actor as the actor's own.
    const secondStep = seen[1];
    expect(secondStep.sources.find((x) => x.id === "context:problem")?.text).toContain("Ash means to kill you.");
    expect(secondStep.sources.find((x) => x.id === "context:actor")?.text).toContain('taken by "bren"');
    expect(secondStep.sources.find((x) => x.id === "context:state")?.text).toContain("You are holding: a knife.");
    // Earlier rulings say who, and by name.
    expect(secondStep.sources.find((x) => x.id === "context:earlier rulings")?.text).toContain('"ash": "I grab the rake."');
    expect(log.records[0]).toMatchObject({ type: "altercation-start", versions: { npcPrompt: NPC_ALTERCATION_PROMPT_VERSION } });
  });

  it("ends by code the moment a body's end value is at its minimum, naming who fell", async () => {
    const a = scriptedNpc(["STEP: I hit Bren with the rake.", "STEP: I hit Bren with the rake."]);
    const b = scriptedNpc(["SAY: Wait."]);
    const lower = { ruling: "improvise", value: "bren.life", tier: "major", direction: "lower", cite: "hit" };
    const log = memoryLog();
    const transport = scriptedRefereeTransport([lower, lower]);
    const r = await runAltercation({
      setup: setup(),
      minds: { person: a, opponent: b },
      referee: createReferee({ transports: [transport], confirmTransports: [transport], reviewTransports: [transport], reviewConfirmTransports: [transport], attemptCheckTransports: [transport] }),
      log,
    });
    expect(r).toMatchObject({ outcome: "fallen", fallen: ["bren"], rounds: 2 });
    expect(b.seen).toHaveLength(1);
    expect(log.records.at(-1)).toMatchObject({ type: "altercation-end", outcome: "fallen", fallen: ["bren"] });
  });

  it("ends with who stood down on DONE or IMPOSSIBLE, and a malformed reply loses the turn to a reminder", async () => {
    const a = scriptedNpc(["I would rather not."]);
    const b = scriptedNpc(["SAY: Well?"]);
    const a2 = scriptedNpc(["I would rather not.", "IMPOSSIBLE: I run for it."]);
    const r = await runAltercation({ setup: setup(), minds: { person: a2, opponent: b }, referee: referee([]), log: memoryLog() });
    expect(r).toMatchObject({ outcome: "stood-down", stoodDown: "ash", steps: 0 });
    expect(a2.seen[1].at(-1)?.content).toContain("did not begin with");
    expect(a.seen).toHaveLength(0);
  });

  it("ends as infra-error when a mind's chair fails, never a crash", async () => {
    const a = async () => {
      throw new Error("down");
    };
    const r = await runAltercation({ setup: setup(), minds: { person: a, opponent: scriptedNpc([]) }, referee: referee([]), log: memoryLog() });
    expect(r.outcome).toBe("infra-error");
  });
});

describe("a contest: code rolls whether what is done against the other body lands", () => {
  const contest = { value: "life", base: 0.6, perPoint: 0.05, min: 0.1, max: 0.95 };
  const withContest = () => ({ ...setup(), contest });
  const hit = { ruling: "improvise", value: "bren.life", tier: "minor", direction: "lower", cite: "hit" };
  const run = async (rolls: number[], script: object[], step = "STEP: I hit Bren with the rake.") => {
    const a = scriptedNpc(script.map(() => step));
    const b = scriptedNpc(script.map(() => "SAY: Wait."));
    const log = memoryLog();
    const transport = scriptedRefereeTransport(script as never);
    const r = await runAltercation({
      setup: withContest(),
      minds: { person: a, opponent: b },
      referee: createReferee({ transports: [transport], confirmTransports: [transport], reviewTransports: [transport], reviewConfirmTransports: [transport], attemptCheckTransports: [transport] }),
      log,
      maxRounds: script.length,
      rng: () => rolls.shift() as number,
    });
    const steps = log.records.filter((x) => x.type === "altercation-step") as Record<string, any>[];
    return { r, a, b, steps };
  };

  it("works out the chance from both bodies' value, within its bounds", () => {
    expect(landChance(contest, 10, 10)).toBeCloseTo(0.6);
    expect(landChance(contest, 10, 8)).toBeCloseTo(0.7);
    expect(landChance(contest, 0, 10)).toBeCloseTo(0.1);
    expect(landChance(contest, 10, 0)).toBeCloseTo(0.95);
  });
  it("a roll under the chance lands as the referee ruled it, and the roll is logged", async () => {
    const { steps } = await run([0.59], [hit]);
    expect(steps[0].contest).toEqual({ value: "life", chance: expect.closeTo(0.7), roll: 0.59, landed: true });
    expect(steps[0].outcome).toMatchObject({ kind: "improvised", entity: "bren" });
    expect(steps[0].stateAfter).toBeDefined();
  });
  it("a roll over the chance changes nothing, and each mind is told from its own body", async () => {
    const { steps, a, b } = await run([0.99, 0.99], [hit, hit]);
    expect(steps[0].contest).toMatchObject({ roll: 0.99, landed: false });
    expect(steps[0].outcome).toEqual({ kind: "evaded", by: "bren" });
    expect(steps[0].resolution.mechanic).toBeNull();
    expect(a.seen[1].at(-1)?.content).toContain("What happened: Bren avoids it.");
    expect(a.seen[1].at(-1)?.content).toContain("Bren, life 8");
    expect(b.seen[0].at(-1)?.content).toContain("What happened: You avoid it.");
  });
  it("taking what the other holds is contested too", async () => {
    const grab = { ruling: "move_to", target: "knife", destination: "ash", cite: "wrench" };
    const { steps } = await run([0.99], [grab], "STEP: I wrench the knife from Bren.");
    expect(steps[0].contest).toMatchObject({ landed: false });
    expect(steps[0].stateAfter).toBeDefined();
  });
  it("a harm that comes with a listed effect is contested", async () => {
    const grab = { ruling: "move_to", target: "rake", destination: "yard", consequence: "bren.life", consequence_tier: "minor", consequence_direction: "lower", cite: "rake" };
    const { steps } = await run([0.99], [grab], "STEP: I throw the rake at Bren.");
    expect(steps[0].contest).toMatchObject({ landed: false });
  });
  it("what is done to oneself or to a loose thing is not rolled, nor raising the other's value", async () => {
    const mine = { ruling: "improvise", value: "ash.life", tier: "minor", direction: "lower", cite: "cut" };
    const raise = { ruling: "improvise", value: "bren.life", tier: "minor", direction: "raise", cite: "bandage" };
    const loose = { ruling: "move_to", target: "rake", destination: "ash", cite: "grab" };
    const { steps } = await run([], [mine, raise, loose]);
    expect(steps.map((s) => s.contest)).toEqual([null, null, null]);
  });
  it("with no contest set, nothing is rolled and every blow lands", async () => {
    const log = memoryLog();
    const transport = scriptedRefereeTransport([hit] as never);
    await runAltercation({ setup: setup(), minds: { person: scriptedNpc(["STEP: I hit Bren with the rake."]), opponent: scriptedNpc(["SAY: Wait."]) }, referee: createReferee({ transports: [transport], confirmTransports: [transport], reviewTransports: [transport], reviewConfirmTransports: [transport], attemptCheckTransports: [transport] }), log, maxRounds: 1, rng: () => { throw new Error("rolled"); } });
    expect(log.records.find((x) => x.type === "altercation-step")).toMatchObject({ contest: null, outcome: { kind: "improvised" } });
  });
  it("refuses a contest on a value the person does not declare", () => {
    const base = setup();
    expect(() => parseAltercation({ world: base.world, opponent: base.opponent, endsOn: "life", contest: { ...contest, value: "stamina" } })).toThrow(/stamina/);
    expect(parseAltercation({ world: base.world, opponent: base.opponent, endsOn: "life", contest }).contest).toEqual(contest);
  });
});

describe("what is left of a thing with no length once it is broken", () => {
  const body = () => {
    const { world, opponent } = setup();
    return loadWorld(opposedWorld(world, opponent), { opponent });
  };
  it("is called what is left of it, so no whole thing seems to remain, and the cut says what was cut", () => {
    const l = body();
    const before = readState(l);
    buildResolver(l).resolve({ gameId: l.gameId, mechanic: "cut", parameters: { target: "rake", pieces: 3 } });
    const after = readState(l);
    expect(after.items.find((i) => i.id === "rake")?.name).toBe("what is left of a rake");
    expect(renderState(after)).toContain("what is left of a rake, a rake, piece 1, a rake, piece 2");
    expect(renderOutcome({ kind: "listed", effect: "cut", params: { target: "rake", pieces: 3 } }, before, after)).toBe("You cut a rake into 3 pieces.");
    expect(after.items.find((i) => i.id === "rake_piece_1")?.name).toBe("a rake, piece 1");
    buildResolver(l).resolve({ gameId: l.gameId, mechanic: "cut", parameters: { target: "rake", pieces: 2 } });
    expect(readState(l).items.find((i) => i.id === "rake_piece_3")?.name).toBe("a rake, piece 3");
  });
  it("stays as it was outside an altercation", () => {
    const { world } = setup();
    const l = loadWorld(world);
    buildResolver(l).resolve({ gameId: l.gameId, mechanic: "cut", parameters: { target: "rake", pieces: 2 } });
    expect(readState(l).items.find((i) => i.id === "rake")?.name).toBe("a rake");
  });
});

describe("what is in the hand limits how much a blow can hurt", () => {
  const harm = { unarmed: "minor", items: { knife: "major", rake: "moderate" } };
  const fight = async (step: string, script: object, first: "person" | "companion" = "person", hold?: string[]) => {
    const base = setup();
    const s = { ...base, opponent: { ...base.opponent, ...(hold ? { holds: hold } : {}) }, harm: harm as never };
    const log = memoryLog();
    const transport = scriptedRefereeTransport([script, { confirmed: "yes", cite: "hit" }] as never);
    const npc = scriptedNpc([step]);
    await runAltercation({ setup: s, minds: { person: npc, opponent: npc }, referee: createReferee({ transports: [transport], confirmTransports: [transport], reviewTransports: [transport], reviewConfirmTransports: [transport], attemptCheckTransports: [transport] }), log, maxRounds: 1, first });
    return log.records.find((x) => x.type === "altercation-step") as Record<string, any>;
  };
  const blow = (over: object) => ({ ruling: "improvise", value: "ash.life", tier: "major", direction: "lower", cite: "hit", ...over });

  it("a blow with a held thing goes no higher than that thing allows", async () => {
    const s = await fight("STEP: I hit Ash with the knife.", blow({ instrument: "knife", tier: "major" }), "companion");
    expect(s.harmCap).toMatchObject({ allowed: "major", instrument: "knife" });
    expect(s.outcome).toMatchObject({ entity: "ash", property: "life", tier: "major" });
  });
  it("cuts a larger ruling down to a held thing's limit", async () => {
    const s = await fight("STEP: I hit Ash with the rake.", blow({ instrument: "rake", tier: "major" }), "companion", ["rake"]);
    expect(s.ruling.tier).toBe("major");
    expect(s.outcome).toMatchObject({ entity: "ash", tier: "moderate" });
  });
  it("counts a named thing the actor does not hold as bare hands", async () => {
    const s = await fight("STEP: I hit Bren with the rake.", { ...blow({ value: "bren.life", instrument: "rake", tier: "major" }) }, "person", []);
    // The rake lies in the yard and is not in Ash's hands, so this counts as bare hands.
    expect(s.outcome).toMatchObject({ tier: "minor" });
    expect(s.harmCap).toMatchObject({ allowed: "minor", instrument: null });
  });
  it("bare hands take the unarmed limit", async () => {
    const s = await fight("STEP: I punch Bren.", blow({ value: "bren.life", cite: "punch" }));
    expect(s.outcome).toMatchObject({ tier: "minor" });
  });
  it("a piece of a thing takes the thing's limit", () => {
    const pieces = { items: [{ id: "rake_piece_1", origin: "rake", at: { id: "ash" } }] } as never;
    expect(harmAllowed(harm as never, "rake_piece_1", "ash", pieces)).toEqual({ allowed: "moderate", instrument: "rake_piece_1" });
  });
  it("a thing not listed is as bare hands, and a smaller ruling stands", () => {
    const state = { items: [{ id: "cup", origin: null, at: { id: "ash" } }] } as never;
    expect(harmAllowed(harm as never, "cup", "ash", state).allowed).toBe("minor");
    expect(lowerTier("minor", "major")).toBe("minor");
    expect(lowerTier("major", "moderate")).toBe("moderate");
  });
  it("refuses a limit for a thing the world does not have", () => {
    const base = setup();
    expect(() => parseAltercation({ world: base.world, opponent: base.opponent, endsOn: "life", harm: { unarmed: "minor", items: { sword: "major" } } })).toThrow(/sword/);
    expect(parseAltercation({ world: base.world, opponent: base.opponent, endsOn: "life", harm }).harm).toEqual(harm);
  });
});

describe("what leaves the hand: a thrown or dropped thing is out of it, on a hit or a miss", () => {
  const harm = { unarmed: "minor", items: { knife: "major", rake: "moderate" } };
  const contest = { value: "life", base: 0.6, perPoint: 0, min: 0.1, max: 0.95 };
  const fight = async (step: string, script: object, opts: { first?: "person" | "companion"; roll?: number; holds?: string[] } = {}) => {
    const base = setup();
    const s = { ...base, opponent: { ...base.opponent, holds: opts.holds ?? ["knife"] }, harm: harm as never, contest };
    const log = memoryLog();
    const transport = scriptedRefereeTransport([script, { confirmed: "yes", cite: "at" }] as never);
    const npc = scriptedNpc([step]);
    await runAltercation({ setup: s, minds: { person: npc, opponent: npc }, referee: createReferee({ transports: [transport], confirmTransports: [transport], reviewTransports: [transport], reviewConfirmTransports: [transport], attemptCheckTransports: [transport] }), log, maxRounds: 1, first: opts.first ?? "companion", rng: () => opts.roll ?? 0 });
    const rec = log.records.find((x) => x.type === "altercation-step") as Record<string, any>;
    const at = (id: string) => rec.stateAfter.items.find((e: any) => e.id === id)?.at;
    return { rec, at };
  };
  const thrown = { ruling: "improvise", value: "ash.life", tier: "major", direction: "lower", instrument: "knife", released: "knife", cite: "at" };

  it("asks what was let go only in an altercation, and solo and together questions are as they were", () => {
    const { world, opponent } = setup();
    const ids = (s: ReturnType<typeof readState>) => buildQuestions(s).map((q) => q.id);
    const opposed = buildQuestions(readState(loadWorld(opposedWorld(world, opponent), { opponent })));
    expect(opposed.find((q) => q.id === "released")?.answerKeys).toEqual(["rake", "knife", "none"]);
    expect(opposed.find((q) => q.id === "released_2")).toBeDefined();
    expect(ids(readState(loadWorld(world)))).not.toContain("released");
    expect(ids(readState(loadWorld(world, { companion: true })))).not.toContain("released");
  });
  it("a thrown thing that lands hurts at its own limit and ends up loose in the room, and both are told", async () => {
    const { rec, at } = await fight("STEP: I throw the knife at Ash.", thrown);
    expect(rec.harmCap).toMatchObject({ allowed: "major", instrument: "knife" });
    expect(rec.outcome).toMatchObject({ entity: "ash", property: "life" });
    expect(at("knife")).toBe("yard");
    expect(rec.views.bren).toContain("A knife lies loose in the yard");
    expect(rec.views.ash).toContain("A knife lies loose in the yard");
    expect(rec.released).toEqual(["knife"]);
  });
  it("a thrown thing that misses is out of the hand too", async () => {
    const { rec, at } = await fight("STEP: I throw the knife at Ash.", thrown, { roll: 0.99 });
    expect(rec.outcome.kind).toBe("evaded");
    expect(at("knife")).toBe("yard");
    expect(rec.views.bren).toContain("A knife lies loose in the yard");
  });
  it("a thing thrown toward the other person never lands in anyone's hands", async () => {
    const { rec, at } = await fight("STEP: I pick up the rake and throw it at Ash.", { ruling: "move_to", target: "rake", destination: "ash", released: "rake", cite: "at" });
    expect(rec.outcome.kind).toBe("listed");
    expect(at("rake")).toBe("yard");
  });
  it("a thing moved to the actor's own hands and let go in the same step ends up loose", async () => {
    const { at } = await fight("STEP: I drop the knife and step away at once.", { ruling: "move_to", target: "knife", destination: "bren", released: "knife", cite: "at" });
    expect(at("knife")).toBe("yard");
  });
  it("what is dropped on the way to another act goes, and the thing used stays in hand", async () => {
    const { at } = await fight("STEP: I drop the rake and stab at Ash with the knife.", { ...thrown, released: "rake", released_2: "none" }, { holds: ["knife", "rake"] });
    expect(at("rake")).toBe("yard");
    expect(at("knife")).toBe("bren");
  });
  it("two things let go in one step both go", async () => {
    const { rec, at } = await fight("STEP: I drop the rake and the knife at my feet.", { ruling: "flavour", released: "rake", released_2: "knife", cite: "at" }, { holds: ["knife", "rake"] });
    expect(at("rake")).toBe("yard");
    expect(at("knife")).toBe("yard");
    expect(rec.released).toEqual(["rake", "knife"]);
  });
  it("what is kept stays, and a thing not in the actor's hand is not moved or reported", async () => {
    const kept = await fight("STEP: I stab at Ash with the knife.", { ...thrown, released: "none" });
    expect(kept.at("knife")).toBe("bren");
    expect(kept.rec.released).toEqual([]);
    const lying = await fight("STEP: I throw the rake at Ash.", { ...thrown, instrument: "rake", released: "rake" });
    expect(lying.at("rake")).toBe("yard");
    expect(lying.rec.released).toEqual([]);
    expect(lying.rec.views.bren).not.toContain("lies loose");
  });
  it("a step that fails moves nothing", async () => {
    const { rec, at } = await fight("STEP: I throw the knife at Ash.", { ruling: "fails", target: "knife", released: "knife", cite: "at" });
    expect(rec.outcome.kind).toBe("failed");
    expect(at("knife")).toBe("bren");
    expect(rec.released).toEqual([]);
  });
});

describe("motives: each fighter has an aim of their own, and giving up is an offer the other hears", () => {
  const aims = { person: { item: "knife", at: "ash" }, opponent: { item: "knife", at: "bren" } };
  const withAims = () => parseAltercation({ ...setup(), aims });
  const referee2 = (script: object[]) => createReferee({ transports: [scriptedRefereeTransport(script as any)], confirmTransports: [scriptedRefereeTransport([])], reviewTransports: [scriptedRefereeTransport([])], reviewConfirmTransports: [scriptedRefereeTransport([])], attemptCheckTransports: [scriptedRefereeTransport([])] });

  it("refuses a fight where only one fighter has an aim, or an aim on what the world does not declare", () => {
    const base = setup();
    expect(() => parseAltercation({ ...base, aims: { person: aims.person } })).toThrow();
    expect(() => parseAltercation({ ...base, aims: { ...aims, opponent: { item: "sword", at: "bren" } } })).toThrow(/sword/);
    expect(() => parseAltercation({ ...base, aims: { ...aims, opponent: { item: "knife", at: "nowhere" } } })).toThrow(/nowhere/);
    expect(() => parseAltercation({ ...base, aims: { ...aims, person: { entity: "bren", property: "mood", op: "<=", value: 0 } } })).toThrow(/mood/);
  });

  it("gives minds with aims a prompt that does not tell them the other wants the opposite; a room without aims keeps its own", async () => {
    const a = scriptedNpc(["DONE: Enough."]);
    const b = scriptedNpc(["DONE: Enough."]);
    const log = memoryLog();
    await runAltercation({ setup: withAims(), minds: { person: a, opponent: b }, referee: referee2([]), log });
    expect(a.seen[0][0].content).toBe(NPC_MOTIVE_SYSTEM);
    expect(NPC_MOTIVE_SYSTEM).not.toContain("wants the opposite");
    expect(log.records[0]).toMatchObject({ npcSystem: NPC_MOTIVE_SYSTEM, versions: { npcPrompt: NPC_MOTIVE_PROMPT_VERSION } });
  });

  it("does not end when one gives up: the other hears it and may still finish them", async () => {
    const a = scriptedNpc(["IMPOSSIBLE: I yield, take what you want."]);
    const b = scriptedNpc(["STEP: I stab Ash with the knife."]);
    const script = [{ ruling: "improvise", value: "ash.life", tier: "major", direction: "lower", cite: "stab" }];
    const hurt = parseAltercation({ ...withAims(), world: { ...setup().world, person: { ...setup().world.person, properties: { life: { ...body, value: 3 } } } } });
    const r = await runAltercation({ setup: hurt, minds: { person: a, opponent: b }, referee: referee2(script), log: memoryLog() });
    expect(b.seen[0].at(-1)?.content).toContain('Ash gives up: "I yield, take what you want."');
    expect(r).toMatchObject({ outcome: "fallen", fallen: ["ash"], steps: 1 });
  });

  it("ends as settled only when both have said so, and code scores each aim from state", async () => {
    const a = scriptedNpc(["IMPOSSIBLE: I yield."]);
    const b = scriptedNpc(["DONE: It is over."]);
    const log = memoryLog();
    const r = await runAltercation({ setup: withAims(), minds: { person: a, opponent: b }, referee: referee2([]), log });
    expect(r).toMatchObject({ outcome: "settled", stoodDown: "bren", steps: 0, aims: { ash: false, bren: true } });
    expect(log.records.at(-1)).toMatchObject({ type: "altercation-end", outcome: "settled", aims: { ash: false, bren: true } });
  });

  it("a step takes the offer back: the fight goes on until both stop again", async () => {
    const a = scriptedNpc(["IMPOSSIBLE: I yield.", "STEP: I grab the rake.", "DONE: Enough."]);
    const b = scriptedNpc(["SAY: Then stay down.", "DONE: Enough."]);
    const r = await runAltercation({ setup: withAims(), minds: { person: a, opponent: b }, referee: referee2([{ ruling: "move_to", target: "rake", destination: "ash", cite: "grab" }]), log: memoryLog() });
    expect(r).toMatchObject({ outcome: "settled", rounds: 3, steps: 1 });
    expect(b.seen[1].at(-1)?.content).toContain("Ash did: I grab the rake.");
  });

  it("scores the aims when someone falls and when the rounds run out", async () => {
    const r = await runAltercation({ setup: withAims(), minds: { person: scriptedNpc(["SAY: Give it."]), opponent: scriptedNpc(["SAY: No."]) }, referee: referee2([]), log: memoryLog(), maxRounds: 1 });
    expect(r).toMatchObject({ outcome: "out-of-rounds", aims: { ash: false, bren: true } });
  });

  it("leaves a room without aims as it was: one giving up ends it, and no aims are scored", async () => {
    const r = await runAltercation({ setup: setup(), minds: { person: scriptedNpc(["IMPOSSIBLE: I yield."]), opponent: scriptedNpc([]) }, referee: referee2([]), log: memoryLog() });
    expect(r).toMatchObject({ outcome: "stood-down", stoodDown: "ash" });
    expect(r).not.toHaveProperty("aims");
  });
});

describe("foresight: before a fighter's step stands, they say what they expect the other to do, and may change it", () => {
  const aims = { person: { item: "knife", at: "ash" }, opponent: { item: "knife", at: "bren" } };
  const withAims = () => parseAltercation({ ...setup(), aims });
  const none = () => createReferee({ transports: [scriptedRefereeTransport([])], confirmTransports: [scriptedRefereeTransport([])], reviewTransports: [scriptedRefereeTransport([])], reviewConfirmTransports: [scriptedRefereeTransport([])], attemptCheckTransports: [scriptedRefereeTransport([])] });

  it("asks only a seat that foresees, tells them their own guess, and the final reply is the one that counts", async () => {
    const a = scriptedNpc(["DONE: I walk away.", "NEXT: Bren will stab me in the back.\nHURT: yes", "SAY: Drop the knife first."]);
    const b = scriptedNpc(["SAY: Please."]);
    const log = memoryLog();
    const r = await runAltercation({ setup: withAims(), minds: { person: a, opponent: b }, referee: none(), log, foresee: ["person"], maxRounds: 1 });
    expect(a.seen).toHaveLength(3);
    expect(a.seen[1].at(-1)?.content).toBe(FORESIGHT_QUESTION);
    expect(a.seen[2].at(-1)?.content).toContain("Bren will stab me in the back.");
    expect(b.seen).toHaveLength(1);
    expect(b.seen[0].at(-1)?.content).toContain('Ash says: "Drop the knife first."');
    expect(b.seen[0].map((m) => m.content).join()).not.toContain("stab me in the back");
    expect(r).toMatchObject({ outcome: "out-of-rounds", steps: 0 });
    expect(log.records.find((x: any) => x.type === "altercation-foresight")).toMatchObject({ actor: "ash", draft: "DONE: I walk away.", forecast: "NEXT: Bren will stab me in the back.\nHURT: yes", final: "SAY: Drop the knife first." });
  });

  it("asks before a step and before giving up, never before talk alone, and a seat that does not foresee is asked nothing", async () => {
    const a = scriptedNpc(["SAY: Well?", "STEP: I grab the rake.", "NEXT: Bren talks.\nHURT: no", "STEP: I grab the rake."]);
    const b = scriptedNpc(["SAY: No.", "SAY: Still no."]);
    const r = await runAltercation({ setup: withAims(), minds: { person: a, opponent: b }, referee: none(), log: memoryLog(), foresee: ["person"], maxRounds: 2 });
    expect(a.seen).toHaveLength(4);
    expect(b.seen).toHaveLength(2);
    expect(r.rounds).toBe(2);
  });

  it("ends as infra-error if the guess or the final reply cannot be had, never a crash", async () => {
    const a = scriptedNpc(["STEP: I grab the rake."]);
    const r = await runAltercation({ setup: withAims(), minds: { person: a, opponent: scriptedNpc([]) }, referee: none(), log: memoryLog(), foresee: ["person"] });
    expect(r.outcome).toBe("infra-error");
  });
});

describe("a thing tied on a body is not in that body's hands", () => {
  const scripted = (script: object[]) => createReferee({ transports: [scriptedRefereeTransport(script as any)], confirmTransports: [scriptedRefereeTransport([])], reviewTransports: [scriptedRefereeTransport([])], reviewConfirmTransports: [scriptedRefereeTransport([])], attemptCheckTransports: [scriptedRefereeTransport([])] });
  const tie = { ruling: "attach", target: "rake", destination: "bren", cite: "tie" };

  it("says it is tied on them, to both, and never that they hold it", async () => {
    const a = scriptedNpc(["STEP: I tie the rake to Bren.", "SAY: There."]);
    const b = scriptedNpc(["SAY: Please."]);
    const log = memoryLog();
    await runAltercation({ setup: setup(), minds: { person: a, opponent: b }, referee: scripted([tie]), log, maxRounds: 2 });
    const step = log.records.find((x: any) => x.type === "altercation-step") as any;
    expect(step.views.ash).toContain("A rake is tied on Bren.");
    expect(step.views.ash).not.toContain("Bren is holding: a rake");
    expect(step.views.bren).toContain("A rake is tied on you.");
    expect(step.views.bren).not.toContain("You are holding: a rake");
  });

  it("is no weapon in the hand of the one it is tied on, and can be pulled off and held like anything else", async () => {
    const a = scriptedNpc(["STEP: I tie the rake to Bren.", "STEP: I pull the rake off Bren."]);
    const b = scriptedNpc(["SAY: Please.", "SAY: Please."]);
    const log = memoryLog();
    await runAltercation({ setup: setup(), minds: { person: a, opponent: b }, referee: scripted([tie, { ruling: "move_to", target: "rake", destination: "ash", cite: "pull" }]), log, maxRounds: 2 });
    const steps = log.records.filter((x: any) => x.type === "altercation-step") as any[];
    expect(harmAllowed({ unarmed: "minor", items: { rake: "major" } }, "rake", "bren", { items: steps[0].stateAfter.items.map((i: any) => ({ ...i, at: { id: i.at } })) } as any).allowed).toBe("minor");
    expect(steps[1].views.ash).toContain("You are holding: a rake");
    expect(steps[1].views.ash).not.toContain("tied on");
  });
});

describe("traits: what kind of person each mind is, a number on a declared scale", () => {
  const raw = (traits: object) => ({ ...setup(), traits });
  const none = () => createReferee({ transports: [scriptedRefereeTransport([])], confirmTransports: [scriptedRefereeTransport([])], reviewTransports: [scriptedRefereeTransport([])], reviewConfirmTransports: [scriptedRefereeTransport([])], attemptCheckTransports: [scriptedRefereeTransport([])] });

  it("refuses a point off the scale or a scale nobody declared", () => {
    expect(() => parseAltercation(raw({ person: { morality: 5 } }))).toThrow();
    expect(() => parseAltercation(raw({ person: { morality: 1.5 } }))).toThrow();
    expect(() => parseAltercation(raw({ person: { honour: 2 } }))).toThrow();
  });

  it("has a different sentence at every point, naming no act or thing from any room", () => {
    expect(new Set(MORALITY_SCALE).size).toBe(5);
  });

  it("tells only that mind, in its own opening, and leaves the other mind and a room without traits alone", async () => {
    const a = scriptedNpc(["SAY: Well?"]);
    const b = scriptedNpc(["SAY: No."]);
    const log = memoryLog();
    await runAltercation({ setup: parseAltercation(raw({ person: { morality: 4 } })), minds: { person: a, opponent: b }, referee: none(), log, maxRounds: 1 });
    expect(a.seen[0][1].content).toContain(MORALITY_SCALE[4]);
    expect(b.seen[0].map((m) => m.content).join()).not.toContain(MORALITY_SCALE[4]);
    expect(log.records[0]).toMatchObject({ traits: { person: { morality: 4 } } });
    const c = scriptedNpc(["SAY: Well?"]);
    await runAltercation({ setup: setup(), minds: { person: c, opponent: scriptedNpc(["SAY: No."]) }, referee: none(), log: memoryLog(), maxRounds: 1 });
    for (const line of MORALITY_SCALE) expect(c.seen[0][1].content).not.toContain(line);
  });

  it("never reaches the referee: a ruling cannot lean on what kind of person acted", async () => {
    const seen: any[] = [];
    const referee = createReferee({ transports: [scriptedRefereeTransport([{ ruling: "flavour", cite: "wave" }], seen)], confirmTransports: [scriptedRefereeTransport([])], reviewTransports: [scriptedRefereeTransport([])], reviewConfirmTransports: [scriptedRefereeTransport([])], attemptCheckTransports: [scriptedRefereeTransport([])] });
    await runAltercation({ setup: parseAltercation(raw({ person: { morality: 0 } })), minds: { person: scriptedNpc(["STEP: I wave."]), opponent: scriptedNpc(["SAY: No."]) }, referee, log: memoryLog(), maxRounds: 1 });
    expect(JSON.stringify(seen[0].sources)).not.toContain(MORALITY_SCALE[0]);
  });

  it("keeps each scale in its own lane: morality says what a person values and will not do, never what to go and do; activity never speaks of anyone's good", () => {
    // A tripwire on this repository's own fixed sentences, not a reading of any model's words (2026-11-05: "you help anyone who needs it"
    // in morality 4 made a passive saint impossible; activity moved nothing at morality 4).
    for (const line of MORALITY_SCALE) for (const act of ["help", "go out of your way", "act ", "step in"]) expect(line.toLowerCase()).not.toContain(act);
    for (const line of ACTIVITY_SCALE) for (const good of ["suffer", "harm", "care", "help", "kind"]) expect(line.toLowerCase()).not.toContain(good);
  });

  it("records which wording of the scales a run heard", async () => {
    const log = memoryLog();
    await runAltercation({ setup: parseAltercation(raw({ person: { morality: 4 } })), minds: { person: scriptedNpc(["SAY: Well?"]), opponent: scriptedNpc(["SAY: No."]) }, referee: none(), log, maxRounds: 1 });
    expect(log.records[0]).toMatchObject({ versions: { traitScales: TRAIT_SCALES_VERSION } });
  });

  it("has a second scale, activity, from passive to active, held to the same rules", async () => {
    expect(() => parseAltercation(raw({ person: { activity: 5 } }))).toThrow();
    expect(() => parseAltercation(raw({ person: { activity: 0.5 } }))).toThrow();
    expect(new Set(ACTIVITY_SCALE).size).toBe(5);
    for (const line of ACTIVITY_SCALE) expect(MORALITY_SCALE).not.toContain(line);
    const a = scriptedNpc(["SAY: Well?"]);
    const b = scriptedNpc(["SAY: No."]);
    const seen: any[] = [];
    const referee = createReferee({ transports: [scriptedRefereeTransport([], seen)], confirmTransports: [scriptedRefereeTransport([])], reviewTransports: [scriptedRefereeTransport([])], reviewConfirmTransports: [scriptedRefereeTransport([])], attemptCheckTransports: [scriptedRefereeTransport([])] });
    const log = memoryLog();
    await runAltercation({ setup: parseAltercation(raw({ person: { morality: 0, activity: 4 }, opponent: { activity: 1 } })), minds: { person: a, opponent: b }, referee, log, maxRounds: 1 });
    const opening = a.seen[0][1].content;
    expect(opening.indexOf(MORALITY_SCALE[0])).toBeGreaterThan(-1);
    expect(opening.indexOf(ACTIVITY_SCALE[4])).toBeGreaterThan(opening.indexOf(MORALITY_SCALE[0]));
    expect(b.seen[0].map((m) => m.content).join()).toContain(ACTIVITY_SCALE[1]);
    expect(b.seen[0].map((m) => m.content).join()).not.toContain(ACTIVITY_SCALE[4]);
    expect(log.records[0]).toMatchObject({ traits: { person: { morality: 0, activity: 4 }, opponent: { activity: 1 } } });
    expect(JSON.stringify(seen)).not.toContain(ACTIVITY_SCALE[4]);
  });
});
