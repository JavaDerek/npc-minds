import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld } from "../../world/load.js";
import { parseWorld, type World } from "../../world/schema.js";
import { itemOf, readState } from "../../world/state.js";
import { renderState } from "../../observe/observe.js";
import { buildResolver, EffectRefusal } from "../mechanics.js";

beforeAll(() => initializeSchema());

/** The 1890 tuning fixture (an object 20 cm down among bed springs), plus a bead lying with it there. */
function world(): World {
  const w = fixture("macgyver-1890");
  w.items.push({ id: "bead", name: "the bead", description: "A bead.", at: "bed_springs", properties: { length: { value: 1, min: 0, max: 1, unit: "cm" } } });
  return parseWorld(w);
}
function setup() {
  const loaded = loadWorld(world());
  const resolver = buildResolver(loaded);
  return { act: (m: string, p: Record<string, unknown>) => resolver.resolve({ gameId: loaded.gameId, mechanic: m, parameters: p }), state: () => readState(loaded) };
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

describe("1: a held tool reaching into a place stays in hand", () => {
  it("inserting a held tool into a place leaves it in your hands, its far end reaching the place", () => {
    const { act, state } = setup();
    act("insert", { target: "screwdriver", destination: "bed_springs" });
    expect(itemOf(state(), "screwdriver")).toMatchObject({ at: { kind: "person", id: "you" }, spansTo: "bed_springs" });
    expect(renderState(state())).toContain("The screwdriver reaches from your hands into the bed springs (20 cm).");
  });

  it("so it can still push or carry what is in the place (the step held-out 1891's broom could not take)", () => {
    const { act, state } = setup();
    act("insert", { target: "screwdriver", destination: "bed_springs" });
    act("move_to", { target: "small_object", destination: "you", instrument: "screwdriver" });
    expect(itemOf(state(), "small_object").at).toEqual({ kind: "person", id: "you" });
  });

  it("a thing CARRIED ON a held tool, put into a place with that tool, goes there; the tool stays in hand (held-out 2084: the carpet tied to the held broom stayed in hand and only the broom 'reached' the hooks)", () => {
    const { act, state } = setup();
    act("attach", { target: "chewing_gum", destination: "screwdriver" });
    act("move_to", { target: "chewing_gum", destination: "bed_springs", instrument: "screwdriver" });
    const s = state();
    expect(itemOf(s, "chewing_gum")).toMatchObject({ at: { kind: "place", id: "bed_springs" }, joinedTo: null });
    expect(itemOf(s, "screwdriver")).toMatchObject({ at: { kind: "person", id: "you" } });
  });

  it("...and it is still refused, with the numbers, when the held tool cannot reach the place", () => {
    const { act, state } = setup();
    act("attach", { target: "chewing_gum", destination: "pop_stick" });
    expect(refusal(() => act("move_to", { target: "chewing_gum", destination: "bed_springs", instrument: "pop_stick" })).code).toBe("out-of-reach");
    expect(itemOf(state(), "chewing_gum")).toMatchObject({ at: { kind: "person", id: "you" }, joinedTo: "pop_stick" });
  });

  it("a held tool too short for the place is refused with the numbers, and stays where it was", () => {
    const { act, state } = setup();
    expect(refusal(() => act("insert", { target: "pop_stick", destination: "bed_springs" })).detail).toMatchObject({ place: "bed_springs", distance: 20, reach: 11 });
    expect(itemOf(state(), "pop_stick")).toMatchObject({ at: { kind: "person", id: "you" }, spansTo: null });
  });

  it("inserting it again, when it already reaches in, lets go of it there", () => {
    const { act, state } = setup();
    act("insert", { target: "screwdriver", destination: "bed_springs" });
    act("insert", { target: "screwdriver", destination: "bed_springs" });
    expect(itemOf(state(), "screwdriver")).toMatchObject({ at: { kind: "place", id: "bed_springs" }, spansTo: null });
  });

  it("a thing lying at hand, put into a place by hand, is picked up to do it and reaches in from your hands (tuning 630: a corer pushed into an apple was then out of reach)", () => {
    const { act, state } = setup();
    act("move_to", { target: "screwdriver", destination: "bedroom" });
    act("insert", { target: "screwdriver", destination: "bed_springs" });
    expect(itemOf(state(), "screwdriver")).toMatchObject({ at: { kind: "person", id: "you" }, spansTo: "bed_springs" });
    act("move_to", { target: "small_object", destination: "you", instrument: "screwdriver" });
    expect(itemOf(state(), "small_object").at).toEqual({ kind: "person", id: "you" });
  });

  it("a thing lying at hand but too short for the place, put in by hand, is refused and stays where it was", () => {
    const { act, state } = setup();
    act("move_to", { target: "pop_stick", destination: "bedroom" });
    expect(refusal(() => act("insert", { target: "pop_stick", destination: "bed_springs" })).detail).toMatchObject({ place: "bed_springs", distance: 20 });
    expect(itemOf(state(), "pop_stick").at).toEqual({ kind: "scene", id: "bedroom" });
  });

  it("a thing lying in the scene (not held) still goes wholly into a place", () => {
    const { act, state } = setup();
    act("move_to", { target: "torch", destination: "bedroom" });
    act("insert", { target: "torch", destination: "bed_springs", instrument: "screwdriver" });
    expect(itemOf(state(), "torch").at).toEqual({ kind: "place", id: "bed_springs" });
  });
});

describe("3: putting X onto the thing resting on X swaps them, it is not a loop", () => {
  it("the thing on top comes off where it lies and X goes on it (held-out 1037: snow onto the blanket laid on the snow was refused would-loop, 6 times)", () => {
    const { act, state } = setup();
    act("move_to", { target: "torch", destination: "bedroom" });
    act("move_to", { target: "spoon", destination: "torch" });
    act("move_to", { target: "torch", destination: "spoon" });
    const s = state();
    expect(itemOf(s, "spoon")).toMatchObject({ joinedTo: null, at: { kind: "scene", id: "bedroom" } });
    expect(itemOf(s, "torch")).toMatchObject({ joinedTo: "spoon", join: "on", at: { kind: "scene", id: "bedroom" } });
  });

  it("whatever rests on the lifted thing comes off with it", () => {
    const { act, state } = setup();
    act("move_to", { target: "torch", destination: "bedroom" });
    act("move_to", { target: "spoon", destination: "torch" });
    act("move_to", { target: "dough_tub", destination: "spoon" });
    act("move_to", { target: "torch", destination: "spoon" });
    expect(itemOf(state(), "dough_tub")).toMatchObject({ joinedTo: "spoon" });
    expect(itemOf(state(), "torch")).toMatchObject({ joinedTo: "spoon" });
  });

  it("a thing ATTACHED to X (not resting on it) is still a loop", () => {
    const { act } = setup();
    act("attach", { target: "chewing_gum", destination: "torch" });
    expect(refusal(() => act("move_to", { target: "torch", destination: "chewing_gum" })).code).toBe("would-loop");
  });
});

describe("5: a held tool laid to reach a place, onto a thing IN that place, stays in hand", () => {
  it("it reaches the place from your hands, and you can still pull what is there back with it (tuning 1887: the held ruler-jar assembly went wholly into the crack, and pulling it back was refused, reach 0)", () => {
    const { act, state } = setup();
    act("move_to", { target: "screwdriver", spansTo: "bed_springs", destination: "small_object" });
    expect(itemOf(state(), "screwdriver")).toMatchObject({ at: { kind: "person", id: "you" }, spansTo: "bed_springs" });
    act("move_to", { target: "small_object", destination: "you", instrument: "screwdriver" });
    expect(itemOf(state(), "small_object").at).toEqual({ kind: "person", id: "you" });
  });
});

describe("4: several targets, one already hanging on another, tied to a third thing", () => {
  it("the one carried along is not tied a second time, and no join loop is made (tuning 1204: a loop light->laces->line->light hung the run at 100% CPU)", () => {
    const { act, state } = setup();
    act("attach", { target: "chewing_gum", destination: "spoon" });
    act("attach", { target: "spoon", targets: ["spoon", "chewing_gum"], destination: "torch" });
    const s = state();
    expect(itemOf(s, "spoon").joinedTo).toBe("torch");
    expect(itemOf(s, "chewing_gum").joinedTo).toBe("spoon");
    expect(itemOf(s, "torch").joinedTo).toBeNull();
  });
});

describe("2: symmetric attach never pulls a held item out of the hand", () => {
  it("when one side is held, the other side comes to the hand (1891 attempt 1 pulled the held broom into the planter)", () => {
    const { act, state } = setup();
    act("attach", { target: "small_object", destination: "bead", instrument: "screwdriver" });
    expect(itemOf(state(), "small_object")).toMatchObject({ joinedTo: "bead", at: { kind: "place", id: "bed_springs" } });
    // small_object is in an assembly beyond reach, the screwdriver is loose and held: before, G3 swapped and the
    // screwdriver joined the object down in the springs. Now the object comes up to the screwdriver.
    act("attach", { target: "small_object", destination: "screwdriver" });
    const s = state();
    expect(itemOf(s, "screwdriver")).toMatchObject({ at: { kind: "person", id: "you" }, joinedTo: null });
    expect(itemOf(s, "small_object")).toMatchObject({ joinedTo: "screwdriver", at: { kind: "person", id: "you" } });
  });

  it("G3 still brings a loose thing to a held assembly (run 2's 1890 replay shape)", () => {
    const { act, state } = setup();
    act("attach", { target: "chewing_gum", destination: "screwdriver" });
    act("attach", { target: "chewing_gum", destination: "small_object", instrument: "screwdriver" });
    expect(itemOf(state(), "small_object")).toMatchObject({ joinedTo: "chewing_gum", at: { kind: "person", id: "you" } });
    expect(itemOf(state(), "chewing_gum").joinedTo).toBe("screwdriver");
  });

  it("if the other side cannot come to the hand, it is refused with the reason", () => {
    const { act } = setup();
    // the bead is 20 cm down; nothing held reaches it without a tool long enough
    expect(refusal(() => act("attach", { target: "bead", destination: "pop_stick" })).code).toBe("out-of-reach");
  });
});
