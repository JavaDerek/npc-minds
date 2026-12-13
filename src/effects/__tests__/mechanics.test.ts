import { beforeAll, describe, expect, it } from "vitest";
import { ConstraintViolationError, constraintsFor, initializeSchema, IMPROVISED_RULING } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld, type LoadedWorld } from "../../world/load.js";
import { parseWorld, type World } from "../../world/schema.js";
import { itemOf, readState } from "../../world/state.js";
import { goalStatus } from "../../world/goal.js";
import { EFFECT_KEYS, EffectRefusal, FAILED_ATTEMPT, FLAVOUR, SETTLE_GOAL, buildResolver, GONE } from "../mechanics.js";

beforeAll(() => initializeSchema());

/** 1890 plus two test-only items, so cut and extend have something to work on. */
function world1890Plus(): World {
  const w = fixture("macgyver-1890");
  w.items.push(
    { id: "knife", name: "the knife", description: "A small knife.", at: "you", properties: { length: { value: 10, min: 0, max: 10, unit: "cm" }, cutting_edge: { value: 1, min: 0, max: 1, unit: "flag" } } },
    { id: "pole", name: "the telescoping pole", description: "A telescoping pole.", at: "you", properties: { length: { value: 30, min: 30, max: 90, unit: "cm" } } }
  );
  return parseWorld(w);
}

function setup(world: World = world1890Plus()) {
  const loaded = loadWorld(world);
  const resolver = buildResolver(loaded);
  const act = (mechanic: string, parameters: Record<string, unknown>) => resolver.resolve({ gameId: loaded.gameId, mechanic, parameters: { citedAct: "the words", ...parameters } });
  const state = () => readState(loaded);
  return { loaded, resolver, act, state };
}

function refusal(fn: () => unknown): EffectRefusal {
  try {
    fn();
  } catch (e) {
    if (e instanceof EffectRefusal) return e;
    throw e;
  }
  throw new Error("expected an EffectRefusal");
}

/** Nothing written: every item exactly as before. */
function unchanged(loaded: LoadedWorld, before: ReturnType<typeof readState>) {
  expect(readState(loaded).items).toEqual(before.items);
}

describe("the vocabulary", () => {
  it("is D2's seven generic physical effects plus prop, and registers beside flavour, failed attempt, the engine's improvised ruling, the review's goal settlement and the procedure's gone", () => {
    expect(EFFECT_KEYS).toEqual(["attach", "detach", "bend", "cut", "extend", "move_to", "insert", "prop"]);
    const { resolver } = setup();
    expect(resolver.mechanics().sort()).toEqual([...EFFECT_KEYS, FLAVOUR, FAILED_ATTEMPT, IMPROVISED_RULING, SETTLE_GOAL, GONE].sort());
  });
});

describe("attach / detach", () => {
  it("joins one item to another, and the goal reads it through the owner it carries", () => {
    const { act, state, loaded } = setup();
    const outcome = act("attach", { target: "chewing_gum", destination: "screwdriver" });
    expect(outcome.eventId).toBeTruthy();
    expect(itemOf(state(), "chewing_gum")).toMatchObject({ joinedTo: "screwdriver", join: "attached" });
    // the object is 20 cm beyond reach; screwdriver 22 + gum 2 reach 24.
    act("attach", { target: "small_object", destination: "chewing_gum", instrument: "screwdriver" });
    expect(itemOf(state(), "small_object")).toMatchObject({ joinedTo: "chewing_gum", at: { kind: "person", id: "you" } });
    expect(goalStatus(loaded).holds).toBe(true);
  });

  it("refuses to reach an item beyond reach, naming the distance and the best reach, and writes nothing", () => {
    const { act, state, loaded } = setup();
    const before = state();
    const r = refusal(() => act("attach", { target: "small_object", destination: "pop_stick" }));
    expect(r.code).toBe("out-of-reach");
    expect(r.detail).toMatchObject({ item: "small_object", place: "bed_springs", distance: 20, reach: 11, via: "pop_stick" });
    unchanged(loaded, before);
  });

  it("refuses a loop and a missing slot; a repeat changes nothing (G5)", () => {
    const { act } = setup();
    act("attach", { target: "chewing_gum", destination: "screwdriver" });
    expect(refusal(() => act("attach", { target: "screwdriver", destination: "chewing_gum" })).code).toBe("would-loop");
    expect(act("attach", { target: "chewing_gum", destination: "screwdriver" }).result).toMatchObject({ unchanged: ["chewing_gum"] });
    expect(refusal(() => act("attach", { target: "chewing_gum" })).code).toBe("missing-slot");
    expect(refusal(() => act("attach", { target: "nothing_here", destination: "spoon" })).code).toBe("unknown-entity");
  });

  it("detaches, leaving the item where its assembly was", () => {
    const { act, state } = setup();
    act("attach", { target: "chewing_gum", destination: "screwdriver" });
    act("detach", { target: "chewing_gum" });
    expect(itemOf(state(), "chewing_gum")).toMatchObject({ joinedTo: null, join: null, at: { kind: "person", id: "you" } });
    expect(act("detach", { target: "chewing_gum" }).result).toMatchObject({ unchanged: ["chewing_gum"] });
  });
});

describe("bend", () => {
  it("shapes a bendable item, and refuses one that is not", () => {
    const { act, state } = setup();
    act("bend", { target: "chewing_gum", shape: "hook" });
    expect(itemOf(state(), "chewing_gum").shape).toBe("hook");
    expect(refusal(() => act("bend", { target: "screwdriver", shape: "hook" })).code).toBe("not-bendable");
    expect(act("bend", { target: "chewing_gum", shape: "hook" }).result).toMatchObject({ unchanged: ["chewing_gum"] });
    expect(refusal(() => act("bend", { target: "chewing_gum", shape: "spiral" })).code).toBe("missing-slot");
  });
});

describe("cut", () => {
  it("cuts a piece off with an edged instrument; the piece is a new item, read like any other, its values bounded and resolve_only", () => {
    const { act, state, loaded } = setup();
    const outcome = act("cut", { target: "pop_stick", instrument: "knife", degree: "half" });
    expect(outcome.created.length).toBeGreaterThan(0);
    const s = state();
    expect(itemOf(s, "pop_stick").props.length.value).toBe(5.5);
    const piece = itemOf(s, "pop_stick_piece_1");
    expect(piece).toMatchObject({ derivedFrom: "pop_stick", at: { kind: "person", id: "you" }, index: loaded.world.items.length + 1 });
    expect(piece.props.length.value).toBe(5.5);
    expect(piece.props.rigidity.value).toBe(1);
    expect(constraintsFor(piece.props.length.resourceId, "value").map((c) => c.kind).sort()).toEqual(["bounded", "resolve_only"]);
    act("cut", { target: "pop_stick", instrument: "knife", degree: "slight" });
    expect(itemOf(state(), "pop_stick_piece_2").props.length.value).toBeCloseTo(1.4, 5);
  });

  it("refuses without an edge; an item with no declared length is still cut (tuning 1850), its piece with no length", () => {
    const { act, state } = setup();
    expect(refusal(() => act("cut", { target: "pop_stick", instrument: "spoon", degree: "half" })).code).toBe("no-cutting-edge");
    act("cut", { target: "bed_frame", instrument: "knife", degree: "half" });
    const pieces = state().items.filter((i) => i.origin === "bed_frame");
    expect(pieces).toHaveLength(1);
    expect(pieces[0].props.length).toBeUndefined();
  });
});

describe("extend", () => {
  it("lengthens toward the declared max by degree; at full length it changes nothing (G5)", () => {
    const { act, state } = setup();
    act("extend", { target: "pole", degree: "half" });
    expect(itemOf(state(), "pole").props.length.value).toBe(60);
    act("extend", { target: "pole", degree: "full" });
    expect(itemOf(state(), "pole").props.length.value).toBe(90);
    expect(act("extend", { target: "pole", degree: "full" }).result).toMatchObject({ unchanged: ["pole"] });
  });
});

describe("move_to / insert", () => {
  it("moves an item to the person from beyond reach only with an instrument long enough", () => {
    const { act, state } = setup();
    expect(refusal(() => act("move_to", { target: "small_object", destination: "you" })).detail).toMatchObject({ reach: 0, via: null });
    act("extend", { target: "pole", degree: "full" });
    act("move_to", { target: "small_object", destination: "you", instrument: "pole" });
    expect(itemOf(state(), "small_object").at).toEqual({ kind: "person", id: "you" });
  });

  it("puts an item on another, and inside a hollow one; contents travel with their container, and leave it when moved alone", () => {
    const { act, state } = setup();
    act("move_to", { target: "torch", destination: "bed_frame" });
    expect(itemOf(state(), "torch")).toMatchObject({ joinedTo: "bed_frame", join: "on", at: { kind: "scene", id: "bedroom" } });
    act("insert", { target: "chewing_gum", destination: "dough_tub" });
    expect(itemOf(state(), "chewing_gum")).toMatchObject({ joinedTo: "dough_tub", join: "inside" });
    act("move_to", { target: "dough_tub", destination: "bedroom" });
    expect(itemOf(state(), "chewing_gum").at).toEqual({ kind: "scene", id: "bedroom" });
    act("move_to", { target: "chewing_gum", destination: "you" });
    expect(itemOf(state(), "chewing_gum")).toMatchObject({ joinedTo: null, at: { kind: "person", id: "you" } });
    expect(itemOf(state(), "dough_tub").at).toEqual({ kind: "scene", id: "bedroom" });
    act("insert", { target: "torch", destination: "screwdriver" }); // G6: no hollow -- contact
    expect(itemOf(state(), "torch")).toMatchObject({ joinedTo: "screwdriver", join: "on" });
  });

  it("moves an attached assembly as one, and reaches a place with the assembly's summed length; held, it stays in hand until let go", () => {
    const { act, state } = setup();
    act("attach", { target: "pop_stick", destination: "screwdriver" }); // 22 + 11 = 33
    act("insert", { target: "pop_stick", destination: "bed_springs" });
    let s = state();
    // held, and long enough: it reaches into the springs and stays in hand (the 1891 fix)
    expect(itemOf(s, "screwdriver")).toMatchObject({ at: { kind: "person", id: "you" }, spansTo: "bed_springs" });
    act("insert", { target: "pop_stick", destination: "bed_springs" }); // again: let go of it there
    s = state();
    expect(itemOf(s, "screwdriver").at).toEqual({ kind: "place", id: "bed_springs" });
    expect(itemOf(s, "pop_stick").at).toEqual({ kind: "place", id: "bed_springs" });
    expect(refusal(() => act("move_to", { target: "screwdriver", destination: "you" })).code).toBe("out-of-reach");
  });

  it("records a move that changes nothing as unchanged, not a refusal (G5)", () => {
    const { act } = setup();
    expect(act("move_to", { target: "torch", destination: "you" }).result).toMatchObject({ unchanged: ["torch"] });
  });
});

describe("improvised ruling, flavour, failed attempt -- the other rulings through the same write path", () => {
  it("lets the engine's improvised ruling move a declared-improvisable value, and the engine refuses any other", () => {
    const { resolver, loaded, state } = setup();
    const sticky = itemOf(state(), "chewing_gum").props.sticky;
    resolver.resolve({ gameId: loaded.gameId, mechanic: IMPROVISED_RULING, parameters: { targets: [{ entityId: sticky.resourceId, tier: "moderate", amount: 1 }], rationale: "r", citedAct: "chew" } });
    expect(itemOf(state(), "chewing_gum").props.sticky.value).toBe(1);
    const length = itemOf(state(), "screwdriver").props.length;
    expect(() =>
      resolver.resolve({ gameId: loaded.gameId, mechanic: IMPROVISED_RULING, parameters: { targets: [{ entityId: length.resourceId, tier: "moderate", amount: -1 }], rationale: "r", citedAct: "x" } })
    ).toThrow(ConstraintViolationError);
  });

  it("records flavour and a failed attempt as resolutions that change nothing", () => {
    const { act, state, loaded } = setup();
    const before = state();
    const f = act(FLAVOUR, {});
    const g = act(FAILED_ATTEMPT, { why: "unsafe" });
    expect(f.eventId).not.toBe(g.eventId);
    expect(f.result).toMatchObject({ ruling: "flavour", citedAct: "the words" });
    expect(g.result).toMatchObject({ ruling: "failed", why: "unsafe" });
    unchanged(loaded, before);
  });
});
