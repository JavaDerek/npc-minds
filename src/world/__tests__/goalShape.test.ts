import { describe, expect, it } from "vitest";
import { fixture } from "../__fixtures__/index.js";
import { parseWorld } from "../schema.js";

/** The lab, 2026-11-02: an author told only "goal: Invalid input" repeated the same goal three times. */
describe("a goal the schema can't express says which forms it can", () => {
  const withGoal = (goal: unknown) => ({ ...(JSON.parse(JSON.stringify(fixture("macgyver-1890"))) as object), goal });
  it("names the three forms of clause, and that the person can't be placed", () => {
    expect(() => parseWorld(withGoal({ any: [{ entity: "you", at: "the_moon" }] }))).toThrow(/\{item, at\}.*\{entity, property, op, value\}.*\{item, joinedTo/);
    expect(() => parseWorld(withGoal({ any: [{ entity: "you", at: "the_moon" }] }))).toThrow(/person.*improvisable value/);
  });
  it("leaves other refusals as they were", () => {
    expect(() => parseWorld({ ...withGoal({ all: [{ item: "small_object", at: "you" }] }), scene: 3 })).toThrow(/^world: scene/);
  });
});

/** L17 (2026-11-02): Gemma as author wrote goals that place the person, {entity:"you", at} or {item:"you", at}. */
describe("L17: a goal never places the person", () => {
  const base = () => JSON.parse(JSON.stringify(fixture("macgyver-1890"))) as { person: { id: string } };
  const withGoal = (goal: unknown) => ({ ...base(), goal });
  const personId = base().person.id;
  it.each([
    ["an {entity, at} clause", { entity: "you", at: "the_moon" }],
    ["an {item, at} clause naming the person", { item: personId, at: "the_moon" }],
    ["an {entity, at} clause naming the person", { entity: personId, at: "the_moon" }],
  ])("refuses %s under the named rule", (_n, clause) => {
    expect(() => parseWorld(withGoal({ all: [clause] }))).toThrow(/\[goal-places-person\]/);
    expect(() => parseWorld(withGoal({ any: [clause] }))).toThrow(/improvisable value on something in the world/);
  });
  it("leaves an item placed at the person alone", () => {
    expect(() => parseWorld(withGoal({ all: [{ item: "small_object", at: personId }] }))).not.toThrow(/goal-places-person/);
  });
  it("is a rule of the ledger", async () => {
    const { AUTHORING_LESSONS } = await import("../../author/lessons.js");
    const l17 = AUTHORING_LESSONS.lessons.find((l) => l.id === "L17");
    expect(l17?.enforcement.some((e) => e.kind === "validator" && e.rule === "goal-places-person")).toBe(true);
  });
});
