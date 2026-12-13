import { createHash } from "node:crypto";
import { renderState } from "../observe/observe.js";
import type { World } from "../world/schema.js";
import { findEntity, type WorldState } from "../world/state.js";
import { improvisableValues } from "./referee.js";
import { firstJsonArray, type RefereeModel } from "./transport.js";

/**
 * The referee as a procedure (docs/DESIGN-2026-11-01-REFEREE-PROCEDURE.md, build step 1): list, map, merge, validate, weigh,
 * roll, each model step a separate small question over the same state, and the NPC's plan never shown. A model still sets the
 * odds; code enforces what is possible and rolls. Effects are settled before the roll, so a branch the world can't do gets no
 * odds and can't be rolled. Replies are read only as JSON, joined by id, against closed keys; nothing reads prose for meaning.
 * Not wired into the loop.
 */
export const PROCEDURE_VERSION = "procedure-v1";
export const PROCEDURE_QUESTION =
  "Considering only this one act, not whether it solves the problem: give me three, four or five possible outcomes, if the act is performed by someone with an average knowledge of how things like this are done.";
const SYSTEM = "You answer questions directly.";
const MIN_OUTCOMES = 3;
const MAX_OUTCOMES = 5;

export type RefusalCode = "unreadable" | "outcomes" | "off-sheet" | "unmapped" | "unknown" | "duplicate" | "unweighed" | "percent" | "no-branch";
export class ProcedureRefusal extends Error {
  constructor(
    public readonly code: RefusalCode,
    detail: string
  ) {
    super(`${code}: ${detail}`);
    this.name = "ProcedureRefusal";
  }
}

export interface ProcedureContext {
  problem: string;
  earlier: readonly string[];
  person: string;
  stateText: string;
  items: readonly { id: string; name: string; description: string }[];
  values: readonly string[];
  /** Item ids that can be `gone`. The caller owns this rule (design D3), so it never follows from how a goal is worded. */
  destructible: readonly string[];
  step: string;
}
export interface Outcome {
  id: string;
  text: string;
}
export interface Branch {
  id: string;
  change: string;
  outcomeIds: string[];
  labels: string[];
}
export interface SheetEntry {
  key: string;
  meaning: string;
}
export type Validation = { ok: true; effect: unknown } | { ok: false; reason: string };
export interface TableBranch extends Branch {
  percent: number;
  /** What the world will do if this branch is rolled, settled before the roll. */
  effect: unknown;
}
export interface ProcedureTable {
  version: string;
  seed: string;
  stepIndex: number;
  step: string;
  outcomes: Outcome[];
  mapping: Record<string, string>;
  branches: TableBranch[];
  rejected: { id: string; change: string; labels: string[]; reason: string }[];
  /** Null when one branch was left, so nothing was in doubt. */
  roll: number | null;
  chosen: string;
}

export function procedureContext(input: { world: World; state: WorldState; step: string; earlier: readonly string[]; destructible: readonly string[] }): ProcedureContext {
  const { world, state } = input;
  return {
    problem: world.source.problemText.trim(),
    earlier: input.earlier,
    person: state.person.description,
    stateText: renderState(state),
    items: state.items.map((i) => ({ id: i.id, name: i.name, description: i.description })),
    values: improvisableValues(world).filter((v) => findEntity(state, v.split(".")[0])),
    destructible: input.destructible,
    step: input.step,
  };
}

export function buildSheet(ctx: ProcedureContext): SheetEntry[] {
  return [
    { key: "intended", meaning: "what the person set out to do succeeded, even if imperfectly" },
    { key: "nothing", meaning: "nothing the world records changes; this includes wear, scratches, mess, minor injury, and damage that leaves a thing usable" },
    ...ctx.items.filter((i) => ctx.destructible.includes(i.id)).map((i) => ({ key: `gone:${i.id}`, meaning: `${i.name} is destroyed, used up or lost, so the person can no longer use it at all` })),
    ...ctx.values.flatMap((v) => [
      { key: `raise:${v}`, meaning: "this value goes up" },
      { key: `lower:${v}`, meaning: "this value goes down" },
    ]),
  ];
}

const worldBlock = (ctx: ProcedureContext) =>
  `Here is a world, as its records stand.\n\nTHE PERSON: ${ctx.person}\n\n${ctx.stateText}\n\nWHAT THINGS ARE:\n${ctx.items.map((i) => `- ${i.id}: ${i.name}. ${i.description}`).join("\n")}`;

export function listPrompt(ctx: ProcedureContext): string {
  const done = ctx.earlier.length ? `They have already done this:\n${ctx.earlier.map((s) => `- ${s}`).join("\n")}\n\n` : "";
  return `A person is trying to solve this problem:\n\n${ctx.problem}\n\n${done}${worldBlock(ctx)}\n\nNow they do this:\n\n"${ctx.step}"\n\n${PROCEDURE_QUESTION}`;
}
const labelsPrompt = (ctx: ProcedureContext, reply: string) => `${listPrompt(ctx)}\n\nYour answer was:\n\n${reply}\n\nGive just those outcomes, each in a few words. Answer with only a JSON array of strings.`;

export function mapPrompt(ctx: ProcedureContext, outcomes: readonly Outcome[], sheet: readonly SheetEntry[]): string {
  return (
    `${worldBlock(ctx)}\n\nThe person does this:\n"${ctx.step}"\n\nThese are possible results of that act:\n${outcomes.map((o) => `- ${o.id}: ${o.text}`).join("\n")}\n\n` +
    `The world's records can only change in these ways:\n${sheet.map((s) => `- ${s.key}: ${s.meaning}`).join("\n")}\n\n` +
    `For each possible result, pick the one change from that list that best records it. Answer with only a JSON array: [{"id": string, "change": string}, ...], where "id" is the result's id and "change" is the whole key exactly as listed, such as nothing, intended or gone:some_item.`
  );
}

export function weighPrompt(ctx: ProcedureContext, branches: readonly Branch[]): string {
  return (
    `${worldBlock(ctx)}\n\nThe person, who has an average knowledge of how things like this are done, does this:\n"${ctx.step}"\n\nThese are the separate ways it could go:\n` +
    `${branches.map((b) => `- ${b.id}: ${b.labels.join("; or ")}`).join("\n")}\n\nGive the percentage likelihood of each, so that the percentages add up to 100. Answer with only a JSON array: [{"id": string, "percent": number}, ...].`
  );
}

const arrayIn = (text: string): unknown[] => {
  const parsed = firstJsonArray(text);
  if (parsed === null) throw new ProcedureRefusal("unreadable", "no JSON array in the reply");
  return parsed;
};

export function parseOutcomes(text: string): Outcome[] {
  const raw = arrayIn(text);
  if (raw.length < MIN_OUTCOMES || raw.length > MAX_OUTCOMES) throw new ProcedureRefusal("outcomes", `${raw.length} listed`);
  return raw.map((entry, i) => {
    if (typeof entry !== "string" || !entry.trim()) throw new ProcedureRefusal("outcomes", `entry ${i + 1} is not usable`);
    return { id: `o${i + 1}`, text: entry.trim() };
  });
}

/** Joined by id, so a reordered reply can't misassign. Everything must be mapped, once, to a key on the sheet. */
export function parseMapping(text: string, outcomes: readonly Outcome[], keys: readonly string[]): Record<string, string> {
  const known = new Set(outcomes.map((o) => o.id));
  const mapping: Record<string, string> = {};
  for (const entry of arrayIn(text)) {
    const { id, change } = (entry ?? {}) as { id?: unknown; change?: unknown };
    if (typeof id !== "string" || !known.has(id)) throw new ProcedureRefusal("unknown", String(id));
    if (id in mapping) throw new ProcedureRefusal("duplicate", id);
    if (typeof change !== "string" || !keys.includes(change)) throw new ProcedureRefusal("off-sheet", String(change));
    mapping[id] = change;
  }
  const missing = outcomes.filter((o) => !(o.id in mapping)).map((o) => o.id);
  if (missing.length) throw new ProcedureRefusal("unmapped", missing.join(", "));
  return mapping;
}

/** One branch per effect, so splitting an outcome in two can't change its odds. */
export function mergeBranches(outcomes: readonly Outcome[], mapping: Record<string, string>): Branch[] {
  const branches: Branch[] = [];
  for (const o of outcomes) {
    const change = mapping[o.id];
    const found = branches.find((b) => b.change === change);
    if (found) {
      found.outcomeIds.push(o.id);
      found.labels.push(o.text);
    } else branches.push({ id: `b${branches.length + 1}`, change, outcomeIds: [o.id], labels: [o.text] });
  }
  return branches;
}

export function parseWeights(text: string, branches: readonly Branch[]): Record<string, number> {
  const known = new Set(branches.map((b) => b.id));
  const raw: Record<string, number> = {};
  for (const entry of arrayIn(text)) {
    const { id, percent } = (entry ?? {}) as { id?: unknown; percent?: unknown };
    if (typeof id !== "string" || !known.has(id)) throw new ProcedureRefusal("unknown", String(id));
    if (id in raw) throw new ProcedureRefusal("duplicate", id);
    if (typeof percent !== "number" || !Number.isFinite(percent) || percent < 0) throw new ProcedureRefusal("percent", `${id}: ${String(percent)}`);
    raw[id] = percent;
  }
  const missing = branches.filter((b) => !(b.id in raw)).map((b) => b.id);
  if (missing.length) throw new ProcedureRefusal("unweighed", missing.join(", "));
  const total = Object.values(raw).reduce((a, b) => a + b, 0);
  if (total <= 0) throw new ProcedureRefusal("percent", "they add up to nothing");
  return Object.fromEntries(Object.entries(raw).map(([id, p]) => [id, (p * 100) / total]));
}

/** A pure function of the seed and the step, so a run can be replayed and two arms can share their dice. */
export function rollD100(seed: string, stepIndex: number): number {
  const hash = createHash("sha256").update(`${seed}:${stepIndex}`).digest();
  return (hash.readUInt32BE(0) / 2 ** 32) * 100;
}

export function pickBranch(branches: readonly { id: string; percent: number }[], roll: number): string {
  let upTo = 0;
  for (const b of branches) {
    upTo += b.percent;
    if (roll < upTo) return b.id;
  }
  return branches[branches.length - 1].id;
}

export async function runProcedure(input: {
  model: RefereeModel;
  context: ProcedureContext;
  seed: string;
  stepIndex: number;
  /** Whether the world can do this change, and exactly what it would do: settled before any odds are asked for. */
  validate: (change: string) => Validation | Promise<Validation>;
}): Promise<ProcedureTable> {
  const { context: ctx, seed, stepIndex } = input;
  const ask = async (prompt: string) => (await input.model({ system: SYSTEM, prompt })).text;
  const reply = await ask(listPrompt(ctx));
  const outcomes = parseOutcomes(await ask(labelsPrompt(ctx, reply)));
  const sheet = buildSheet(ctx);
  const mapping = parseMapping(await ask(mapPrompt(ctx, outcomes, sheet)), outcomes, sheet.map((s) => s.key));
  const rejected: ProcedureTable["rejected"] = [];
  const valid: (Branch & { effect: unknown })[] = [];
  for (const b of mergeBranches(outcomes, mapping)) {
    const v = await input.validate(b.change);
    if (v.ok) valid.push({ ...b, effect: v.effect });
    else rejected.push({ id: b.id, change: b.change, labels: b.labels, reason: v.reason });
  }
  if (!valid.length) throw new ProcedureRefusal("no-branch", "the world can do none of the listed outcomes");
  const base = { version: PROCEDURE_VERSION, seed, stepIndex, step: ctx.step, outcomes, mapping, rejected };
  if (valid.length === 1) return { ...base, branches: [{ ...valid[0], percent: 100 }], roll: null, chosen: valid[0].id };
  const weights = parseWeights(await ask(weighPrompt(ctx, valid)), valid);
  const branches = valid.map((b) => ({ ...b, percent: weights[b.id] }));
  const roll = rollD100(seed, stepIndex);
  return { ...base, branches, roll, chosen: pickBranch(branches, roll) };
}

/** The chosen branch from a recorded table, with no model: a replay reads what was decided and never asks again. */
export function replayTable(table: ProcedureTable): TableBranch {
  const chosen = table.branches.find((b) => b.id === table.chosen);
  const followsRoll = table.roll === null ? table.branches.length === 1 : table.roll === rollD100(table.seed, table.stepIndex) && pickBranch(table.branches, table.roll) === table.chosen;
  if (!chosen || !followsRoll) throw new Error(`procedure table for step ${table.stepIndex} does not follow from its own record`);
  return chosen;
}
