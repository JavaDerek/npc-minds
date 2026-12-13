import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld } from "../../world/load.js";
import { parseWorld } from "../../world/schema.js";
import { itemOf, readState } from "../../world/state.js";
import { buildResolver, climbJoins, EffectRefusal, gatherJoins } from "../mechanics.js";

beforeAll(() => initializeSchema());

/** A synthetic join graph: id -> parent id. */
const graph = (links: Record<string, string | null>) => {
  const nodes = Object.keys(links).map((id) => ({ id }));
  const byId = (id: string) => nodes.find((n) => n.id === id)!;
  return {
    node: byId,
    up: (n: { id: string }) => (links[n.id] ? byId(links[n.id] as string) : undefined),
    down: (n: { id: string }) => nodes.filter((c) => links[c.id] === n.id),
  };
};
const refusal = (fn: () => unknown): EffectRefusal => {
  try {
    fn();
  } catch (e) {
    if (e instanceof EffectRefusal) return e;
    throw e;
  }
  throw new Error("expected a refusal");
};

describe("GUARD: walking the joins never spins (tuning 1204 hung at 100% CPU for 25 minutes on a join loop)", () => {
  it("climbing a chain returns its top", () => {
    const g = graph({ a: "b", b: "c", c: null });
    expect(climbJoins(g.node("a"), g.up).id).toBe("c");
  });

  it("climbing a loop is refused would-loop, not an endless walk", () => {
    const g = graph({ a: "b", b: "c", c: "a" });
    expect(refusal(() => climbJoins(g.node("a"), g.up)).code).toBe("would-loop");
  });

  it("gathering a tree returns every member once", () => {
    const g = graph({ r: null, a: "r", b: "r", c: "a" });
    expect(gatherJoins(g.node("r"), g.down).map((n) => n.id).sort()).toEqual(["a", "b", "c", "r"]);
  });

  it("gathering a loop is refused would-loop", () => {
    const g = graph({ a: "c", b: "a", c: "b" });
    expect(refusal(() => gatherJoins(g.node("a"), g.down)).code).toBe("would-loop");
  });
});

describe("prop with several targets, one resting on another (same shape as the 1204 attach bug)", () => {
  it("the one carried along is not propped a second time: it stays where it rests", () => {
    const loaded = loadWorld(parseWorld(fixture("macgyver-1890")));
    const resolver = buildResolver(loaded);
    const act = (m: string, p: Record<string, unknown>) => resolver.resolve({ gameId: loaded.gameId, mechanic: m, parameters: p });
    act("move_to", { target: "torch", destination: "bedroom" });
    act("move_to", { target: "spoon", destination: "torch" });
    act("prop", { target: "torch", targets: ["torch", "spoon"], destination: "bed_frame" });
    const s = readState(loaded);
    expect(itemOf(s, "torch")).toMatchObject({ joinedTo: "bed_frame", join: "under" });
    expect(itemOf(s, "spoon")).toMatchObject({ joinedTo: "torch", join: "on" });
  });
});
