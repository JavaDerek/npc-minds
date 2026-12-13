import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { replayWorld } from "../__fixtures__/replay.js";
import { buildResolver } from "../../effects/mechanics.js";
import { goalStatus } from "../goal.js";
import { loadWorld } from "../load.js";
import { goalHoldsAsLoaded, parseWorld, type World } from "../schema.js";

beforeAll(() => initializeSchema());

/**
 * The person stands in the scene, so a thing they hold is in the scene too (tuning 359, run 10: the cat came down
 * from the top shelf inside a backpack on the stick and ended in the person's hands; "the cat at the bookcase area",
 * the scene, failed on the cat's direct location). A goal "X at <the scene>" holds when X is at the scene or at the
 * person. Not the other way: "X at you" still needs it held; and a place beyond reach is never where held things are.
 */
function catOnly(): World {
  const w = replayWorld("2026-10-18-tuning-10", "359");
  return parseWorld({ ...w, goal: { all: [{ item: "cat", at: "bookcase_area" }] } });
}

describe("a thing the person holds is in the scene", () => {
  it("REPLAY 359: the cat brought down into your hands is at the scene", () => {
    const loaded = loadWorld(catOnly());
    expect(goalStatus(loaded).holds).toBe(false);
    buildResolver(loaded).resolve({ gameId: loaded.gameId, mechanic: "move_to", parameters: { target: "cat", destination: "you", instrument: "long_stick" } });
    expect(goalStatus(loaded).holds).toBe(true);
  });

  it("and put down on the scene's floor, it still is", () => {
    const loaded = loadWorld(catOnly());
    const r = buildResolver(loaded);
    r.resolve({ gameId: loaded.gameId, mechanic: "move_to", parameters: { target: "cat", destination: "you", instrument: "long_stick" } });
    r.resolve({ gameId: loaded.gameId, mechanic: "move_to", parameters: { target: "cat", destination: "bookcase_area" } });
    expect(goalStatus(loaded).holds).toBe(true);
  });

  it("the validator's own check agrees: a goal 'at the scene' whose thing starts held is already met", () => {
    const w = catOnly();
    const held = { ...w, items: w.items.map((i) => (i.id === "cat" ? { ...i, at: "you" } : i)) };
    expect(goalHoldsAsLoaded(held as World)).toBe(true);
    expect(() => parseWorld(held)).toThrow(/goal-not-already-met/);
  });
});
