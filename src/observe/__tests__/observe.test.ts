import type { WorldState } from "../../world/state.js";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld } from "../../world/load.js";
import { parseWorld } from "../../world/schema.js";
import { itemOf, readState } from "../../world/state.js";
import { buildResolver } from "../../effects/mechanics.js";
import { renderOutcome, renderState } from "../observe.js";

beforeAll(() => initializeSchema());

function setup() {
  const loaded = loadWorld(parseWorld(fixture("macgyver-1890")));
  const resolver = buildResolver(loaded);
  const act = (mechanic: string, parameters: Record<string, unknown>) => resolver.resolve({ gameId: loaded.gameId, mechanic, parameters });
  return { loaded, act };
}

describe("renderState -- the world as it stands, from engine state, in positive sentences", () => {
  it("renders the starting world of 1890 exactly", () => {
    const { loaded } = setup();
    expect(renderState(readState(loaded))).toBe(
      [
        "You are in the bedroom. Your bedroom, beside the bed whose springs make a noise.",
        "You are holding: the dim torch, the pop stick, the piece of chewing gum, the metal spoon, the play dough tub, the screwdriver.",
        "In the bedroom: the bed frame.",
        "In the bed springs, 20 cm beyond your reach: the small object.",
        "The piece of chewing gum is bendable. The play dough tub is hollow.",
        "Sizes and measures: the small object, length 1.5 cm; the dim torch, length 15 cm; the pop stick, length 11 cm, rigidity 1 on a 0 to 10 scale; " +
          "the piece of chewing gum, length 2 cm; the metal spoon, length 18 cm, rigidity 9 on a 0 to 10 scale; the play dough tub, length 8 cm; " +
          "the screwdriver, length 22 cm, rigidity 8 on a 0 to 10 scale.",
      ].join("\n")
    );
  });

  it("says nothing at all about what is empty: a place with nothing in it gets no line", () => {
    const { loaded, act } = setup();
    act("attach", { target: "chewing_gum", destination: "screwdriver" });
    act("attach", { target: "small_object", destination: "chewing_gum", instrument: "screwdriver" });
    const text = renderState(readState(loaded));
    expect(text.split("\n").some((l) => l.startsWith("In the bed springs"))).toBe(false);
    expect(text).toContain("The piece of chewing gum is attached to the screwdriver.");
    expect(text).toContain("The small object is attached to the piece of chewing gum.");
  });

  it("renders joins, shapes and flags that become true", () => {
    const { loaded, act } = setup();
    act("insert", { target: "torch", destination: "dough_tub" });
    act("move_to", { target: "spoon", destination: "bed_frame" });
    act("bend", { target: "chewing_gum", shape: "hook" });
    const text = renderState(readState(loaded));
    expect(text).toContain("The dim torch is inside the play dough tub.");
    expect(text).toContain("The metal spoon rests on the bed frame.");
    expect(text).toContain("The piece of chewing gum is bent into a hook.");
    expect(text).toContain("In the bedroom: the bed frame, the metal spoon.");
  });
});

describe("renderOutcome -- what just happened, read from the state after it", () => {
  it("names a listed effect's result in the words of that result", () => {
    const { loaded, act } = setup();
    const before = readState(loaded);
    act("attach", { target: "chewing_gum", destination: "screwdriver" });
    expect(renderOutcome({ kind: "listed", effect: "attach", params: { target: "chewing_gum", destination: "screwdriver" } }, before, readState(loaded))).toBe(
      "The piece of chewing gum is attached to the screwdriver."
    );
  });

  it("names a reach refusal with its numbers, and never claims what did not happen", () => {
    const { loaded } = setup();
    const s = readState(loaded);
    expect(renderOutcome({ kind: "refused", code: "out-of-reach", detail: { item: "small_object", place: "bed_springs", distance: 20, reach: 11, via: "pop_stick" } }, s, s)).toBe(
      "It fails: the small object is in the bed springs, 20 cm beyond your reach, and the pop stick reaches 11 cm."
    );
    expect(renderOutcome({ kind: "refused", code: "out-of-reach", detail: { item: "small_object", place: "bed_springs", distance: 20, reach: 0, via: null } }, s, s)).toBe(
      "It fails: the small object is in the bed springs, 20 cm beyond your reach by hand."
    );
  });

  it("renders a referee's failure by its closed key, mentioning only what the step itself named", () => {
    const { loaded } = setup();
    const s = readState(loaded);
    expect(renderOutcome({ kind: "failed", why: "lacks_property", target: "pop_stick", property: "rigidity" }, s, s)).toBe(
      "It fails: the pop stick falls short in rigidity (1 on a 0 to 10 scale)."
    );
    expect(renderOutcome({ kind: "failed", why: "unsafe", target: null, property: null }, s, s)).toBe("You stop short: the step would injure you.");
    expect(renderOutcome({ kind: "flavour" }, s, s)).toBe("You do it.");
  });

  it("renders an improvised ruling as the value it moved, as it now stands", () => {
    const { loaded } = setup();
    const resolver = buildResolver(loaded);
    const before = readState(loaded);
    const sticky = itemOf(before, "chewing_gum").props.sticky;
    resolver.resolve({ gameId: loaded.gameId, mechanic: "improvised_ruling", parameters: { targets: [{ entityId: sticky.resourceId, tier: "moderate", amount: 1 }], rationale: "r", citedAct: "chew" } });
    const after = readState(loaded);
    expect(renderOutcome({ kind: "improvised", entity: "chewing_gum", property: "sticky", tier: "moderate", amount: 1 }, before, after)).toBe("The piece of chewing gum is sticky.");
    const vase = loadWorld(parseWorld(fixture("macgyver-1253")));
    const v = readState(vase);
    expect(renderOutcome({ kind: "improvised", entity: "vase", property: "leak", tier: "moderate", amount: -5 }, v, v)).toBe("The ceramic vase's leak stands at 10 on a 0 to 10 scale.");
  });
});

describe("a length that can grow is shown with how far it can go (tuning3 795: a collapsible net, 65 of 120 cm, was shown as 65 cm only, and the NPC never extended it; 61 items across the sets declare such a stretch)", () => {
  it("shows the declared maximum beside the current length", () => {
    const w = fixture("macgyver-1890");
    w.items.push({ id: "net", name: "the fishing net", description: "A collapsible fishing net.", at: "you", properties: { length: { value: 65, min: 0, max: 120, unit: "cm" } } });
    const s = renderState(readState(loadWorld(parseWorld(w))));
    expect(s).toContain("the fishing net, length 65 cm (extends to 120 cm)");
  });

  it("says nothing more for a length already at its maximum", () => {
    const s = renderState(readState(loadWorld(parseWorld(fixture("macgyver-1890")))));
    expect(s).toContain("the dim torch, length 15 cm;");
    expect(s).not.toContain("extends to");
  });
});

/** Owner, 2026-11-02, watching the fly game: a withheld value at its limit left the NPC swatting a dead fly, told only "You do it." */
describe("a withheld value at its limit is told as a limit, never a reading", () => {
  const stateWith = (value: number) => {
    const prop = { key: "vitality", value, min: 0, max: 10, unit: "points", resourceId: "r1" };
    return { person: { id: "you", kind: "person", name: "you", description: "", props: {} }, companion: null, scene: { id: "room", kind: "scene", name: "the room", description: "", props: {} }, places: [], items: [{ kind: "item", id: "fly", name: "the fly", description: "", props: { vitality: prop }, at: { kind: "scene", id: "room" }, joinedTo: null, join: null, index: 1, entityId: "e1", derivedFrom: null, origin: null, system: {} }], gameId: "g", t: 1 } as unknown as WorldState;
  };
  const say = (amount: number, before: number, after: number) => renderOutcome({ kind: "improvised", entity: "fly", property: "vitality", tier: "major", amount }, stateWith(before), stateWith(after), { hideValues: new Set(["fly.vitality"]) });

  it("says when a change reaches the limit", () => {
    expect(say(-10, 10, 0)).toBe("The fly's vitality goes down, as far as it can.");
    expect(say(5, 5, 10)).toBe("The fly's vitality goes up, as far as it can.");
  });
  it("says when it is already at the limit", () => {
    expect(say(0, 0, 0)).toBe("The fly's vitality can go no lower.");
    expect(say(0, 10, 10)).toBe("The fly's vitality can go no higher.");
  });
  it("says only the direction short of the limit, and no number", () => {
    expect(say(-3, 10, 7)).toBe("The fly's vitality goes down.");
    expect(say(3, 2, 5)).toBe("The fly's vitality goes up.");
  });
});
