import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { GONE, buildResolver } from "../../effects/mechanics.js";
import { resolveSafely } from "../../loop/run.js";
import { renderObservation } from "../../observe/observe.js";
import { outcomeKey } from "../../refereeSet/score.js";
import { fixture } from "../../world/__fixtures__/index.js";
import { goalStatus } from "../../world/goal.js";
import { loadWorld, type LoadedWorld } from "../../world/load.js";
import { parseWorld, type World } from "../../world/schema.js";
import { readState } from "../../world/state.js";
import { readPrecedents } from "../precedent.js";
import { procedureContext, runProcedure, type ProcedureContext } from "../procedure.js";
import { applyEffect, settleChange } from "../procedureEffects.js";
import type { RefereeModel } from "../transport.js";

beforeAll(() => initializeSchema());

/**
 * Build step 2 of docs/DESIGN-2026-11-01-REFEREE-PROCEDURE.md: `gone` through the engine's destroy intent, and sizes. Settling a
 * change says exactly what the world would do, before any odds are asked for; applying one goes through the one write path.
 */
interface RawWorld {
  scene: { id: string };
  goal: unknown;
  items: { id: string; at: string; properties: Record<string, unknown> & { sticky: { value: number } } }[];
}
const base = () => JSON.parse(JSON.stringify(fixture("macgyver-1890"))) as RawWorld;
/** 1890 with chewing_gum.sticky on a 0 to 10 scale whose largest tier needs a confirmation. */
function sized(): World {
  const w = base();
  const gum = w.items.find((i) => i.id === "chewing_gum") as RawWorld["items"][number];
  (gum.properties as Record<string, unknown>).sticky = { value: 2, min: 0, max: 10, unit: "points", improvisable: { tiers: [{ key: "minor", cap: 3 }, { key: "moderate", cap: 6 }, { key: "major", cap: 10, requiresConfirmation: true }] } };
  return parseWorld(w);
}
const STEP = "I chew the stale gum.";
const ctxOf = (world: World, loaded: LoadedWorld): ProcedureContext => procedureContext({ world, state: readState(loaded), step: STEP, earlier: [], destructible: ["pop_stick", "small_object"] });
function setup(world: World = sized()) {
  const loaded = loadWorld(world);
  return { world, loaded, resolver: buildResolver(loaded), context: ctxOf(world, loaded) };
}
const scripted = (replies: string[]): { model: RefereeModel; prompts: string[] } => {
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
};
const silent: RefereeModel = async () => {
  throw new Error("this must not ask a model");
};

describe("the gone mechanic", () => {
  it("destroys the item: state, observation and the next step's reach all agree", () => {
    const { loaded, resolver } = setup();
    const before = readState(loaded);
    const { resolution, thrown } = resolveSafely(loaded, resolver, GONE, { item: "pop_stick", citedAct: STEP });
    expect(thrown).toBeFalsy();
    expect(resolution).toBeTruthy();
    const after = readState(loaded);
    expect(after.items.map((i) => i.id)).not.toContain("pop_stick");
    expect(after.items).toHaveLength(before.items.length - 1);
    const seen = renderObservation({ kind: "gone", item: "pop_stick", name: "the pop stick" }, before, after);
    expect(seen).toContain("What happened: The pop stick is gone.");
    expect(seen.split("How things stand:")[1]).not.toContain("pop stick");
    const again = resolveSafely(loaded, resolver, "move_to", { target: "pop_stick", destination: "you", citedAct: "I take the stick." });
    expect((again.thrown as { code?: string }).code).toBe("unknown-entity");
  });

  it("releases whatever was fixed to the gone item", () => {
    const { loaded, resolver } = setup();
    resolveSafely(loaded, resolver, "attach", { target: "chewing_gum", destination: "pop_stick", citedAct: "I stick the gum on." });
    expect(readState(loaded).items.find((i) => i.id === "chewing_gum")?.joinedTo).toBe("pop_stick");
    resolveSafely(loaded, resolver, GONE, { item: "pop_stick", citedAct: STEP });
    const gum = readState(loaded).items.find((i) => i.id === "chewing_gum");
    expect(gum?.joinedTo).toBeNull();
    expect(gum?.join).toBeNull();
  });

  it("leaves pieces already cut from it, and state still reads", () => {
    const { loaded, resolver } = setup();
    expect(resolveSafely(loaded, resolver, "cut", { target: "pop_stick", degree: "half", citedAct: "I snap it." }).thrown).toBeFalsy();
    const pieces = readState(loaded).items.filter((i) => i.origin === "pop_stick" || i.derivedFrom === "pop_stick").map((i) => i.id);
    expect(pieces.length).toBeGreaterThan(0);
    expect(resolveSafely(loaded, resolver, GONE, { item: "pop_stick", citedAct: STEP }).thrown).toBeFalsy();
    const ids = readState(loaded).items.map((i) => i.id);
    for (const id of pieces) expect(ids).toContain(id);
    expect(goalStatus(loaded).holds).toBe(false);
  });

  it("refuses what is not an item, and an item already gone, recording the attempt", () => {
    const { loaded, resolver } = setup();
    expect((resolveSafely(loaded, resolver, GONE, { item: "you", citedAct: STEP }).thrown as { code?: string }).code).toBe("not-an-item");
    resolveSafely(loaded, resolver, GONE, { item: "pop_stick", citedAct: STEP });
    expect((resolveSafely(loaded, resolver, GONE, { item: "pop_stick", citedAct: STEP }).thrown as { code?: string }).code).toBe("unknown-entity");
  });

  it("a goal naming a gone item cannot hold, and the goal check does not crash", () => {
    const { loaded, resolver } = setup();
    expect(goalStatus(loaded).holds).toBe(false);
    resolveSafely(loaded, resolver, GONE, { item: "small_object", citedAct: STEP });
    expect(goalStatus(loaded).holds).toBe(false);
  });

  it("a goal with another way to be met can still hold after one item is gone", () => {
    const w = base();
    for (const i of w.items) if (i.id === "pop_stick" || i.id === "torch") i.at = w.scene.id;
    w.goal = { any: [{ item: "pop_stick", at: "you" }, { item: "torch", at: "you" }] };
    const world = parseWorld(w);
    const loaded = loadWorld(world);
    const resolver = buildResolver(loaded);
    resolveSafely(loaded, resolver, GONE, { item: "pop_stick", citedAct: STEP });
    expect(goalStatus(loaded).holds).toBe(false);
    expect(resolveSafely(loaded, resolver, "move_to", { target: "torch", destination: "you", citedAct: "I take it." }).thrown).toBeFalsy();
    expect(goalStatus(loaded).holds).toBe(true);
  });

  it("a new attempt restores it, and precedent can read that it happened", () => {
    const { world, loaded, resolver } = setup();
    resolveSafely(loaded, resolver, GONE, { item: "pop_stick", citedAct: STEP }, undefined, STEP);
    const [p] = readPrecedents(loaded);
    expect(p.ruling).toContain("gone");
    expect(p.entities).toContain("pop_stick");
    expect(readState(loadWorld(world)).items.map((i) => i.id)).toContain("pop_stick");
  });

  it("names its outcome in the scorer's key", () => {
    expect(outcomeKey({ kind: "gone", item: "pop_stick", name: "the pop stick" })).toBe("gone:pop_stick");
  });
});

describe("settling a change before the roll", () => {
  it("settles nothing and gone with no model call", async () => {
    const { loaded, context } = setup();
    expect(await settleChange("nothing", { model: silent, context, loaded, state: readState(loaded), world: sized() })).toEqual({ ok: true, effect: { kind: "nothing" } });
    expect(await settleChange("gone:pop_stick", { model: silent, context, loaded, state: readState(loaded), world: sized() })).toEqual({ ok: true, effect: { kind: "gone", item: "pop_stick" } });
  });

  it("rejects a gone the caller's rule doesn't allow, whatever the reply", async () => {
    const { loaded, context, world } = setup();
    expect(await settleChange("gone:screwdriver", { model: silent, context, loaded, state: readState(loaded), world })).toEqual({ ok: false, reason: "not-destructible" });
  });

  it("asks a size from the value's own tiers, separately from any odds", async () => {
    const { loaded, context, world } = setup();
    const { model, prompts } = scripted([JSON.stringify({ tier: "moderate" })]);
    const v = await settleChange("raise:chewing_gum.sticky", { model, context, loaded, state: readState(loaded), world });
    expect(v).toEqual({ ok: true, effect: { kind: "value", entity: "chewing_gum", property: "sticky", direction: "raise", tier: "moderate" } });
    expect(prompts[0]).toContain("minor, moderate, major");
    expect(prompts[0]).toContain(context.stateText);
  });

  it("confirms the tier that requires it, in a separate call, and takes one tier down on a no", async () => {
    const { loaded, context, world } = setup();
    const no = scripted([JSON.stringify({ tier: "major" }), JSON.stringify({ answer: "no" })]);
    expect(await settleChange("raise:chewing_gum.sticky", { model: no.model, context, loaded, state: readState(loaded), world })).toMatchObject({ ok: true, effect: { tier: "moderate" } });
    expect(no.prompts).toHaveLength(2);
    expect(no.prompts[1]).not.toContain('"tier"');
    const yes = scripted([JSON.stringify({ tier: "major" }), JSON.stringify({ answer: "yes" })]);
    expect(await settleChange("raise:chewing_gum.sticky", { model: yes.model, context, loaded, state: readState(loaded), world })).toMatchObject({ ok: true, effect: { tier: "major", confirmed: true } });
  });

  it("rejects a value already at its bound, and a size off the list", async () => {
    const { loaded, context, world } = setup();
    expect(await settleChange("lower:chewing_gum.sticky", { model: scripted([JSON.stringify({ tier: "bigly" })]).model, context, loaded, state: readState(loaded), world })).toEqual({ ok: false, reason: "no-size" });
    const w = base();
    (w.items.find((i) => i.id === "chewing_gum") as RawWorld["items"][number]).properties.sticky.value = 1;
    const atTop = setup(parseWorld(w));
    expect(await settleChange("raise:chewing_gum.sticky", { model: silent, context: atTop.context, loaded: atTop.loaded, state: readState(atTop.loaded), world: atTop.world })).toEqual({ ok: false, reason: "at-bound" });
  });

  it("leaves a gone item's values off the sheet", () => {
    const { world, loaded, resolver } = setup();
    expect(ctxOf(world, loaded).values).toContain("chewing_gum.sticky");
    resolveSafely(loaded, resolver, GONE, { item: "chewing_gum", citedAct: STEP });
    expect(ctxOf(world, loaded).values).not.toContain("chewing_gum.sticky");
  });
});

describe("applying a settled effect", () => {
  it("nothing writes nothing, and is remembered", async () => {
    const { world, loaded, resolver } = setup();
    const before = JSON.stringify(readState(loaded).items.map((i) => [i.id, i.props]));
    const { outcome: out } = await applyEffect({ kind: "nothing" }, { world, loaded, resolver, step: STEP });
    expect(out.kind).toBe("no-result");
    expect(JSON.stringify(readState(loaded).items.map((i) => [i.id, i.props]))).toBe(before);
    expect(readPrecedents(loaded)).toHaveLength(1);
  });

  it("gone destroys the item", async () => {
    const { world, loaded, resolver } = setup();
    const { outcome: out } = await applyEffect({ kind: "gone", item: "pop_stick" }, { world, loaded, resolver, step: STEP });
    expect(out).toMatchObject({ kind: "gone", item: "pop_stick" });
    expect(readState(loaded).items.map((i) => i.id)).not.toContain("pop_stick");
  });

  it("a size moves the value by that tier's cap, as an increment, within its bound", async () => {
    const { world, loaded, resolver } = setup();
    const { outcome: out } = await applyEffect({ kind: "value", entity: "chewing_gum", property: "sticky", direction: "raise", tier: "moderate" }, { world, loaded, resolver, step: STEP });
    expect(out).toMatchObject({ kind: "improvised", amount: 6 });
    expect(readState(loaded).items.find((i) => i.id === "chewing_gum")?.props.sticky.value).toBe(8);
  });

  it("a major that was confirmed before the roll asks no further model", async () => {
    const { world, loaded, resolver } = setup();
    const { outcome: out } = await applyEffect({ kind: "value", entity: "chewing_gum", property: "sticky", direction: "raise", tier: "major", confirmed: true }, { world, loaded, resolver, step: STEP });
    expect(out).toMatchObject({ kind: "improvised", tier: "major", amount: 8 });
    expect(readState(loaded).items.find((i) => i.id === "chewing_gum")?.props.sticky.value).toBe(10);
  });
});

describe("with the procedure", () => {
  it("a gone branch rolled from a real table destroys the item on applying the table's stored effect", async () => {
    const { world, loaded, resolver, context } = setup();
    const replies = ['list', JSON.stringify(["It holds", "It snaps", "Nothing"]), JSON.stringify([{ id: "o1", change: "nothing" }, { id: "o2", change: "gone:pop_stick" }, { id: "o3", change: "nothing" }]), JSON.stringify([{ id: "b1", percent: 0 }, { id: "b2", percent: 100 }])];
    const { model } = scripted(replies);
    const table = await runProcedure({ model, context, seed: "s", stepIndex: 1, validate: (change) => settleChange(change, { model, context, loaded, state: readState(loaded), world }) });
    const chosen = table.branches.find((b) => b.id === table.chosen);
    expect(chosen?.change).toBe("gone:pop_stick");
    const { outcome: out } = await applyEffect(chosen?.effect as never, { world, loaded, resolver, step: STEP });
    expect(out.kind).toBe("gone");
    expect(readState(loaded).items.map((i) => i.id)).not.toContain("pop_stick");
  });
});
