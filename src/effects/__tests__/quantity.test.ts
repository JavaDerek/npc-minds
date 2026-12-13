import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld } from "../../world/load.js";
import { parseWorld, type World } from "../../world/schema.js";
import { itemOf, readState } from "../../world/state.js";
import { CUT_PIECES_MAX, CUT_PIECES_MIN, EffectRefusal, MAX_NAMED_TARGETS, buildResolver } from "../mechanics.js";

beforeAll(() => initializeSchema());

function world(): World {
  const w = fixture("macgyver-1890");
  w.items.push({ id: "knife", name: "the knife", description: "A small knife.", at: "you", properties: { length: { value: 10, min: 0, max: 10, unit: "cm" }, cutting_edge: { value: 1, min: 0, max: 1, unit: "flag" } } });
  w.items.push({ id: "tarp", name: "the tarp", description: "A tarp.", at: "you", properties: { length: { value: 500, min: 0, max: 500, unit: "cm" }, bendable: { value: 1, min: 0, max: 1, unit: "flag" } } });
  return parseWorld(w);
}

function setup() {
  const loaded = loadWorld(world());
  const resolver = buildResolver(loaded);
  const act = (mechanic: string, parameters: Record<string, unknown>) => resolver.resolve({ gameId: loaded.gameId, mechanic, parameters });
  return { loaded, act, state: () => readState(loaded) };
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

describe("F2: cut into N pieces", () => {
  it("bounds the count at 2..12", () => {
    expect([CUT_PIECES_MIN, CUT_PIECES_MAX]).toEqual([2, 12]);
  });

  it("makes N real items whose lengths sum to the original exactly, named flatly after what they were cut from", () => {
    const { act, state } = setup();
    act("cut", { target: "tarp", instrument: "knife", pieces: 12 });
    const s = state();
    const pieces = [itemOf(s, "tarp"), ...s.items.filter((i) => i.derivedFrom !== null)];
    expect(pieces).toHaveLength(12);
    expect(pieces.reduce((sum, p) => sum + p.props.length.value, 0)).toBeCloseTo(500, 6);
    expect(itemOf(s, "tarp_piece_11")).toMatchObject({ name: "the tarp, piece 11", origin: "tarp", at: { kind: "person", id: "you" } });
    expect(itemOf(s, "tarp_piece_1").props.bendable.value).toBe(1);
  });

  it("names a piece of a piece after the original, not a chain", () => {
    const { act, state } = setup();
    act("cut", { target: "tarp", instrument: "knife", pieces: 2 });
    act("cut", { target: "tarp_piece_1", instrument: "knife", pieces: 3 });
    const s = state();
    expect(s.items.filter((i) => i.origin === "tarp").map((i) => i.id)).toEqual(["tarp_piece_1", "tarp_piece_2", "tarp_piece_3"]);
    expect(itemOf(s, "tarp_piece_3")).toMatchObject({ name: "the tarp, piece 3", derivedFrom: "tarp_piece_1" });
  });

  it("refuses a count outside the bounds as a thin ruling", () => {
    const { act } = setup();
    expect(refusal(() => act("cut", { target: "tarp", instrument: "knife", pieces: 13 })).code).toBe("missing-slot");
    expect(refusal(() => act("cut", { target: "tarp", instrument: "knife", pieces: 1 })).code).toBe("missing-slot");
  });
});

describe("F2: several targets for attach, move_to and insert", () => {
  it("allows at most four named targets", () => {
    expect(MAX_NAMED_TARGETS).toBe(4);
  });

  it("attaches several items in one resolution", () => {
    const { act, state } = setup();
    act("attach", { targets: ["torch", "spoon", "pop_stick"], destination: "screwdriver" });
    const s = state();
    for (const id of ["torch", "spoon", "pop_stick"]) expect(itemOf(s, id)).toMatchObject({ joinedTo: "screwdriver", join: "attached" });
  });

  it("checks reach per item, and refuses the whole step naming the one out of reach, writing nothing", () => {
    const { act, state } = setup();
    const before = state().items;
    const r = refusal(() => act("move_to", { targets: ["torch", "small_object"], destination: "bed_frame" }));
    expect(r.detail).toMatchObject({ item: "small_object" });
    expect(state().items).toEqual(before);
  });

  it("moves several items, counting an item already carried by an earlier one once", () => {
    const { act, state } = setup();
    act("attach", { target: "pop_stick", destination: "spoon" });
    act("move_to", { targets: ["spoon", "pop_stick", "torch"], destination: "bedroom" });
    const s = state();
    for (const id of ["spoon", "pop_stick", "torch"]) expect(itemOf(s, id).at).toEqual({ kind: "scene", id: "bedroom" });
    expect(itemOf(s, "pop_stick").joinedTo).toBe("spoon");
  });

  it("refuses more than four named targets", () => {
    const { act } = setup();
    expect(refusal(() => act("attach", { targets: ["torch", "spoon", "pop_stick", "knife", "dough_tub"], destination: "screwdriver" })).code).toBe("missing-slot");
  });
});

describe("F2: scope all_pieces", () => {
  it("reaches every piece cut from the target's material, beyond the four-name limit", () => {
    const { act, state } = setup();
    act("cut", { target: "tarp", instrument: "knife", pieces: 8 });
    act("attach", { target: "tarp", scope: "all_pieces", destination: "bed_frame" });
    const s = state();
    const pieces = s.items.filter((i) => i.id === "tarp" || i.origin === "tarp");
    expect(pieces).toHaveLength(8);
    for (const p of pieces) expect(p).toMatchObject({ joinedTo: "bed_frame", join: "attached" });
  });

  it("tying all the pieces to one of themselves joins them end to end, one chain, reach the sum (tuning 2168: 'tie the four branch pieces together' was refused would-loop; 1850, 1804, 1821, 915 earlier)", () => {
    const { act, state } = setup();
    act("cut", { target: "tarp", instrument: "knife", pieces: 4 });
    act("attach", { target: "tarp", scope: "all_pieces", destination: "tarp" });
    const s = state();
    const chain = ["tarp", "tarp_piece_1", "tarp_piece_2", "tarp_piece_3"];
    expect(itemOf(s, "tarp").joinedTo).toBeNull();
    for (let k = 1; k < chain.length; k++) expect(itemOf(s, chain[k])).toMatchObject({ joinedTo: chain[k - 1], join: "attached" });
  });

  it("one item tied to itself (no pieces) changes nothing and is not refused", () => {
    const { act } = setup();
    expect(act("attach", { target: "tarp", destination: "tarp" }).result).toMatchObject({ unchanged: ["tarp"] });
  });
});
