import { describe, expect, it } from "vitest";
import { fixture } from "../../world/__fixtures__/index.js";
import { AUTHOR_PROMPT_VERSION, AUTHOR_SYSTEM, buildAuthorMessages } from "../prompt.js";
import { authorWorld } from "../author.js";
import { scriptedAuthorModel } from "../scripted.js";

const problem = { dataset: "MacGyver", problemId: "1890", problemText: fixture("macgyver-1890").source.problemText };

/** The fixture's body: what an author model is asked to write. */
function body() {
  const { scene, person, places, items, goal } = fixture("macgyver-1890");
  return { scene, person, places, items, goal };
}

describe("the author prompt -- problem text in, world body out, nothing else in", () => {
  it("is built from the problem text alone: two problems differ only by their text", () => {
    const a = buildAuthorMessages("Problem A text.");
    const b = buildAuthorMessages("Problem B text.");
    expect(a[0]).toEqual(b[0]);
    expect(a[1].content.replace("Problem A text.", "")).toBe(b[1].content.replace("Problem B text.", ""));
    expect(a[0].content).toBe(AUTHOR_SYSTEM);
  });

  it("carries the rules that keep a world from leaking or distorting its answer", () => {
    expect(AUTHOR_SYSTEM).toContain("from the problem text only");
    expect(AUTHOR_SYSTEM).toContain("Never write a solution");
    expect(AUTHOR_SYSTEM).toContain("surfaces");
    expect(AUTHOR_SYSTEM).toContain("improvisable");
    expect(AUTHOR_PROMPT_VERSION).toMatch(/^draft/);
  });
});

describe("authorWorld -- validate, then stamp provenance in code", () => {
  it("wraps the model's body with the problem text, the pinned model id and the prompt version, and validates it", async () => {
    const world = await authorWorld({ model: scriptedAuthorModel([JSON.stringify(body())]), modelId: "openai-model-id-pinned", problem, now: () => "2026-10-16T00:00:00Z" });
    expect(world.source).toEqual(problem);
    expect(world.author).toEqual({ kind: "model", model: "openai-model-id-pinned", promptVersion: AUTHOR_PROMPT_VERSION, at: "2026-10-16T00:00:00Z" });
    expect(world.id).toBe("macgyver-1890");
    expect(world.items.map((i) => i.id)).toContain("small_object");
  });

  it("ignores any provenance the model wrote, and finds the JSON inside a fenced reply", async () => {
    const reply = "```json\n" + JSON.stringify({ ...body(), author: { kind: "hand" }, source: { problemText: "something else" } }) + "\n```";
    const world = await authorWorld({ model: scriptedAuthorModel([reply]), modelId: "m", problem });
    expect(world.source.problemText).toBe(problem.problemText);
    expect(world.author).toMatchObject({ kind: "model", model: "m" });
  });

  it("refuses a reply that is not a valid world, naming the fault", async () => {
    const bad = { ...body(), goal: { all: [{ item: "key_card", at: "you" }] } };
    await expect(authorWorld({ model: scriptedAuthorModel([JSON.stringify(bad)]), modelId: "m", problem })).rejects.toThrow(/key_card/);
    await expect(authorWorld({ model: scriptedAuthorModel(["no json here"]), modelId: "m", problem })).rejects.toThrow(/JSON/);
  });

  it("refuses an author with no pinned model id (D3)", async () => {
    await expect(authorWorld({ model: scriptedAuthorModel([JSON.stringify(body())]), modelId: "", problem })).rejects.toThrow(/model id/);
  });
});

describe("a re-author request cites ledger lessons by id, and takes no free text", () => {
  it("is the same system prompt and problem, plus each broken lesson's own ledger line", () => {
    const again = buildAuthorMessages("Problem A text.", [{ lesson: "L2" }, { lesson: "L12", quote: "closed" }]);
    const first = buildAuthorMessages("Problem A text.");
    expect(again[0]).toEqual(first[0]);
    expect(again[1].content).toContain("PROBLEM:\nProblem A text.");
    expect(again[1].content).toContain("[L2] declare one thing once:");
    expect(again[1].content).toContain("[L12] conditions are values, on every thing that has one:");
    expect(again[1].content.trimEnd().endsWith("Reply with the JSON object only.")).toBe(true);
  });
  it("shows the words of the earlier world that broke a lesson, when the audit quoted them", () => {
    const content = buildAuthorMessages("p", [{ lesson: "L12", quote: "the closed door" }, { lesson: "L2" }])[1].content;
    expect(content).toContain('"the closed door"');
    expect(content.split("\n").filter((l) => l.includes("the closed door"))).toHaveLength(1);
    expect(content).toMatch(/L12[\s\S]*"the closed door"[\s\S]*\[L2\]/);
  });
  it("refuses an id that is not in the ledger, a repeated id, and an empty list", () => {
    expect(() => buildAuthorMessages("p", [{ lesson: "L99" }])).toThrow(/ledger/);
    expect(() => buildAuthorMessages("p", [{ lesson: "L2" }, { lesson: "L2" }])).toThrow(/twice/);
    expect(() => buildAuthorMessages("p", [])).toThrow(/cite at least one/);
  });
  it("with no lessons, the messages are exactly what they were", () => {
    expect(buildAuthorMessages("p", undefined)).toEqual(buildAuthorMessages("p"));
  });
});
