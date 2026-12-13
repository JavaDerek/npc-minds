import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld } from "../../world/load.js";
import { parseWorld } from "../../world/schema.js";
import { readState } from "../../world/state.js";
import {
  PROCEDURE_QUESTION,
  ProcedureRefusal,
  buildSheet,
  listPrompt,
  mapPrompt,
  mergeBranches,
  parseMapping,
  parseOutcomes,
  parseWeights,
  pickBranch,
  procedureContext,
  replayTable,
  rollD100,
  runProcedure,
  weighPrompt,
  type ProcedureContext,
} from "../procedure.js";
import type { RefereeModel } from "../transport.js";

beforeAll(() => initializeSchema());

/**
 * Build step 1 of docs/DESIGN-2026-11-01-REFEREE-PROCEDURE.md: list, map, merge, validate, weigh, roll, as pure functions over
 * a scripted model. Not wired into the loop. Effects are settled before the roll, so a branch the world can't do never gets odds.
 */
const STEP = "I chew the stale gum until it is soft and sticky.";
const context = (): ProcedureContext => {
  const world = parseWorld(fixture("macgyver-1890"));
  const loaded = loadWorld(world);
  return procedureContext({ world, state: readState(loaded), step: STEP, earlier: ["I picked up the gum."], destructible: ["chewing_gum"] });
};
const OUTCOMES = [
  { id: "o1", text: "It softens" },
  { id: "o2", text: "It softens a little" },
  { id: "o3", text: "It crumbles" },
  { id: "o4", text: "Nothing happens" },
];
const KEYS = ["intended", "nothing", "gone:chewing_gum"];

/** Answers each of the procedure's calls in order, and records every prompt it was sent. */
function scripted(replies: string[]): { model: RefereeModel; prompts: string[] } {
  const prompts: string[] = [];
  let i = 0;
  return {
    prompts,
    model: async ({ prompt }) => {
      prompts.push(prompt);
      if (i >= replies.length) throw new Error(`no scripted reply for call ${i + 1}`);
      return { text: replies[i++], meta: {} };
    },
  };
}
const HAPPY = [
  "1. It softens. 2. It softens a little. 3. It crumbles. 4. Nothing happens.",
  JSON.stringify(OUTCOMES.map((o) => o.text)),
  JSON.stringify([
    { id: "o1", change: "intended" },
    { id: "o2", change: "intended" },
    { id: "o3", change: "gone:chewing_gum" },
    { id: "o4", change: "nothing" },
  ]),
  JSON.stringify([
    { id: "b1", percent: 70 },
    { id: "b2", percent: 10 },
    { id: "b3", percent: 20 },
  ]),
];
const allow = (change: string) => ({ ok: true as const, effect: { change } });

describe("the prompts", () => {
  it("gives the list, map and weigh prompts the same state, and never the NPC's plan", () => {
    const ctx = context();
    const prompts = [listPrompt(ctx), mapPrompt(ctx, OUTCOMES, buildSheet(ctx)), weighPrompt(ctx, mergeBranches(OUTCOMES, { o1: "intended", o2: "intended", o3: "nothing", o4: "nothing" }))];
    for (const p of prompts) {
      expect(p).toContain(ctx.stateText);
      expect(p).toContain(STEP);
      expect(p).not.toContain("PLAN");
    }
    expect(listPrompt(ctx)).toContain(PROCEDURE_QUESTION);
    expect(PROCEDURE_QUESTION).toContain("average knowledge");
    expect(listPrompt(ctx)).toContain("I picked up the gum.");
  });

  it("offers only the sheet's closed keys, and `gone` only for what the caller says can go", () => {
    const keys = buildSheet(context()).map((s) => s.key);
    expect(keys).toContain("intended");
    expect(keys).toContain("nothing");
    expect(keys).toContain("gone:chewing_gum");
    expect(keys.filter((k) => k.startsWith("gone:"))).toEqual(["gone:chewing_gum"]);
    expect(keys.some((k) => k.startsWith("raise:") && k.includes("."))).toBe(true);
    expect(buildSheet(context()).find((s) => s.key === "intended")?.meaning).toContain("even if imperfectly");
  });
});

describe("reading replies", () => {
  it("gives outcomes stable ids in order", () => {
    expect(parseOutcomes(JSON.stringify(["a", "b", "c"]))).toEqual([
      { id: "o1", text: "a" },
      { id: "o2", text: "b" },
      { id: "o3", text: "c" },
    ]);
  });

  it("refuses an outcome list that is not three to five usable entries", () => {
    expect(() => parseOutcomes("no list here")).toThrow(ProcedureRefusal);
    expect(() => parseOutcomes(JSON.stringify(["only"]))).toThrow(ProcedureRefusal);
    expect(() => parseOutcomes(JSON.stringify(["a", "b", "c", "d", "e", "f", "g"]))).toThrow(ProcedureRefusal);
    expect(() => parseOutcomes(JSON.stringify(["a", "", "c"]))).toThrow(ProcedureRefusal);
  });

  it("joins a mapping by id, so a reordered reply cannot misassign", () => {
    const reply = JSON.stringify([
      { id: "o4", change: "nothing" },
      { id: "o3", change: "gone:chewing_gum" },
      { id: "o2", change: "intended" },
      { id: "o1", change: "intended" },
    ]);
    expect(parseMapping(reply, OUTCOMES, KEYS)).toEqual({ o1: "intended", o2: "intended", o3: "gone:chewing_gum", o4: "nothing" });
  });

  it("refuses a mapping with a key off the sheet, a missing outcome or an unknown id", () => {
    const good = OUTCOMES.map((o) => ({ id: o.id, change: "nothing" }));
    expect(() => parseMapping(JSON.stringify(good.map((g, i) => (i ? g : { ...g, change: "gone:the_moon" }))), OUTCOMES, KEYS)).toThrow(/off-sheet/);
    expect(() => parseMapping(JSON.stringify(good.slice(1)), OUTCOMES, KEYS)).toThrow(/unmapped/);
    expect(() => parseMapping(JSON.stringify([...good, { id: "o9", change: "nothing" }]), OUTCOMES, KEYS)).toThrow(/unknown/);
  });

  it("merges outcomes with one effect into one branch, in first-seen order", () => {
    const branches = mergeBranches(OUTCOMES, { o1: "intended", o2: "intended", o3: "gone:chewing_gum", o4: "nothing" });
    expect(branches.map((b) => [b.id, b.change, b.outcomeIds])).toEqual([
      ["b1", "intended", ["o1", "o2"]],
      ["b2", "gone:chewing_gum", ["o3"]],
      ["b3", "nothing", ["o4"]],
    ]);
  });

  it("scales weights to 100, joined by id, and refuses bad ones", () => {
    const branches = mergeBranches(OUTCOMES, { o1: "intended", o2: "intended", o3: "nothing", o4: "nothing" });
    expect(parseWeights(JSON.stringify([{ id: "b2", percent: 10 }, { id: "b1", percent: 30 }]), branches)).toEqual({ b1: 75, b2: 25 });
    expect(() => parseWeights(JSON.stringify([{ id: "b1", percent: 100 }]), branches)).toThrow(/unweighed/);
    expect(() => parseWeights(JSON.stringify([{ id: "b1", percent: -5 }, { id: "b2", percent: 105 }]), branches)).toThrow(/percent/);
    expect(() => parseWeights(JSON.stringify([{ id: "b1", percent: 0 }, { id: "b2", percent: 0 }]), branches)).toThrow(/percent/);
    expect(() => parseWeights(JSON.stringify([{ id: "b1", percent: "lots" }, { id: "b2", percent: 5 }]), branches)).toThrow(/percent/);
  });
});

describe("the roll", () => {
  it("is a pure function of its seed and step", () => {
    expect(rollD100("s", 1)).toBe(rollD100("s", 1));
    expect(rollD100("s", 1)).not.toBe(rollD100("s", 2));
    expect(rollD100("s", 1)).not.toBe(rollD100("t", 1));
  });

  it("stays in range and spreads evenly", () => {
    const rolls = Array.from({ length: 4000 }, (_, i) => rollD100("spread", i));
    expect(Math.min(...rolls)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...rolls)).toBeLessThan(100);
    expect(rolls.filter((r) => r < 25).length / rolls.length).toBeGreaterThan(0.22);
    expect(rolls.filter((r) => r < 25).length / rolls.length).toBeLessThan(0.28);
  });

  it("lands by cumulative odds, at each edge", () => {
    const branches = [
      { id: "b1", percent: 70 },
      { id: "b2", percent: 10 },
      { id: "b3", percent: 20 },
    ];
    expect(pickBranch(branches, 0)).toBe("b1");
    expect(pickBranch(branches, 69.99)).toBe("b1");
    expect(pickBranch(branches, 70)).toBe("b2");
    expect(pickBranch(branches, 79.99)).toBe("b2");
    expect(pickBranch(branches, 99.99)).toBe("b3");
  });
});

describe("the whole procedure", () => {
  it("asks list, labels, map, weigh in that order and records the whole table", async () => {
    const { model, prompts } = scripted(HAPPY);
    const table = await runProcedure({ model, context: context(), seed: "seed", stepIndex: 3, validate: allow });
    expect(prompts).toHaveLength(4);
    expect(prompts[0]).toContain(PROCEDURE_QUESTION);
    expect(prompts[2]).toContain("gone:chewing_gum");
    expect(prompts[3]).toContain("It softens; or It softens a little");
    expect(table.branches.map((b) => [b.change, b.percent])).toEqual([
      ["intended", 70],
      ["gone:chewing_gum", 10],
      ["nothing", 20],
    ]);
    expect(table.roll).toBe(rollD100("seed", 3));
    expect(table.chosen).toBe(pickBranch(table.branches, table.roll as number));
    expect(JSON.parse(JSON.stringify(table))).toEqual(table);
  });

  it("settles effects before weighing: a branch the world refuses gets no odds and cannot be rolled", async () => {
    const replies = [...HAPPY.slice(0, 3), JSON.stringify([{ id: "b2", percent: 40 }, { id: "b3", percent: 60 }])];
    const { model, prompts } = scripted(replies);
    const table = await runProcedure({
      model,
      context: context(),
      seed: "seed",
      stepIndex: 1,
      validate: (change) => (change === "intended" ? { ok: false, reason: "out-of-reach" } : allow(change)),
    });
    expect(prompts[3]).not.toContain("It softens");
    expect(table.branches.map((b) => b.id)).toEqual(["b2", "b3"]);
    expect(table.rejected).toEqual([{ id: "b1", change: "intended", labels: ["It softens", "It softens a little"], reason: "out-of-reach" }]);
    expect(["b2", "b3"]).toContain(table.chosen);
  });

  it("needs no odds and no roll when one branch is left", async () => {
    const replies = [HAPPY[0], HAPPY[1], JSON.stringify(OUTCOMES.map((o) => ({ id: o.id, change: "intended" })))];
    const { model, prompts } = scripted(replies);
    const table = await runProcedure({ model, context: context(), seed: "seed", stepIndex: 1, validate: allow });
    expect(prompts).toHaveLength(3);
    expect(table.roll).toBeNull();
    expect(table.chosen).toBe("b1");
    expect(table.branches[0].percent).toBe(100);
  });

  it("refuses when the world can do none of the branches", async () => {
    const { model } = scripted(HAPPY.slice(0, 3));
    await expect(runProcedure({ model, context: context(), seed: "seed", stepIndex: 1, validate: () => ({ ok: false, reason: "no" }) })).rejects.toThrow(/no-branch/);
  });

  it("lets a model that fails to deliver throw, so it is never read as a ruling", async () => {
    const model: RefereeModel = async () => {
      throw new Error("transport down");
    };
    await expect(runProcedure({ model, context: context(), seed: "seed", stepIndex: 1, validate: allow })).rejects.toThrow("transport down");
  });
});

describe("replay", () => {
  it("returns the chosen branch and its stored effect with no model at all", async () => {
    const { model } = scripted(HAPPY);
    const table = await runProcedure({ model, context: context(), seed: "seed", stepIndex: 3, validate: allow });
    const chosen = replayTable(JSON.parse(JSON.stringify(table)));
    expect(chosen.id).toBe(table.chosen);
    expect(chosen.effect).toEqual({ change: chosen.change });
  });

  it("refuses a table whose roll or chosen branch does not follow from its own record", async () => {
    const { model } = scripted(HAPPY);
    const table = await runProcedure({ model, context: context(), seed: "seed", stepIndex: 3, validate: allow });
    expect(() => replayTable({ ...table, seed: "other" })).toThrow(/does not follow/);
    expect(() => replayTable({ ...table, chosen: table.branches.find((b) => b.id !== table.chosen)?.id as string })).toThrow(/does not follow/);
  });
});
