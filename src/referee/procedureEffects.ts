import { createTurnReader, type ReaderQuestion, type Resolver } from "run-dmcp";
import { FLAVOUR, GONE, checkEffect, type EffectKey } from "../effects/mechanics.js";
import { applyRuling, findDeclaredTiers, improvise, listedParameters, refusedOutcome, resolveSafely, type Applied, type DecideStep, type StepInput } from "../loop/run.js";
import { snapshot } from "../loop/runLog.js";
import { renderState } from "../observe/observe.js";
import type { LoadedWorld } from "../world/load.js";
import type { World } from "../world/schema.js";
import { findEntity, readState, type WorldState } from "../world/state.js";
import { ProcedureRefusal, procedureContext, replayTable, runProcedure, type ProcedureContext, type ProcedureTable, type Validation } from "./procedure.js";
import { CONTEXT_PREFIX, buildRefereePrompt } from "./prompt.js";
import { NONE, STEP_SOURCE_ID, answersOf, buildQuestions, rulingFromRead, type Referee, type RefereeRuling } from "./referee.js";
import { modelTransport, type RefereeModel } from "./transport.js";

/**
 * What each change on the procedure's sheet does to a world (design D2, D3, build step 2). Settling happens before any odds
 * are asked for, so a table only ever holds effects the world can do. A size is asked separately from likelihood, because how
 * likely a thing is says nothing about how large it is. Tiers are increments, as `improvise` has always applied them. Applying
 * goes through the one write path and asks no model.
 */
export type SettledEffect =
  /** A rolled outcome the world records nothing of: the attempt came to nothing. */
  | { kind: "nothing" }
  /** The act works, and the world records nothing of it. */
  | { kind: "flavour" }
  | { kind: "gone"; item: string }
  | { kind: "value"; entity: string; property: string; direction: "raise" | "lower"; tier: string; confirmed?: boolean }
  /** A listed ruling, cited and checked against the world. */
  | { kind: "listed"; ruling: Omit<RefereeRuling, "read" | "prompt"> };

const SYSTEM = "You answer questions directly.";
const MORE_TARGETS = ["target_2", "target_3", "target_4"];
const objectIn = (text: string): Record<string, unknown> | null => {
  try {
    const parsed: unknown = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};
const framed = (ctx: ProcedureContext, line: string) => `Here is a world, as its records stand.\n\nTHE PERSON: ${ctx.person}\n\n${ctx.stateText}\n\nThe person does this:\n"${ctx.step}"\n\n${line}`;

const SUCCESS_SYSTEM = "You say what an act does to a world's records, assuming it works. You answer only in the keys asked for, never in prose.";
const SLOTS: Record<EffectKey, string[]> = {
  attach: ["target", ...MORE_TARGETS, "scope", "instrument", "destination"],
  detach: ["target", ...MORE_TARGETS, "instrument"],
  bend: ["target", "shape", "instrument"],
  cut: ["target", "instrument", "pieces", "degree"],
  extend: ["target", "degree", "length", "spans_to", "instrument"],
  move_to: ["target", ...MORE_TARGETS, "scope", "instrument", "destination", "spans_to"],
  insert: ["target", ...MORE_TARGETS, "scope", "instrument", "destination", "spans_to"],
  prop: ["target", ...MORE_TARGETS, "instrument", "destination"],
};

/** The keys a ruling can't do without. Offering "none" on these only ever produced a refusal (the first live run, 2026-11-01). */
const REQUIRED: Record<EffectKey, string[]> = {
  attach: ["target", "destination"],
  detach: ["target"],
  bend: ["target", "shape"],
  cut: ["target", "degree"],
  extend: ["target", "degree"],
  move_to: ["target", "destination"],
  insert: ["target", "destination"],
  prop: ["target", "destination"],
};
const NOT_APPLICABLE = " If the question does not apply to this step, answer none, citing the step's first word.";
const needed = (questions: readonly ReaderQuestion[], required: readonly string[]): ReaderQuestion[] =>
  questions.map((q) => {
    if (!required.includes(q.id)) return q;
    const answerKeys = q.answerKeys.filter((k) => k !== NONE);
    return { ...q, prompt: q.prompt.replace(NOT_APPLICABLE, ""), answerKeys, safeDefault: answerKeys[0] };
  });

/**
 * What "the act happens" does (design D1): the ruling alone, then only the keys that ruling needs, each cited through the
 * engine's reader. A listed effect is then checked against the world, with nothing written: rules beat dice, so one the world
 * refuses never enters the table. An answer whose citation fails is never read as a smaller ruling.
 */
async function settleIntended(input: SettleInput): Promise<Validation> {
  const { model, context: ctx, state } = input;
  const transport = modelTransport(model, undefined, SUCCESS_SYSTEM);
  const sources = (extra: string[]) => [
    { id: `${CONTEXT_PREFIX}person`, text: ctx.person },
    { id: `${CONTEXT_PREFIX}state`, text: ctx.stateText },
    { id: `${CONTEXT_PREFIX}assumption`, text: ["Assume this act works, at least imperfectly.", ...extra].join(" ") },
    { id: STEP_SOURCE_ID, text: ctx.step },
  ];
  const read = async (questions: ReaderQuestion[], extra: string[] = []) => {
    const given = sources(extra);
    const result = await createTurnReader({ questions, transports: [transport] }).read(given);
    const failure = transport.takeInfraFailure();
    if (failure) throw failure;
    return { result, prompt: buildRefereePrompt({ questions, sources: given }) };
  };
  const all = buildQuestions(state, [...ctx.values]);
  const asked = all.find((q) => q.id === "ruling") as ReaderQuestion;
  // No way to rule that it fails, since this assumes it works; and improvise names what this world can actually move.
  const improviseWords = ctx.values.length ? ` improvise: it does none of the above, and changes one of the values this world measures: ${ctx.values.join(", ")}.` : "";
  const rulingQuestion: ReaderQuestion = {
    ...asked,
    prompt: asked.prompt.replace(" fails: the step clearly would not work.", "").replace(" improvise: the step works, does none of the above, and changes a property of the target.", improviseWords),
    answerKeys: asked.answerKeys.filter((k) => k !== "fails" && (ctx.values.length > 0 || k !== "improvise")),
  };
  const first = await read([rulingQuestion]);
  const r = answersOf([rulingQuestion], first.result);
  if (r.defaulted.includes("ruling") || r.offSource.includes("ruling")) return { ok: false, reason: "no-ruling" };
  const ruling = r.answers.ruling;
  if (ruling === "flavour") return { ok: true, effect: { kind: "flavour" } satisfies SettledEffect };
  const said = [`The act does this: ${ruling}.`];
  if (ruling === "improvise") {
    const questions = needed(all.filter((q) => q.id === "value" || q.id === "direction"), ["value", "direction"]);
    const got = answersOf(questions, (await read(questions, said)).result);
    const a = got.answers;
    if (got.defaulted.length || got.offSource.length) return { ok: false, reason: "no-value" };
    return settleChange(`${a.direction}:${a.value}`, input);
  }
  const required = REQUIRED[ruling as EffectKey];
  const questions = needed(all.filter((q) => SLOTS[ruling as EffectKey].includes(q.id)), required);
  const second = await read(questions, said);
  const got = answersOf(questions, second.result);
  const unanswered = required.find((id) => got.defaulted.includes(id) || got.offSource.includes(id));
  if (unanswered) return { ok: false, reason: `no-answer:${unanswered}` };
  const whole = rulingFromRead([rulingQuestion, ...questions], { ...second.result, answers: [...first.result.answers, ...second.result.answers] }, "");
  const checked = checkEffect(input.loaded, state, ruling as EffectKey, listedParameters(whole, ctx.step));
  if (!checked.ok) return { ok: false, reason: `refused:${checked.code}` };
  const settled: Partial<RefereeRuling> = { ...whole };
  delete settled.read;
  delete settled.prompt;
  return { ok: true, effect: { kind: "listed", ruling: settled as Omit<RefereeRuling, "read" | "prompt"> } satisfies SettledEffect };
}

interface SettleInput {
  model: RefereeModel;
  context: ProcedureContext;
  loaded: LoadedWorld;
  state: WorldState;
  world: World;
}

export async function settleChange(change: string, input: SettleInput): Promise<Validation> {
  const { model, context: ctx, state, world } = input;
  if (change === "nothing") return { ok: true, effect: { kind: "nothing" } satisfies SettledEffect };
  if (change === "intended") return settleIntended(input);
  const [verb, ...rest] = change.split(":");
  const name = rest.join(":");
  if (verb === "gone") {
    if (!ctx.destructible.includes(name) || !state.items.some((i) => i.id === name)) return { ok: false, reason: "not-destructible" };
    return { ok: true, effect: { kind: "gone", item: name } satisfies SettledEffect };
  }
  if (verb !== "raise" && verb !== "lower") return { ok: false, reason: "off-sheet" };
  const [entity, ...path] = name.split(".");
  const property = path.join(".");
  const prop = findEntity(state, entity)?.props[property];
  const tiers = findDeclaredTiers(world, entity, property);
  if (!prop || !tiers.length) return { ok: false, reason: "undeclared" };
  if (verb === "raise" ? prop.value >= prop.max : prop.value <= prop.min) return { ok: false, reason: "at-bound" };
  const ask = async (prompt: string) => objectIn((await model({ system: SYSTEM, prompt })).text);
  const keys = tiers.map((t) => t.key);
  const direction = verb;
  const word = direction === "raise" ? "goes up" : "goes down";
  let index = 0;
  if (tiers.length > 1) {
    const reply = await ask(framed(ctx, `Suppose as a result ${name} ${word}. How large a change is that? Answer with only a JSON object: {"tier": one of ${keys.join(", ")}}.`));
    index = keys.indexOf(String(reply?.tier));
    if (index < 0) return { ok: false, reason: "no-size" };
  }
  let confirmed: boolean | undefined;
  if (tiers[index].requiresConfirmation) {
    const reply = await ask(framed(ctx, `Could this one act, on its own, really change ${name} by as much as ${tiers[index].cap}? Answer with only a JSON object: {"answer": "yes" or "no"}.`));
    if (reply?.answer === "yes") confirmed = true;
    else if (--index < 0) return { ok: false, reason: "no-size" };
  }
  return { ok: true, effect: { kind: "value", entity, property, direction, tier: tiers[index].key, ...(confirmed ? { confirmed } : {}) } satisfies SettledEffect };
}

export async function applyEffect(effect: SettledEffect, input: { world: World; loaded: LoadedWorld; resolver: Resolver; step: string; actor?: string; precedents?: StepInput["precedents"] }): Promise<Applied> {
  const { world, loaded, resolver, step, actor } = input;
  const state = readState(loaded);
  const stepInput: StepInput = { problem: world.source.problemText, plan: "", step, state, ...(actor ? { actor } : {}) };
  if (effect.kind === "nothing" || effect.kind === "flavour") {
    const { resolution } = resolveSafely(loaded, resolver, FLAVOUR, { citedAct: step }, actor, step);
    return { resolution, confirmation: null, outcome: { kind: effect.kind === "nothing" ? "no-result" : "flavour" } };
  }
  if (effect.kind === "gone") {
    const name = state.items.find((i) => i.id === effect.item)?.name ?? effect.item;
    const { resolution, thrown } = resolveSafely(loaded, resolver, GONE, { item: effect.item, citedAct: step }, actor, step);
    return { resolution, confirmation: null, outcome: thrown ? refusedOutcome(thrown) : { kind: "gone", item: effect.item, name } };
  }
  if (effect.kind === "value") {
    // A confirmation was settled before the roll, so applying asks no model and records that it was.
    const referee = { confirm: async () => ({ confirmed: effect.confirmed === true, reference: "confirmed before the roll", citation: null, read: null }) } as unknown as Referee;
    return improvise(loaded, resolver, referee, { values: [{ entity: effect.entity, property: effect.property }], tier: effect.tier, direction: effect.direction }, stepInput, step);
  }
  const referee = { confirm: async () => ({ confirmed: false, reference: "", citation: null, read: null }) } as unknown as Referee;
  return applyRuling(loaded, resolver, referee, { ...effect.ruling, prompt: "" } as RefereeRuling, stepInput);
}

/** Every item but those the goal names (Derek, 2026-11-01), so a roll can't make the goal itself impossible. A stand-in until worlds declare it. */
export function destructibleItems(world: World): string[] {
  const goal = world.goal;
  const clauses: Record<string, unknown>[] = "all" in goal ? goal.all : goal.any;
  const named = new Set(clauses.flatMap((c) => [c.item, c.joinedTo, c.entity].filter((v): v is string => typeof v === "string")));
  return world.items.map((i) => i.id).filter((id) => !named.has(id));
}

const NO_RULING: Omit<RefereeRuling, "ruling"> = { released: [], target: NONE, targets: [], scope: NONE, pieces: null, length: null, spansTo: NONE, consequence: null, values: [], consequenceValues: [], instrument: NONE, destination: NONE, property: NONE, degree: NONE, shape: NONE, tier: NONE, direction: NONE, why: NONE, citations: {}, defaulted: [], offSource: [], prompt: "", read: { answers: [], unmatched: [], rungs: [] } as unknown as RefereeRuling["read"] };

/**
 * The procedure as a step's referee, for `runProblem`'s `decideStep`. The dice come from the seed, world, attempt and step, so a rerun
 * of one seed rolls the same. A reply it can't read comes to nothing and is recorded: it is never read as a guess. A model that
 * fails to deliver throws, as with the old referee.
 */
export function procedureDecider(options: { model: RefereeModel; seed: string }): DecideStep {
  /** Each attempt's acts, with the records as each one found them. */
  const remembered = new Map<string, { step: string; from: string }[]>();
  return async ({ world, loaded, resolver, input, attempt, step }) => {
    const { model, seed } = options;
    const state = input.state;
    const key = `${world.id}:${attempt}`;
    const acts = remembered.get(key) ?? [];
    remembered.set(key, acts);
    const now = JSON.stringify(snapshot(state));
    const earlier = await sameActAs(model, input.step, state, acts.filter((a) => a.from === now).map((a) => a.step));
    if (earlier !== null) {
      const applied = await applyEffect({ kind: "nothing" }, { world, loaded, resolver, step: input.step, ...(input.actor ? { actor: input.actor } : {}) });
      return { applied: { ...applied, outcome: { kind: "no-result", repeat: true } }, ruling: { ...NO_RULING, ruling: "flavour" }, procedure: { repeatOf: earlier } };
    }
    const decided = await decide();
    acts.push({ step: input.step, from: now });
    return decided;

    async function decide(): ReturnType<DecideStep> {
    const context = procedureContext({ world, state, step: input.step, earlier: (input.precedents ?? []).map((p) => p.step), destructible: destructibleItems(world) });
    const applyTo = { world, loaded, resolver, step: input.step, ...(input.actor ? { actor: input.actor } : {}) };
    let table: ProcedureTable;
    try {
      table = await runProcedure({ model, context, seed: `${seed}:${world.id}:${attempt}`, stepIndex: step, validate: (change) => settleChange(change, { model, context, loaded, state, world }) });
    } catch (e) {
      if (!(e instanceof ProcedureRefusal)) throw e;
      return { applied: await applyEffect({ kind: "nothing" }, applyTo), ruling: { ...NO_RULING, ruling: "flavour" }, procedure: { refused: e.message } };
    }
    const chosen = replayTable(table);
    const effect = chosen.effect as SettledEffect;
    const applied = await applyEffect(effect, applyTo);
    const ruling = effect.kind === "listed" ? ({ ...effect.ruling, prompt: "", read: NO_RULING.read } as RefereeRuling) : { ...NO_RULING, ruling: effect.kind === "value" ? ("improvise" as const) : ("flavour" as const) };
    return { applied, ruling, procedure: table };
    }
  };
}

/**
 * Design D5: which earlier step, among those tried with the records exactly as they stand now, this one repeats. Code owns "nothing has
 * changed"; a small cited query only names the act, and is not asked at all when nothing qualifies. An unreadable answer lets the act through.
 */
async function sameActAs(model: RefereeModel, step: string, state: WorldState, candidates: readonly string[]): Promise<string | null> {
  if (!candidates.length) return null;
  const ids = candidates.map((_, i) => `e${i + 1}`);
  const question: ReaderQuestion = { id: "repeat", prompt: `Is this step the same act, on the same things, done the same way, as one of the earlier steps? Name it, or answer different. Cite the words of the step (source "${STEP_SOURCE_ID}") your answer rests on.`, answerKeys: [...ids, "different"], safeDefault: "different" };
  const transport = modelTransport(model, undefined, SUCCESS_SYSTEM);
  const read = await createTurnReader({ questions: [question], transports: [transport] }).read([
    { id: `${CONTEXT_PREFIX}state`, text: renderState(state) },
    { id: `${CONTEXT_PREFIX}earlier steps`, text: candidates.map((c, i) => `${ids[i]}: ${c}`).join("\n") },
    { id: STEP_SOURCE_ID, text: step },
  ]);
  const failure = transport.takeInfraFailure();
  if (failure) throw failure;
  const a = answersOf([question], read);
  const index = ids.indexOf(a.answers.repeat);
  return index < 0 ? null : candidates[index];
}
