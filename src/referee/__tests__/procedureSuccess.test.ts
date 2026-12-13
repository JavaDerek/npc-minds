import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { buildResolver } from "../../effects/mechanics.js";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld } from "../../world/load.js";
import { parseWorld, type World } from "../../world/schema.js";
import { readState } from "../../world/state.js";
import { procedureContext, runProcedure } from "../procedure.js";
import { applyEffect, settleChange, type SettledEffect } from "../procedureEffects.js";
import { firstJsonArray, type RefereeModel } from "../transport.js";

beforeAll(() => initializeSchema());

/**
 * Build step 3 of docs/DESIGN-2026-11-01-REFEREE-PROCEDURE.md, D1: what "the act happens" does, settled before the roll. The ruling
 * alone, then only the keys that ruling needs, each cited from the step's own words through the engine's reader, then checked
 * against the world with nothing written. An effect the world refuses can't enter the table: rules beat dice.
 */
const STEP = "I press the gum onto the stick firmly.";
type Answers = Record<string, string | [string, number, number]>;
/** Answers only the questions a prompt asks, in the reader's own format. A plain string cites the step's first word. */
function reply(prompt: string, answers: Answers): string {
  const asked = prompt.split("QUESTIONS:")[1].split("\n").flatMap((l) => (l.startsWith('- id "') ? [l.slice(6, l.indexOf('"', 6))] : []));
  return JSON.stringify(
    asked.flatMap((id) => {
      const a = answers[id] ?? "none";
      const [key, from, to] = Array.isArray(a) ? a : [a, 1, 1];
      return [{ questionId: id, answerKey: key, citation: { sourceId: "step", from, to } }];
    })
  );
}
function scripted(stages: Answers[]): { model: RefereeModel; prompts: string[] } {
  const prompts: string[] = [];
  let i = 0;
  return {
    prompts,
    model: async ({ prompt }) => {
      prompts.push(prompt);
      const stage = stages[i++];
      if (!stage) throw new Error(`no scripted stage for call ${i}`);
      return { text: reply(prompt, stage), meta: {} };
    },
  };
}
function sized(): World {
  const w = JSON.parse(JSON.stringify(fixture("macgyver-1890"))) as { items: { id: string; properties: Record<string, unknown> }[] };
  (w.items.find((i) => i.id === "chewing_gum") as { properties: Record<string, unknown> }).properties.sticky = { value: 2, min: 0, max: 10, unit: "points", improvisable: { tiers: [{ key: "minor", cap: 3 }, { key: "moderate", cap: 6 }] } };
  return parseWorld(w);
}
function setup(world: World = sized()) {
  const loaded = loadWorld(world);
  const state = readState(loaded);
  return { world, loaded, resolver: buildResolver(loaded), state, context: procedureContext({ world, state, step: STEP, earlier: [], destructible: ["pop_stick"] }) };
}
const settle = (s: ReturnType<typeof setup>, model: RefereeModel) => settleChange("intended", { model, context: s.context, loaded: s.loaded, state: readState(s.loaded), world: s.world });
const ATTACH: Answers = { target: ["chewing_gum", 4, 4], destination: ["pop_stick", 7, 7] };

describe("asking what success does", () => {
  it("asks the ruling alone first, with no way to rule that it fails, and tells the model to assume it works", async () => {
    const s = setup();
    const { model, prompts } = scripted([{ ruling: ["attach", 2, 2] }, ATTACH]);
    await settle(s, model);
    expect(prompts[0]).toContain('id "ruling"');
    expect(prompts[0]).not.toContain('id "target"');
    expect(prompts[0]).not.toContain("fails");
    expect(prompts[0]).toContain("Assume");
    expect(prompts[0]).toContain(s.context.stateText);
  });

  it("then asks only the keys that ruling needs", async () => {
    const s = setup();
    const { model, prompts } = scripted([{ ruling: ["attach", 2, 2] }, ATTACH]);
    await settle(s, model);
    expect(prompts).toHaveLength(2);
    for (const id of ["target", "destination", "instrument"]) expect(prompts[1]).toContain(`id "${id}"`);
    for (const id of ["ruling", "tier", "shape", "pieces", "why", "consequence"]) expect(prompts[1]).not.toContain(`id "${id}"`);
    expect(prompts[1]).toContain("The act does this: attach");
  });

  it("settles a listed effect, cited, ready to apply, and writes nothing while settling", async () => {
    const s = setup();
    const before = JSON.stringify(readState(s.loaded));
    const v = await settle(s, scripted([{ ruling: ["attach", 2, 2] }, ATTACH]).model);
    expect(v.ok).toBe(true);
    expect(JSON.stringify(readState(s.loaded))).toBe(before);
    const effect = (v as { effect: Extract<SettledEffect, { kind: "listed" }> }).effect;
    expect(effect.kind).toBe("listed");
    expect(effect.ruling).toMatchObject({ ruling: "attach", target: "chewing_gum", destination: "pop_stick" });
    expect(effect.ruling.citations.target).toBe("gum");
    expect(JSON.parse(JSON.stringify(effect))).toEqual(effect);
    const { outcome: out } = await applyEffect(effect, { world: s.world, loaded: s.loaded, resolver: s.resolver, step: STEP });
    expect(out).toMatchObject({ kind: "listed", effect: "attach" });
    expect(readState(s.loaded).items.find((i) => i.id === "chewing_gum")?.joinedTo).toBe("pop_stick");
  });

  it("rejects an effect the world refuses, without writing, so it can't be rolled", async () => {
    const s = setup();
    const before = JSON.stringify(readState(s.loaded));
    const v = await settle(s, scripted([{ ruling: ["bend", 2, 2] }, { target: ["screwdriver", 7, 7], shape: ["hook", 7, 7] }]).model);
    expect(v).toEqual({ ok: false, reason: "refused:not-bendable" });
    expect(JSON.stringify(readState(s.loaded))).toBe(before);
  });

  it("offers no way out on a key the ruling needs, and rejects a reply that leaves one unanswered", async () => {
    const s = setup();
    const { model, prompts } = scripted([{ ruling: ["attach", 2, 2] }, { target: ["chewing_gum", 4, 4] }]);
    expect(await settle(s, model)).toEqual({ ok: false, reason: "no-answer:destination" });
    const asked = (id: string) => (prompts[1].split(`id "${id}"`)[1] as string).split("\n")[0];
    for (const id of ["target", "destination"]) {
      expect(asked(id)).not.toMatch(/, none\.$/);
      expect(asked(id)).not.toContain("does not apply");
    }
    expect(asked("instrument")).toMatch(/, none\.$/);
  });

  it("makes a cut say how much, and shapes and values likewise", async () => {
    const s = setup();
    const { model, prompts } = scripted([{ ruling: ["cut", 2, 2] }, { target: ["pop_stick", 7, 7], degree: ["half", 7, 7] }]);
    await settle(s, model);
    expect((prompts[1].split('id "degree"')[1] as string).split("\n")[0]).not.toMatch(/, none\.$/);
  });

  it("says in the ruling question which values this world measures", async () => {
    const s = setup();
    const { model, prompts } = scripted([{ ruling: ["flavour", 2, 2] }]);
    await settle(s, model);
    expect(prompts[0]).toContain("improvise: it does none of the above, and changes one of the values this world measures: chewing_gum.sticky.");
  });

  it("offers no improvise in a world that measures nothing it could move", async () => {
    const s = setup(parseWorld(fixture("macgyver-1890")));
    const { model, prompts } = scripted([{ ruling: ["flavour", 2, 2] }]);
    await settleChange("intended", { model, context: { ...s.context, values: [] }, loaded: s.loaded, state: readState(s.loaded), world: s.world });
    expect(prompts[0]).not.toContain("improvise");
  });

  it("rejects a ruling whose citation does not check out, and never reads it as flavour", async () => {
    const s = setup();
    const model: RefereeModel = async ({ prompt }) => ({ text: reply(prompt, {}).replace('"answerKey":"none"', '"answerKey":"attach"').replace('"from":1,"to":1', '"from":999,"to":999'), meta: {} });
    const v = await settle(s, model);
    expect(v).toEqual({ ok: false, reason: "no-ruling" });
  });

  it("settles flavour as nothing changing, with no second question", async () => {
    const s = setup();
    const { model, prompts } = scripted([{ ruling: ["flavour", 2, 2] }]);
    expect(await settle(s, model)).toEqual({ ok: true, effect: { kind: "flavour" } });
    expect(prompts).toHaveLength(1);
  });

  it("settles improvise through a value, a direction and the same size question as any other change", async () => {
    const s = setup();
    const answerSize: RefereeModel = async ({ prompt }) => ({ text: JSON.stringify({ tier: "minor" }), meta: { prompt } });
    let call = 0;
    const stages = scripted([{ ruling: ["improvise", 2, 2] }, { value: ["chewing_gum.sticky", 3, 3], direction: ["raise", 2, 2] }]);
    const model: RefereeModel = (r) => (++call <= 2 ? stages.model(r) : answerSize(r));
    expect(await settle(s, model)).toEqual({ ok: true, effect: { kind: "value", entity: "chewing_gum", property: "sticky", direction: "raise", tier: "minor" } });
    expect(stages.prompts[1]).not.toContain('id "target"');
  });

  it("rejects an improvise that names no value", async () => {
    const s = setup();
    expect(await settle(s, scripted([{ ruling: ["improvise", 2, 2] }, {}]).model)).toEqual({ ok: false, reason: "no-value" });
  });

  it("lets a model that fails to deliver throw", async () => {
    const s = setup();
    const model: RefereeModel = async () => {
      throw new Error("transport down");
    };
    await expect(settle(s, model)).rejects.toThrow(/transport down/);
  });
});

describe("in the whole procedure", () => {
  it("rules beat dice: a success the world refuses leaves the table, and the failure branches are all that can be rolled", async () => {
    const s = setup();
    const stages = scripted([{ ruling: ["bend", 2, 2] }, { target: ["screwdriver", 7, 7], shape: ["hook", 7, 7] }]);
    const replies = ["a list", JSON.stringify(["It sticks", "It falls off", "The stick snaps"]), JSON.stringify([{ id: "o1", change: "intended" }, { id: "o2", change: "nothing" }, { id: "o3", change: "gone:pop_stick" }]), JSON.stringify([{ id: "b2", percent: 50 }, { id: "b3", percent: 50 }])];
    let i = 0;
    const main: RefereeModel = async () => ({ text: replies[i++], meta: {} });
    const table = await runProcedure({ model: main, context: s.context, seed: "s", stepIndex: 1, validate: (change) => settleChange(change, { model: change === "intended" ? stages.model : main, context: s.context, loaded: s.loaded, state: readState(s.loaded), world: s.world }) });
    expect(table.rejected).toEqual([{ id: "b1", change: "intended", labels: ["It sticks"], reason: "refused:not-bendable" }]);
    expect(table.branches.map((b) => b.change)).toEqual(["nothing", "gone:pop_stick"]);
    expect(firstJsonArray(JSON.stringify(table.branches))).not.toBeNull();
  });
});
