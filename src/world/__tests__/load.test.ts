import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { ConstraintViolationError, constraintsFor, initializeSchema, writeConstrainedValue } from "run-dmcp";
import { assertScratchDatabase } from "../scratchDb.js";
import { loadWorld } from "../load.js";
import { readState, itemOf } from "../state.js";
import { compileGoal, goalStatus } from "../goal.js";
import { parseWorld } from "../schema.js";
import { fixture } from "../__fixtures__/index.js";

beforeAll(() => initializeSchema());

describe("assertScratchDatabase -- root CLAUDE.md hard rule 2", () => {
  it("accepts :memory: and a file under a temp directory", () => {
    expect(() => assertScratchDatabase({ DMCP_DB_PATH: ":memory:" })).not.toThrow();
    expect(() => assertScratchDatabase({ DMCP_DB_PATH: "/tmp/scratch.db" })).not.toThrow();
    expect(() => assertScratchDatabase({ DMCP_DB_PATH: join(tmpdir(), "x.db") })).not.toThrow();
  });
  it("refuses the engine's default library and any other path", () => {
    expect(() => assertScratchDatabase({})).toThrow(/DMCP_DB_PATH/);
    expect(() => assertScratchDatabase({ DMCP_DB_PATH: "/Users/someone/games/campaign/data/games.db" })).toThrow(/scratch/);
    expect(() => assertScratchDatabase({ DMCP_DB_PATH: "/tmp/../Users/x.db" })).toThrow(/scratch/);
  });
});

describe("loadWorld -- a validated world becomes a run-dmcp game", () => {
  const world = parseWorld(fixture("macgyver-1890"));

  it("puts every item where the world says, read back from engine facts", () => {
    const loaded = loadWorld(world);
    const state = readState(loaded);
    expect(state.items.map((i) => i.id)).toEqual(world.items.map((i) => i.id));
    expect(itemOf(state, "small_object").at).toEqual({ kind: "place", id: "bed_springs" });
    expect(itemOf(state, "screwdriver").at).toEqual({ kind: "person", id: "you" });
    expect(itemOf(state, "bed_frame").at).toEqual({ kind: "scene", id: "bedroom" });
    expect(itemOf(state, "screwdriver").props.length).toMatchObject({ value: 22, min: 0, max: 22, unit: "cm" });
    expect(state.places[0].props.distance.value).toBe(20);
  });

  it("starts every item loose and as found, with a shape only where it is bendable", () => {
    const state = readState(loadWorld(world));
    for (const item of state.items) {
      expect(item.joinedTo).toBeNull();
      expect(item.join).toBeNull();
    }
    expect(itemOf(state, "chewing_gum").shape).toBe("as_found");
    expect(itemOf(state, "screwdriver").shape).toBeNull();
  });

  it("makes every declared value bounded and resolve_only: nothing but a resolution can change it", () => {
    const loaded = loadWorld(world);
    const length = itemOf(readState(loaded), "screwdriver").props.length;
    const kinds = constraintsFor(length.resourceId, "value").map((c) => c.kind).sort();
    expect(kinds).toEqual(["bounded", "resolve_only"]);
    expect(() => writeConstrainedValue({ entityId: length.resourceId, key: "value", mode: "set", value: 5 })).toThrow(ConstraintViolationError);
  });

  it("declares improvisable exactly where the world does, and nowhere else", () => {
    const state = readState(loadWorld(world));
    const improvisable = state.items.flatMap((i) =>
      Object.values(i.props)
        .filter((p) => constraintsFor(p.resourceId, "value").some((c) => c.kind === "improvisable"))
        .map((p) => `${i.id}.${p.key}`)
    );
    expect(improvisable).toEqual(["chewing_gum.sticky"]);
  });

  it("loads each call into a fresh game, so an attempt can start from the world as authored", () => {
    const a = loadWorld(world);
    const b = loadWorld(world);
    expect(a.gameId).not.toBe(b.gameId);
    expect(readState(b).items).toHaveLength(world.items.length);
  });
});

describe("the goal is a declared condition, evaluated by the engine over state", () => {
  it("compiles 'item at the person' to the item's owner fact, and does not hold at the start", () => {
    const loaded = loadWorld(parseWorld(fixture("macgyver-1890")));
    const rules = compileGoal(loaded, readState(loaded));
    const clause = rules.conditions[0].all?.[0] as { key: string; value: string };
    expect(clause.key).toBe("owner_id");
    expect(clause.value).toBe(loaded.personEntityId);
    expect(goalStatus(loaded).holds).toBe(false);
  });

  it("compiles a physical property comparison (a length) to that property's resource value", () => {
    const w = fixture("macgyver-1890");
    w.items.push({ id: "pole", name: "the telescoping pole", description: "A telescoping pole.", at: "you", properties: { length: { value: 30, min: 30, max: 90, unit: "cm" } } });
    w.goal = { all: [{ entity: "pole", property: "length", op: ">=", value: 60 }] };
    const status = goalStatus(loadWorld(parseWorld(w)));
    expect(status.holds).toBe(false);
    expect(status.rows[0].clauses[0]).toMatchObject({ key: "value", op: ">=", value: 60, observed: 30 });
  });

  it("compiles a judged clause (on an improvisable value) to its settlement, never to the running value", () => {
    const loaded = loadWorld(parseWorld(fixture("macgyver-1253")));
    const status = goalStatus(loaded);
    expect(status.holds).toBe(false);
    expect(status.rows[0].clauses[0]).toMatchObject({ entityId: loaded.settledResourceIds["vase.leak"], key: "value", op: "==", value: 1, observed: 0 });
  });
});
