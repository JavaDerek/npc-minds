import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld } from "../../world/load.js";
import { parseWorld } from "../../world/schema.js";
import { itemOf, readState } from "../../world/state.js";
import { buildResolver } from "../mechanics.js";

beforeAll(() => initializeSchema());

function setup() {
  const loaded = loadWorld(parseWorld(fixture("macgyver-1890")));
  const resolver = buildResolver(loaded);
  return { loaded, act: (m: string, p: Record<string, unknown>) => resolver.resolve({ gameId: loaded.gameId, mechanic: m, parameters: p }), state: () => readState(loaded) };
}

describe("G3: attach joins the loose thing to the assembly, whichever the step names first", () => {
  it("brings an item beyond reach into a held assembly when the step names the assembly's part first (run 2's 1890)", () => {
    const { act, state, loaded } = setup();
    act("attach", { target: "chewing_gum", destination: "screwdriver" });
    act("attach", { target: "chewing_gum", destination: "small_object", instrument: "screwdriver" });
    const s = state();
    expect(itemOf(s, "small_object")).toMatchObject({ joinedTo: "chewing_gum", join: "attached", at: { kind: "person", id: "you" } });
    expect(itemOf(s, "chewing_gum").joinedTo).toBe("screwdriver");
    void loaded;
  });
});

describe("G4: the person and the ground", () => {
  it("attaching a thing to the person puts it on the person, and to the scene sets it on the ground", () => {
    const { act, state } = setup();
    act("move_to", { target: "torch", destination: "bedroom" });
    act("attach", { target: "torch", destination: "you" });
    expect(itemOf(state(), "torch")).toMatchObject({ at: { kind: "person", id: "you" }, joinedTo: null });
    act("attach", { target: "spoon", destination: "bedroom" });
    expect(itemOf(state(), "spoon").at).toEqual({ kind: "scene", id: "bedroom" });
  });

  it("an act whose target is the person themself happens and changes nothing recorded", () => {
    const { act, state } = setup();
    const before = state().items;
    const outcome = act("move_to", { target: "you", destination: "bed_frame" });
    expect(outcome.result).toMatchObject({ unchanged: ["you"] });
    expect(state().items).toEqual(before);
  });
});

describe("G5: an act that changes nothing happens; it is not refused", () => {
  it("moving a thing where it already is, re-attaching, re-shaping and freeing a free thing record no change", () => {
    const { act } = setup();
    expect(act("move_to", { target: "torch", destination: "you" }).result).toMatchObject({ unchanged: ["torch"] });
    act("attach", { target: "chewing_gum", destination: "screwdriver" });
    expect(act("attach", { target: "chewing_gum", destination: "screwdriver" }).result).toMatchObject({ unchanged: ["chewing_gum"] });
    act("bend", { target: "chewing_gum", shape: "hook" });
    expect(act("bend", { target: "chewing_gum", shape: "hook" }).result).toMatchObject({ unchanged: ["chewing_gum"] });
    expect(act("detach", { target: "spoon" }).result).toMatchObject({ unchanged: ["spoon"] });
  });
});

describe("G6: inserting into an item with no hollow puts it in contact, into its slot or gap", () => {
  it("joins the thing on the item instead of refusing", () => {
    const { act, state } = setup();
    act("insert", { target: "pop_stick", destination: "screwdriver" });
    expect(itemOf(state(), "pop_stick")).toMatchObject({ joinedTo: "screwdriver", join: "on" });
  });
});
