import { beforeAll, describe, expect, it } from "vitest";
import { exportTimeline, initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { COMPANION_ID, loadWorld } from "../../world/load.js";
import { parseWorld } from "../../world/schema.js";
import { findEntity, itemOf, readState } from "../../world/state.js";
import { renderState } from "../../observe/observe.js";
import { resolveSafely } from "../../loop/run.js";
import { buildResolver } from "../mechanics.js";

beforeAll(() => initializeSchema());

/**
 * B1, who acted (plan 2026-10-31, D2): in together mode the companion has a body of its own -- a second person entity
 * loaded with the NPC, standing where it stands, with its own hands. Every resolution names who acted. A world loaded
 * without a companion is exactly as before.
 */
const W1890 = () => parseWorld(fixture("macgyver-1890"));

function together() {
  const loaded = loadWorld(W1890(), { companion: true });
  const resolver = buildResolver(loaded);
  return {
    loaded,
    act: (m: string, p: Record<string, unknown>) => resolver.resolve({ gameId: loaded.gameId, mechanic: m, parameters: p }),
    state: () => readState(loaded),
  };
}

describe("B1: the companion's body", () => {
  it("a world loaded without a companion has none, and its state and view are as before", () => {
    const loaded = loadWorld(W1890());
    expect(loaded.companionEntityId).toBeNull();
    expect(readState(loaded).companion).toBeNull();
    expect(renderState(readState(loaded))).not.toContain("companion");
  });

  it("loaded with a companion: a second person, standing in the scene with the NPC, holding nothing", () => {
    const { loaded, state } = together();
    const s = state();
    expect(loaded.companionEntityId).toEqual(expect.any(String));
    expect(loaded.locatorEntityIds[COMPANION_ID]).toBe(loaded.companionEntityId);
    expect(s.companion).toMatchObject({ id: COMPANION_ID, kind: "companion", entityId: loaded.companionEntityId });
    expect(findEntity(s, COMPANION_ID)).toBe(s.companion);
    expect(s.items.filter((i) => i.at.kind === "companion")).toEqual([]);
  });

  it("refuses a world that already uses the companion's id", () => {
    const w = fixture("macgyver-1890");
    w.items[0].id = COMPANION_ID;
    expect(() => loadWorld(parseWorld(w), { companion: true })).toThrow(/companion/);
  });

  it("handing a thing to the companion puts it in the companion's hands, and back to the NPC in the NPC's", () => {
    const { act, state } = together();
    act("move_to", { target: "screwdriver", destination: COMPANION_ID });
    expect(itemOf(state(), "screwdriver").at).toEqual({ kind: "companion", id: COMPANION_ID });
    act("move_to", { target: "screwdriver", destination: "you", actor: COMPANION_ID });
    expect(itemOf(state(), "screwdriver").at).toEqual({ kind: "person", id: "you" });
  });

  it("a thing in the companion's hands is at hand for the NPC: they stand together", () => {
    const { act, state } = together();
    act("move_to", { target: "chewing_gum", destination: COMPANION_ID });
    act("attach", { target: "chewing_gum", destination: "screwdriver" });
    expect(itemOf(state(), "chewing_gum")).toMatchObject({ joinedTo: "screwdriver", join: "attached" });
  });

  it("the companion's own hands: a held tool the companion inserts into a place stays in the companion's hands, reaching it", () => {
    const { act, state } = together();
    act("move_to", { target: "screwdriver", destination: COMPANION_ID });
    act("insert", { target: "screwdriver", destination: "bed_springs", actor: COMPANION_ID });
    expect(itemOf(state(), "screwdriver")).toMatchObject({ at: { kind: "companion", id: COMPANION_ID }, spansTo: "bed_springs" });
  });

  it("a thing lying at hand that the companion puts into a place by hand is picked up into the companion's hands, not the NPC's", () => {
    const { act, state } = together();
    act("move_to", { target: "screwdriver", destination: "bedroom" });
    act("insert", { target: "screwdriver", destination: "bed_springs", actor: COMPANION_ID });
    expect(itemOf(state(), "screwdriver")).toMatchObject({ at: { kind: "companion", id: COMPANION_ID }, spansTo: "bed_springs" });
  });

  it("acting on the companion as a target changes nothing and is not refused", () => {
    const { act, state } = together();
    const out = act("move_to", { target: COMPANION_ID, destination: "bedroom" });
    expect(out.result).toMatchObject({ unchanged: [COMPANION_ID] });
    expect(state().companion).not.toBeNull();
  });

  it("every resolution names who acted, by engine id: the NPC's, the companion's, and a refused act remembered as a failed attempt", () => {
    const { loaded } = together();
    const resolver = buildResolver(loaded);
    resolveSafely(loaded, resolver, "move_to", { target: "screwdriver", destination: "bedroom" }, "you");
    resolveSafely(loaded, resolver, "move_to", { target: "chewing_gum", destination: "bedroom", actor: COMPANION_ID }, COMPANION_ID);
    resolveSafely(loaded, resolver, "bend", { target: "screwdriver", shape: "hook", actor: COMPANION_ID }, COMPANION_ID);
    const causes = exportTimeline(loaded.gameId)
      .events.filter((e) => e.kind === "resolution.recorded")
      .map((e) => JSON.parse(e.causes ?? "{}") as { mechanic: string; actor?: string; result: { order: number } })
      .sort((a, b) => a.result.order - b.result.order); // resolutions that wrote nothing share a t, and tie on random ids (B2)
    expect(causes.map((c) => [c.mechanic, c.actor])).toEqual([
      ["move_to", loaded.personEntityId],
      ["move_to", loaded.companionEntityId],
      ["failed_attempt", loaded.companionEntityId],
    ]);
  });
});

describe("B1: what each of them sees", () => {
  it("the NPC sees the companion's hands as its companion's; the companion's view is the same world from the other body", () => {
    const { act, state } = together();
    act("move_to", { target: "screwdriver", destination: COMPANION_ID });
    const npcView = renderState(state());
    expect(npcView).toContain("Your companion is holding: the screwdriver.");
    expect(npcView).toMatch(/You are holding: (?!.*screwdriver)/);
    const companionView = renderState(state(), { viewer: "companion" });
    expect(companionView).toContain("You are holding: the screwdriver.");
    expect(companionView).toMatch(/Your companion is holding: .*the piece of chewing gum/);
  });

  it("a tool reaching from the companion's hands says so", () => {
    const { act, state } = together();
    act("move_to", { target: "screwdriver", destination: COMPANION_ID });
    act("insert", { target: "screwdriver", destination: "bed_springs", actor: COMPANION_ID });
    expect(renderState(state())).toContain("The screwdriver reaches from your companion's hands into the bed springs (20 cm).");
    expect(renderState(state(), { viewer: "companion" })).toContain("The screwdriver reaches from your hands into the bed springs (20 cm).");
  });
});
