import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld } from "../../world/load.js";
import { parseWorld, type World } from "../../world/schema.js";
import { itemOf, readState } from "../../world/state.js";
import { renderOutcome, renderState } from "../../observe/observe.js";
import { goalStatus } from "../../world/goal.js";
import { AUTHOR_BASE } from "../../author/prompt.js";
import { buildResolver, EFFECT_KEYS, EffectRefusal } from "../mechanics.js";

beforeAll(() => initializeSchema());

/** The 1259 tuning fixture (a lamp to stand up on a broken table) is not loaded here; a tuning-style fixture built
 *  on 1890's bedroom: a heavy shelf in the scene, a board and some cards to prop it with. */
function world(): World {
  const w = fixture("macgyver-1890");
  w.items.push(
    { id: "shelf", name: "the sagging shelf", description: "A sagging shelf.", at: "bedroom", properties: { length: { value: 100, min: 0, max: 100, unit: "cm" } } },
    { id: "board", name: "the board", description: "A board.", at: "you", properties: { length: { value: 90, min: 0, max: 90, unit: "cm" } } },
    { id: "cards", name: "the cards", description: "Some cards.", at: "you", properties: {} }
  );
  return parseWorld(w);
}
function setup(w: World = world()) {
  const loaded = loadWorld(w);
  const resolver = buildResolver(loaded);
  return { loaded, act: (m: string, p: Record<string, unknown>) => resolver.resolve({ gameId: loaded.gameId, mechanic: m, parameters: p }), state: () => readState(loaded) };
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

describe("prop: a thing stands under another and bears it up from below", () => {
  it("is the eighth listed effect", () => {
    expect(EFFECT_KEYS).toEqual(["attach", "detach", "bend", "cut", "extend", "move_to", "insert", "prop"]);
  });

  it("records the board under the shelf; the shelf stays where it is and does not move onto the board", () => {
    const { act, state } = setup();
    const shelfBefore = itemOf(state(), "shelf");
    act("prop", { target: "board", destination: "shelf" });
    const s = state();
    expect(itemOf(s, "board")).toMatchObject({ joinedTo: "shelf", join: "under", at: { kind: "scene", id: "bedroom" } });
    expect(itemOf(s, "shelf")).toMatchObject({ joinedTo: shelfBefore.joinedTo, at: shelfBefore.at });
    expect(renderState(s)).toContain("The board stands under the sagging shelf, holding it up.");
  });

  it("several props under one thing, in one step; the step's outcome groups them", () => {
    const { act, state } = setup();
    const before = state();
    act("prop", { targets: ["board", "cards"], destination: "shelf" });
    const text = renderState(state());
    expect(text).toContain("The board stands under the sagging shelf, holding it up.");
    expect(text).toContain("The cards stands under the sagging shelf, holding it up.");
    expect(renderOutcome({ kind: "listed", effect: "prop", params: { targets: ["board", "cards"], destination: "shelf" } }, before, state())).toBe("The board and the cards stand under the sagging shelf, holding it up.");
  });

  it("a prop of a prop is a chain: the cards shim the board that holds up the shelf", () => {
    const { act, state } = setup();
    act("prop", { target: "board", destination: "shelf" });
    act("prop", { target: "cards", destination: "board" });
    const text = renderState(state());
    expect(text).toContain("The cards stands under the board, holding it up."); // names carry no number
    expect(text).toContain("The board stands under the sagging shelf, holding it up.");
  });

  it("tying a prop to what it holds up keeps it a prop; propping it again changes nothing", () => {
    const { act, state } = setup();
    act("prop", { target: "board", destination: "shelf" });
    expect(act("attach", { target: "board", destination: "shelf" }).result).toMatchObject({ unchanged: ["board"] });
    expect(act("prop", { target: "board", destination: "shelf" }).result).toMatchObject({ unchanged: ["board"] });
    expect(itemOf(state(), "board").join).toBe("under");
  });

  it("moving the thing held up leaves its props standing where they are", () => {
    const { act, state } = setup();
    act("prop", { target: "board", destination: "shelf" });
    act("move_to", { target: "shelf", destination: "you" });
    const s = state();
    expect(itemOf(s, "shelf").at).toEqual({ kind: "person", id: "you" });
    expect(itemOf(s, "board")).toMatchObject({ joinedTo: null, join: null, at: { kind: "scene", id: "bedroom" } });
  });

  it("checks only what the world declares: reach, and no loop; the gap's height is not declared, so it is the review's to judge", () => {
    const { act } = setup();
    // the object lies 20 cm down among the springs; the 11 cm pop stick cannot reach it to prop it
    expect(refusal(() => act("prop", { target: "pop_stick", destination: "small_object" })).code).toBe("out-of-reach");
    act("attach", { target: "cards", destination: "board" });
    expect(refusal(() => act("prop", { target: "board", destination: "cards" })).code).toBe("would-loop");
  });

  it("a goal can state that one thing holds another up, and the author prompt offers it", () => {
    const w = world();
    w.goal = { all: [{ item: "board", joinedTo: "shelf", join: "under" }] };
    const { act, loaded } = setup(parseWorld(w));
    expect(goalStatus(loaded).holds).toBe(false);
    act("prop", { target: "board", destination: "shelf" });
    expect(goalStatus(loaded).holds).toBe(true);
    expect(AUTHOR_BASE).toContain('"join": "attached" | "inside" | "on" | "under"');
  });
});
