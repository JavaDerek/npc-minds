import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { goalHoldsAsLoaded, parseWorld, RESERVED_PROPERTY_KEYS, VALIDATOR_RULES, worldWarnings, type World } from "../schema.js";
import { goalStatus } from "../goal.js";
import { loadWorld } from "../load.js";
import { fixture } from "../__fixtures__/index.js";

beforeAll(() => initializeSchema());

/** A deep copy to mutate, so each rejection test plants exactly one fault. */
const copy = (w: World): World => JSON.parse(JSON.stringify(w)) as World;

describe("parseWorld -- both tuning fixtures", () => {
  it.each(["macgyver-1890", "macgyver-1253"] as const)("%s validates", (name) => {
    const world = parseWorld(fixture(name));
    expect(world.id).toBe(name);
  });
});

describe("parseWorld -- each fault is refused, naming what is wrong", () => {
  const base = () => copy(fixture("macgyver-1890"));

  it("a goal on a property nothing can move: not length, and not declared improvisable", () => {
    const w = copy(fixture("macgyver-1253"));
    const vase = w.items.find((i) => i.id === "vase")!;
    delete vase.properties!.leak.improvisable;
    expect(() => parseWorld(w)).toThrow(/goal: 'vase.leak' can never change/);
  });

  it("a goal on length is reachable without being improvisable (extend and cut move it)", () => {
    const w = base();
    const item = w.items.find((i) => i.properties?.length)!;
    w.goal = { all: [{ entity: item.id, property: "length", op: ">=", value: item.properties!.length.value + 1 }] };
    expect(() => parseWorld(w)).not.toThrow();
  });

  it("an unknown top-level field (strict shape, so a typo is not silently ignored)", () => {
    expect(() => parseWorld({ ...base(), solution: "x" })).toThrow(/solution/);
  });

  it("two entities sharing an id, across kinds", () => {
    const w = base();
    w.items[0].id = "bed_springs";
    expect(() => parseWorld(w)).toThrow(/duplicate id 'bed_springs'/);
  });

  it("an id that is not a lower-case token", () => {
    const w = base();
    w.items[0].id = "Bed Frame";
    expect(() => parseWorld(w)).toThrow(/id/);
  });

  it("an item placed at something that is not the person, the scene or a place", () => {
    const w = base();
    w.items[0].at = "torch";
    expect(() => parseWorld(w)).toThrow(/at 'torch'/);
  });

  it("a property key the engine layer reserves for itself", () => {
    for (const key of RESERVED_PROPERTY_KEYS) {
      const w = base();
      w.items[0].properties[key] = { value: 0, min: 0, max: 1, unit: "flag" };
      expect(() => parseWorld(w)).toThrow(new RegExp(`reserved`));
    }
  });

  it("a value outside its own bounds, or bounds that are not ordered", () => {
    const w = base();
    w.items[2].properties.length.value = 99;
    expect(() => parseWorld(w)).toThrow(/outside \[0, 15\]/);
    const v = base();
    v.items[2].properties.length.min = 20;
    expect(() => parseWorld(v)).toThrow(/min/);
  });

  it("[property-range] a min that is not below its max, as a length with min = value = max (L11)", () => {
    const w = base();
    const len = w.items[2].properties.length;
    w.items[2].properties.length = { ...len, min: len.value, max: len.value };
    expect(() => parseWorld(w)).toThrow(/\[property-range\] .*min \d+ must be below max \d+/);
  });

  it("a flag that is not 0 or 1 on a 0..1 scale", () => {
    const w = base();
    w.items[6].properties.hollow = { value: 1, min: 0, max: 2, unit: "flag" };
    expect(() => parseWorld(w)).toThrow(/flag/);
  });

  it("a property with mechanic meaning declared in the wrong unit, or on the wrong kind of entity", () => {
    const w = base();
    w.items[2].properties.length.unit = "inches";
    expect(() => parseWorld(w)).toThrow(/'length' must be in cm/);
    const v = base();
    v.items[2].properties.distance = { value: 1, min: 0, max: 5, unit: "cm" };
    expect(() => parseWorld(v)).toThrow(/'distance' belongs to places/);
  });

  it("improvisable tiers whose caps are not strictly ascending, repeat a key, or use a key outside the closed set", () => {
    const w = copy(fixture("macgyver-1253"));
    w.items[0].properties.leak.improvisable = { tiers: [{ key: "moderate", cap: 5 }, { key: "minor", cap: 2 }] };
    expect(() => parseWorld(w)).toThrow(/ascending/);
    const v = copy(fixture("macgyver-1253"));
    v.items[0].properties.leak.improvisable = { tiers: [{ key: "huge" as "major", cap: 5 }] };
    expect(() => parseWorld(v)).toThrow(/huge/);
  });

  it("a tier cap wider than the property's whole range", () => {
    const w = copy(fixture("macgyver-1253"));
    w.items[0].properties.leak.improvisable = { tiers: [{ key: "minor", cap: 50 }] };
    expect(() => parseWorld(w)).toThrow(/cap 50/);
  });

  it("a goal naming something the world does not declare", () => {
    const w = base();
    w.goal = { all: [{ item: "key_card", at: "you" }] };
    expect(() => parseWorld(w)).toThrow(/key_card/);
    const v = copy(fixture("macgyver-1253"));
    v.goal = { all: [{ entity: "vase", property: "colour", op: "==", value: 1 }] };
    expect(() => parseWorld(v)).toThrow(/colour/);
  });

  it("a model-authored world that does not record the model id it was authored by (D3)", () => {
    const w = base();
    w.author = { kind: "model" } as World["author"];
    expect(() => parseWorld(w)).toThrow(/model/);
  });
});

describe("validator rules from the lessons ledger -- by id and structure, never by reading prose", () => {
  const base = () => copy(fixture("macgyver-1890"));

  it("every refusal and warning has a named rule, and the names say which", () => {
    expect(VALIDATOR_RULES).toMatchObject({
      "goal-reachable": { severity: "refuse" },
      "goal-not-already-met": { severity: "refuse" },
      "item-place-distinct-ids": { severity: "refuse" },
      "goal-exact-max": { severity: "warn" },
      "goal-exact-min": { severity: "warn" },
      "goal-judged-clauses": { severity: "warn" },
    });
  });

  it("goal-reachable: the refusal names its rule", () => {
    const w = copy(fixture("macgyver-1253"));
    delete w.items[0].properties.leak.improvisable;
    expect(() => parseWorld(w)).toThrow(/\[goal-reachable\]/);
  });

  it("item-place-distinct-ids: an item and a place sharing an id is refused as one thing declared twice", () => {
    const w = base();
    w.items[0].id = "bed_springs";
    expect(() => parseWorld(w)).toThrow(/\[item-place-distinct-ids\].*'bed_springs'/);
  });

  it("goal-not-already-met: a goal that holds in the world as loaded is refused", () => {
    const at = base();
    at.goal = { all: [{ item: "torch", at: "you" }] };
    expect(() => parseWorld(at)).toThrow(/\[goal-not-already-met\]/);
    const prop = copy(fixture("macgyver-1253"));
    prop.goal = { all: [{ entity: "vase", property: "leak", op: "<=", value: 10 }] };
    expect(() => parseWorld(prop)).toThrow(/\[goal-not-already-met\]/);
    const any = base();
    any.goal = { any: [{ item: "small_object", at: "you" }, { item: "torch", at: "you" }] };
    expect(() => parseWorld(any)).toThrow(/\[goal-not-already-met\]/);
  });

  it("goal-not-already-met: an 'all' goal with one clause not yet true is fine, and a join never starts true", () => {
    const w = base();
    w.goal = { all: [{ item: "torch", at: "you" }, { item: "small_object", at: "you" }] };
    expect(() => parseWorld(w)).not.toThrow();
    const j = base();
    j.goal = { all: [{ item: "pop_stick", joinedTo: "spoon" }] };
    expect(() => parseWorld(j)).not.toThrow();
  });

  it("goalHoldsAsLoaded agrees with the engine's own goal check on the fixtures and on a goal already met", () => {
    for (const name of ["macgyver-1890", "macgyver-1253"] as const) {
      const world = parseWorld(fixture(name));
      expect(goalHoldsAsLoaded(world)).toBe(goalStatus(loadWorld(world)).holds);
    }
    const met = base();
    met.goal = { all: [{ item: "torch", at: "you" }] };
    expect(goalHoldsAsLoaded(met)).toBe(true);
    expect(goalStatus(loadWorld(met)).holds).toBe(true);
  });
});

describe("worldWarnings -- non-fatal, for the validator report", () => {
  const vase = () => copy(fixture("macgyver-1253"));

  it("1890's fixture trips nothing; 1253's trips only goal-exact-min (leak down to exactly none, L8); a reachable threshold trips nothing", () => {
    expect(worldWarnings(parseWorld(fixture("macgyver-1890")))).toEqual([]);
    expect(worldWarnings(parseWorld(fixture("macgyver-1253"))).map((x) => x.rule)).toEqual(["goal-exact-min"]);
    const w = vase();
    w.goal = { all: [{ entity: "vase", property: "leak", op: "<=", value: 2 }] };
    expect(worldWarnings(parseWorld(w))).toEqual([]);
  });

  it("goal-exact-max: a goal that needs an improvisable value at its exact maximum ('==' or '>=' max)", () => {
    const w = vase();
    const leak = w.items[0].properties.leak;
    leak.value = 0;
    w.goal = { all: [{ entity: "vase", property: "leak", op: "==", value: 10 }] };
    expect(worldWarnings(parseWorld(w)).map((x) => [x.rule, x.where])).toEqual([["goal-exact-max", "goal: vase.leak == 10"]]);
    w.goal = { all: [{ entity: "vase", property: "leak", op: ">=", value: 10 }] };
    expect(worldWarnings(parseWorld(w)).map((x) => x.rule)).toEqual(["goal-exact-max"]);
    w.goal = { all: [{ entity: "vase", property: "leak", op: ">=", value: 8 }] };
    expect(worldWarnings(parseWorld(w))).toEqual([]);
  });

  it("goal-exact-min: a goal that needs an improvisable value brought down to its exact minimum ('==' or '<=' min) from above it", () => {
    const w = vase();
    const leak = w.items[0].properties.leak;
    leak.value = 6;
    w.goal = { all: [{ entity: "vase", property: "leak", op: "==", value: 0 }] };
    expect(worldWarnings(parseWorld(w)).map((x) => [x.rule, x.where])).toEqual([["goal-exact-min", "goal: vase.leak == 0"]]);
    w.goal = { all: [{ entity: "vase", property: "leak", op: "<=", value: 0 }] };
    expect(worldWarnings(parseWorld(w)).map((x) => x.rule)).toEqual(["goal-exact-min"]);
    w.goal = { all: [{ entity: "vase", property: "leak", op: "<=", value: 2 }] };
    expect(worldWarnings(parseWorld(w))).toEqual([]);
  });

  it("goal-exact-min: not a value that starts at its minimum and must stay there (a harm kept at none)", () => {
    const w = vase();
    w.items[0].properties.dryness = { value: 0, min: 0, max: 10, unit: "points", improvisable: { tiers: [{ key: "minor" as const, cap: 2 }] } };
    w.goal = { all: [{ entity: "vase", property: "leak", op: "<=", value: 2 }, { entity: "vase", property: "dryness", op: "==", value: 0 }] };
    expect(worldWarnings(parseWorld(w)).map((x) => x.rule)).not.toContain("goal-exact-min");
  });

  it("goal-exact-max: not on length, which a listed effect moves and code checks", () => {
    const w = copy(fixture("macgyver-1890"));
    const torch = w.items[2];
    expect(torch.id).toBe("torch");
    torch.properties.length.max = torch.properties.length.value + 10;
    w.goal = { all: [{ entity: "torch", property: "length", op: ">=", value: torch.properties.length.max }] };
    expect(worldWarnings(parseWorld(w))).toEqual([]);
  });

  it("goal-judged-clauses: two judged values on one entity, or more than two in all, in an 'all' goal", () => {
    const tiers = { tiers: [{ key: "minor" as const, cap: 2 }, { key: "moderate" as const, cap: 5 }] };
    const w = vase();
    w.items[0].properties.dryness = { value: 0, min: 0, max: 10, unit: "points", improvisable: tiers };
    w.goal = { all: [{ entity: "vase", property: "leak", op: "<=", value: 2 }, { entity: "vase", property: "dryness", op: ">=", value: 8 }] };
    expect(worldWarnings(parseWorld(w)).map((x) => [x.rule, x.where])).toEqual([["goal-judged-clauses", "goal: vase (2 judged values)"]]);

    const v = vase();
    for (const i of [1, 2]) v.items[i].properties.ready = { value: 0, min: 0, max: 10, unit: "points", improvisable: tiers };
    v.goal = {
      all: [
        { entity: "vase", property: "leak", op: "<=", value: 2 },
        { entity: v.items[1].id, property: "ready", op: ">=", value: 8 },
        { entity: v.items[2].id, property: "ready", op: ">=", value: 8 },
      ],
    };
    expect(worldWarnings(parseWorld(v)).map((x) => [x.rule, x.where])).toEqual([["goal-judged-clauses", "goal: 3 judged values in all"]]);

    // An 'any' goal is met by one of its clauses, so several judged values there split nothing.
    v.goal = { any: v.goal.all };
    expect(worldWarnings(parseWorld(v))).toEqual([]);
  });

  it("a warning never refuses: the world still parses", () => {
    const w = vase();
    w.items[0].properties.leak.value = 0;
    w.goal = { all: [{ entity: "vase", property: "leak", op: "==", value: 10 }] };
    expect(() => parseWorld(w)).not.toThrow();
  });
});
