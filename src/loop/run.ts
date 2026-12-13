import type { OpposedWorld } from "../world/altercation.js";
import { ConstraintViolationError, IMPROVISED_RULING, type Resolver } from "run-dmcp";
import { EFFECT_KEYS, EffectRefusal, FAILED_ATTEMPT, FLAVOUR, SETTLE_GOAL, buildResolver, type EffectKey, type EffectParameters } from "../effects/mechanics.js";
import type { ChatMessage, NpcModel } from "../npc/model.js";
import { NPC_PROMPT_VERSION, NPC_SYSTEM, parseNpcReply, type NpcReply } from "../npc/prompt.js";
import { renderObservation, renderOutcome, renderState, type FailWhy, type StepOutcome } from "../observe/observe.js";
import { REFEREE_SYSTEM, REFEREE_VERSION, WHOLE_ATTEMPT_SYSTEM } from "../referee/prompt.js";
import { readPrecedents, type Precedent } from "../referee/precedent.js";
import { improvisableValues, MET_KEYS, type Confirmation, type Consequence, type Referee, type RefereeRuling, type ReviewAct } from "../referee/referee.js";
import { goalStatus, judgedClauses } from "../world/goal.js";
import { loadWorld, type LoadedWorld } from "../world/load.js";
import { TIER_KEYS, type World } from "../world/schema.js";
import { findEntity, readState, type WorldState } from "../world/state.js";
import { snapshot, type Resolution, type RunLog, type StepConsequence } from "./runLog.js";
import { InfraError } from "../infra/retry.js";

/**
 * The loop (DESIGN §5), timeless world:
 *
 *   observe(state) -> NPC: prose plan + ONE step -> referee: ruling in keys + cited words
 *   -> engine resolve (listed / improvised / flavour / failed attempt) -> goal check (code)
 *
 * The budget is per ATTEMPT (4, as in the screen), not per step: an attempt is several steps and ends
 * when the NPC declares it done or abandons it, or at its step budget. Each attempt starts from the
 * world as authored -- a fresh game -- because in a timeless world a failed attempt costs nothing, and
 * that keeps "solved by attempt N" comparable with the screen's. The goal is checked by code after
 * every step; the NPC's "DONE" ends an attempt but never solves one.
 *
 * NOTHING HERE MAY CRASH A TURN: an effect's refusal, the engine's, a referee that cannot be read and a
 * malformed NPC reply each become a recorded step with an honest observation.
 */
export const MAX_ATTEMPTS = 4;
export const MAX_STEPS_PER_ATTEMPT = 8;

export interface RunOptions {
  world: World;
  npc: NpcModel;
  referee: Referee;
  log: RunLog;
  maxAttempts?: number;
  maxStepsPerAttempt?: number;
  /** Labels for the run-start record (model ids as the caller pinned them). */
  chairs?: Record<string, string>;
  /** The referee as a procedure (design 2026-11-01), in place of `referee.rule` for each step. Off by default. */
  decideStep?: DecideStep;
  /** With `decideStep`: leave judged goals to the blind closing review instead of code reading the number (step 5 arm F). */
  keepBlindReview?: boolean;
  /** Awaited before each NPC turn, outside any chair's timeout: the lab's stepping. "stop" ends the run as given up, with no further call. */
  beforeNpcTurn?: () => Promise<"go" | "stop">;
}

export type DecideStep = (ctx: { world: World; loaded: LoadedWorld; resolver: Resolver; input: StepInput; attempt: number; step: number }) => Promise<{ applied: Applied; ruling: RefereeRuling; procedure: unknown }>;

export interface RunResult {
  worldId: string;
  outcome: "solved" | "gave_up" | "exhausted" | "infra-error";
  solvedAtAttempt: number | null;
  attemptsUsed: number;
  steps: number;
}

const MALFORMED_REMINDER = "Your reply did not begin with PLAN:, STEP:, DONE:, ABANDON: or IMPOSSIBLE:. Reply in that form.";

const none = (v: string) => (v === "none" ? undefined : v);

interface AttemptSummary {
  /** Each step's words, with what came of it when that was nothing or a refusal -- from engine state and
   *  the ruling's outcome only, never a hint (2026-10-17: run 6's 429 repeated one 8-step plan four times). */
  steps: { text: string; note: string | null }[];
  ending: string;
  last: string | null;
  /** The closing review's verdict on each judged value, when the attempt was reviewed (never a reading). */
  values: string | null;
}

function opening(world: World, state: WorldState, attempt: number, maxAttempts: number, earlier: AttemptSummary[], hideValues: ReadonlySet<string>): string {
  const parts = [world.source.problemText];
  if (earlier.length) {
    parts.push(
      "Earlier attempts (each one ended, and everything was put back as it was at the start):\n" +
        earlier
          .map(
            (a, i) =>
              `Attempt ${i + 1}: your steps were: ${a.steps.length ? a.steps.map((s, j) => `(${j + 1}) ${s.text}${s.note ? ` [${s.note}]` : ""}`).join(" ") : "(none)"}. ` +
              `${a.last ? `The last thing that happened: ${a.last} ` : ""}${a.values ? `${a.values} ` : ""}${a.ending}`
          )
          .join("\n")
    );
    parts.push(`Attempt ${attempt} of ${maxAttempts}. The problem remains unsolved. Try a different approach, or say IMPOSSIBLE: if you believe it cannot be done with these items.`);
  } else {
    parts.push(`Attempt ${attempt} of ${maxAttempts}.`);
  }
  parts.push(`How things stand:\n${renderState(state, { hideValues })}`);
  return parts.join("\n\n");
}

export interface Applied {
  outcome: StepOutcome;
  resolution: Resolution;
  confirmation: Confirmation | null;
  /** F1: the listed effect's improvised consequence, applied, or skipped because the effect was refused. */
  consequence?: StepConsequence | null;
}

export const emptyResolution = (): Resolution => ({ mechanic: null, parameters: null, eventId: null, result: null, error: null, rememberedBy: null });

/** Resolve, never throw: a refusal comes back as `error`, and the act is remembered as a failed attempt. `actor` is who
 *  took the step (a world id: the person, or the companion in together mode); the engine records its entity id on the
 *  resolution's causes (B1, run-dmcp issue #40), and on the failed attempt that remembers a refusal. Omitted, the
 *  resolution is the world's own (a closing review's settlement). `step` is the step's words, recorded on the timeline
 *  for a later step's referee (B2); the logged parameters stay the mechanic's own. */
export function resolveSafely(loaded: LoadedWorld, resolver: Resolver, mechanic: string, parameters: Record<string, unknown>, actor?: string, step?: string): { resolution: Resolution; thrown: unknown } {
  const resolution: Resolution = { ...emptyResolution(), mechanic, parameters };
  const actorEntity = actor === undefined ? {} : { actor: loaded.locatorEntityIds[actor] ?? actor };
  const words = step === undefined ? {} : { step };
  try {
    const outcome = resolver.resolve({ gameId: loaded.gameId, mechanic, parameters: { ...parameters, ...words }, ...actorEntity });
    resolution.eventId = outcome.eventId;
    resolution.result = outcome.result;
    return { resolution, thrown: null };
  } catch (e) {
    resolution.error = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    try {
      const refusal = e instanceof EffectRefusal ? { code: e.code, detail: e.detail } : { engine: resolution.error };
      // What the act was aimed at stays on the record: a later referee finds it by those things (B2).
      const aimedAt = Object.fromEntries(["target", "targets", "instrument", "destination"].filter((k) => parameters[k] !== undefined).map((k) => [k, parameters[k]]));
      const remembered = resolver.resolve({ gameId: loaded.gameId, mechanic: FAILED_ATTEMPT, parameters: { refused: mechanic, ...refusal, citedAct: parameters.citedAct ?? null, ...aimedAt, ...words }, ...actorEntity });
      resolution.rememberedBy = remembered.eventId;
    } catch {
      // remembering is best effort; the step is still logged in full.
    }
    return { resolution, thrown: e };
  }
}

export function refusedOutcome(thrown: unknown): StepOutcome {
  if (thrown instanceof EffectRefusal) return { kind: "refused", code: thrown.code, detail: thrown.detail };
  if (thrown instanceof ConstraintViolationError) return { kind: "engine-refused", resourceId: thrown.resourceId };
  return { kind: "engine-refused", resourceId: null };
}

/** What a listed ruling asks of its mechanic: the same words whether it is applied or only checked. */
export function listedParameters(ruling: RefereeRuling, citedAct: string, byCompanion: { actor?: string } = {}): EffectParameters {
  const several = ruling.targets.length > 1;
  return {
    target: none(ruling.target),
    ...(several ? { targets: ruling.targets } : {}),
    ...(ruling.scope === "all_pieces" ? { scope: "all_pieces" } : {}),
    ...(ruling.pieces !== null && ruling.ruling === "cut" ? { pieces: ruling.pieces } : {}),
    ...(ruling.length !== null && ruling.ruling === "extend" ? { length: ruling.length } : {}),
    ...(ruling.spansTo && ruling.spansTo !== "none" && (ruling.ruling === "extend" || ruling.ruling === "move_to" || ruling.ruling === "insert") ? { spansTo: ruling.spansTo } : {}),
    instrument: none(ruling.instrument),
    destination: none(ruling.destination),
    shape: none(ruling.shape),
    degree: none(ruling.degree),
    citedAct,
    ...byCompanion,
  };
}

/** F1: the consequence is a second resolution through the same write path, read against the world as the step's main change left
 *  it, cited from its own words of the step. */
function consequenceOf(loaded: LoadedWorld, resolver: Resolver, referee: Referee, ruling: RefereeRuling, input: StepInput, citedAct: string): Promise<Applied> {
  const consequence = ruling.consequence as Consequence;
  const named = ruling.consequenceValues.length ? ruling.consequenceValues : [`${consequence.entity}.${consequence.property}`];
  const values = named.map((v) => ({ entity: v.split(".")[0], property: v.split(".").slice(1).join(".") }));
  return improvise(loaded, resolver, referee, { values, tier: consequence.tier, direction: consequence.direction }, { ...input, state: readState(loaded) }, ruling.citations.consequence ?? citedAct);
}

/** The step's input. `actor` (B1): the companion's world id when the companion takes the step; absent, the person.
 *  `precedents` (B2): the rulings made before this step, which its confirmation sees too. */
export type StepInput = { problem: string; plan: string; step: string; state: WorldState; actor?: string; precedents?: readonly Precedent[] };

export async function applyRuling(loaded: LoadedWorld, resolver: Resolver, referee: Referee, ruling: RefereeRuling, input: StepInput): Promise<Applied> {
  const citedAct = ruling.citations.ruling ?? input.step;
  const actor = input.actor ?? loaded.world.person.id;
  // Only a step the companion takes names its actor to the mechanic: the person's parameters stay as they were.
  const byCompanion = actor !== loaded.world.person.id ? { actor } : {};
  const resolve = (mechanic: string, parameters: Record<string, unknown>) => resolveSafely(loaded, resolver, mechanic, parameters, actor, input.step);
  // What a step that changes nothing was about, so a later referee can find it by those things (B2).
  const about = Object.fromEntries(Object.entries({ target: none(ruling.target), instrument: none(ruling.instrument), destination: none(ruling.destination) }).filter(([, v]) => v !== undefined));
  if ((EFFECT_KEYS as readonly string[]).includes(ruling.ruling)) {
    const params = listedParameters(ruling, citedAct, byCompanion);
    const parameters = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined));
    const { resolution, thrown } = resolve(ruling.ruling, parameters);
    if (thrown) {
      // F1: a refused listed effect carries no consequence; the proposal is recorded, never applied.
      return { resolution, confirmation: null, outcome: refusedOutcome(thrown), consequence: ruling.consequence ? { skipped: "the listed effect was refused", proposed: ruling.consequence } : null };
    }
    const listed: StepOutcome = { kind: "listed", effect: ruling.ruling as EffectKey, params };
    if (!ruling.consequence) return { resolution, confirmation: null, outcome: listed, consequence: null };
    const c = await consequenceOf(loaded, resolver, referee, ruling, input, citedAct);
    return { resolution, confirmation: null, outcome: { ...listed, consequence: c.outcome }, consequence: { resolution: c.resolution, confirmation: c.confirmation, outcome: c.outcome } };
  }
  if (ruling.ruling === "fails") {
    const why = (none(ruling.why) ?? null) as FailWhy | null;
    const { resolution } = resolve(FAILED_ATTEMPT, { why, target: none(ruling.target) ?? null, property: none(ruling.property) ?? null, citedAct, ...about });
    return { resolution, confirmation: null, outcome: { kind: "failed", why, target: none(ruling.target) ?? null, property: none(ruling.property) ?? null } };
  }
  if (ruling.ruling === "improvise") {
    // G2: the values come from the closed list of declared improvisable values (value, value_2..); the
    // older target + property form still counts when it names a declared one. A step that changes no
    // declared value happens and changes nothing -- it is never proposed to the engine as an
    // undeclared value (run 2 spent 19 steps on exactly those refusals).
    const declared = improvisableValues(loaded.world);
    const named = ruling.values.length ? ruling.values : [`${ruling.target}.${ruling.property}`].filter((v) => declared.includes(v));
    // step-v14: an improvise may carry a consequence, such as what it costs whoever acts, applied after it as a listed effect's is.
    const skipped = ruling.consequence ? { consequence: { skipped: "the improvised act changed nothing", proposed: ruling.consequence } } : {};
    if (!named.length) {
      const { resolution } = resolve(FLAVOUR, { citedAct, undeclared: `${ruling.target}.${ruling.property}`, ...about });
      return { resolution, confirmation: null, outcome: { kind: "flavour" }, ...skipped };
    }
    const values = named.map((v) => ({ entity: v.split(".")[0], property: v.split(".").slice(1).join(".") }));
    const main = await improvise(loaded, resolver, referee, { values, tier: ruling.tier, direction: ruling.direction }, input, citedAct);
    if (!ruling.consequence) return main;
    if (main.outcome.kind !== "improvised") return { ...main, ...skipped };
    const c = await consequenceOf(loaded, resolver, referee, ruling, input, citedAct);
    return { ...main, outcome: { ...main.outcome, consequence: c.outcome }, consequence: { resolution: c.resolution, confirmation: c.confirmation, outcome: c.outcome } };
  }
  const { resolution } = resolve(FLAVOUR, { citedAct, ...about });
  return { resolution, confirmation: null, outcome: { kind: "flavour" } };
}

/**
 * An improvised ruling: declared values, a tier and a direction become ONE bounded improvised resolution
 * through the engine's `improvisedRulingMechanic`, a leg per value (G2: several values when the step does
 * the same to several things). Each value takes its own declared cap for the tier -- the nearest declared
 * tier at or below it -- cut to its headroom (a cap is a ceiling, and the bound would refuse the excess).
 * A tier that requires confirmation gets it from ONE separate referee call covering every value;
 * unconfirmed, each such value is ruled one declared tier down.
 */
export async function improvise(
  loaded: LoadedWorld,
  resolver: Resolver,
  referee: Referee,
  ruling: { values: { entity: string; property: string }[]; tier: string; direction: string },
  input: StepInput,
  citedAct: string
): Promise<Applied> {
  const actor = input.actor ?? loaded.world.person.id;
  const resolve = (mechanic: string, parameters: Record<string, unknown>) => resolveSafely(loaded, resolver, mechanic, parameters, actor, input.step);
  const missing = (slot: string): Applied => {
    const detail = { slot };
    const { resolution } = resolve(FAILED_ATTEMPT, { refused: IMPROVISED_RULING, code: "missing-slot", detail, citedAct, targets: [...new Set(ruling.values.map((v) => v.entity))] });
    return { resolution, confirmation: null, outcome: { kind: "refused", code: "missing-slot", detail } };
  };
  if (ruling.direction === "none") return missing("direction");
  // A ruling that the step does something, with no tier, is the least the world allows: the smallest tier any named
  // value declares (tuning 1627, run 15: refusing it told the NPC its fire-starting step failed, and it gave up the
  // plan that solves the problem). A missing direction is still refused: there is no safe direction.
  if (ruling.tier === "none") {
    const smallest = ruling.values
      .flatMap((v) => findDeclaredTiers(loaded.world, v.entity, v.property).slice(0, 1))
      .map((t) => TIER_KEYS.indexOf(t.key as never))
      .filter((k) => k >= 0);
    if (!smallest.length) return missing("tier");
    ruling = { ...ruling, tier: TIER_KEYS[Math.min(...smallest)] };
  }
  type Plan = { entity: string; name: string; property: string; resourceId: string; value: number; min: number; max: number; tiers: ReturnType<typeof findDeclaredTiers>; index: number };
  const plans: Plan[] = [];
  for (const v of ruling.values) {
    const entity = findEntity(input.state, v.entity);
    const prop = entity?.props[v.property];
    if (!entity || !prop) continue;
    const tiers = findDeclaredTiers(loaded.world, v.entity, v.property);
    const wanted = TIER_KEYS.indexOf(ruling.tier as never);
    let index = -1;
    tiers.forEach((t, k) => {
      if (TIER_KEYS.indexOf(t.key as never) <= wanted) index = k;
    });
    plans.push({ entity: entity.id, name: entity.kind === "person" && !input.state.opposed ? "your" : `${entity.name}'s`, property: prop.key, resourceId: prop.resourceId, value: prop.value, min: prop.min, max: prop.max, tiers, index });
  }
  if (!plans.length) return missing("property");
  let confirmation: Confirmation | null = null;
  const needing = plans.filter((p) => p.index >= 0 && p.tiers[p.index].requiresConfirmation);
  if (needing.length) {
    const sign = ruling.direction === "raise" ? "Raise" : "Lower";
    const list = needing.map((p) => `${p.name} ${p.property.replace(/_/g, " ")} by up to ${p.tiers[p.index].cap}`).join("; ");
    confirmation = await referee.confirm({ ...input, proposal: `${sign} ${list} (tier ${ruling.tier}, the largest).` });
    if (!confirmation.confirmed) for (const p of needing) p.index -= 1;
  }
  const legs = plans
    .filter((p) => p.index >= 0)
    .map((p) => {
      const headroom = ruling.direction === "raise" ? p.max - p.value : p.value - p.min;
      const magnitude = Math.min(p.tiers[p.index].cap, headroom);
      return { ...p, tier: p.tiers[p.index].key, amount: ruling.direction === "raise" ? magnitude : -magnitude };
    });
  const moving = legs.filter((l) => l.amount !== 0);
  const shown = (legs.length ? legs : plans.map((p) => ({ ...p, tier: ruling.tier, amount: 0 }))).map((l) => ({ entity: l.entity, property: l.property, tier: l.tier, amount: l.amount }));
  const outcome: StepOutcome = { kind: "improvised", ...shown[0], ...(shown.length > 1 ? { also: shown.slice(1) } : {}) };
  if (!moving.length) {
    const { resolution } = resolve(FLAVOUR, { citedAct, atBound: plans.map((p) => `${p.entity}.${p.property}`) });
    return { resolution, confirmation, outcome };
  }
  const parameters: Record<string, unknown> = {
    targets: moving.map((l) => ({ entityId: l.resourceId, tier: l.tier, amount: l.amount })),
    rationale: `Improvised ruling, tier ${ruling.tier}: no listed effect fits this step; it ${ruling.direction}s ${moving.map((l) => `${l.entity}.${l.property}`).join(", ")}.`,
    citedAct,
    precedentKey: `${moving.map((l) => `${l.entity}.${l.property}`).join("+")}.${ruling.direction}`,
    ...(confirmation?.confirmed ? { confirmation: confirmation.reference } : {}),
  };
  const { resolution, thrown } = resolve(IMPROVISED_RULING, parameters);
  return { resolution, confirmation, outcome: thrown ? refusedOutcome(thrown) : outcome };
}

/** The closing review's verdict on each judged value, for the next attempt's summary: never a reading (one judge,
 *  one view -- the NPC never sees a judged value's number). "The review ... judged the window's opening achieved." */
function verdictLine(state: WorldState, settled: readonly { value: string; met: boolean }[], clauses: readonly { value: string; kind: "reach" | "keep" }[]): string | null {
  const parts = settled.flatMap(({ value, met }) => {
    const [entityId, ...rest] = value.split(".");
    const e = findEntity(state, entityId);
    if (!e) return [];
    const name = e.kind === "person" ? "your" : `${e.name}'s`;
    const keep = clauses.find((c) => c.value === value)?.kind === "keep";
    const verdict = keep ? (met ? "unharmed" : "harmed") : met ? "achieved" : "not achieved";
    return [`${name} ${rest.join(".").replace(/_/g, " ")} ${verdict}`];
  });
  return parts.length ? `The review of the finished arrangement judged ${parts.join("; ")}.` : null;
}

export function findDeclaredTiers(world: OpposedWorld, entityId: string, key: string): { key: string; cap: number; requiresConfirmation: boolean }[] {
  const entity = [world.scene, world.person, ...(world.opponent ? [world.opponent] : []), ...world.places, ...world.items].find((e) => e.id === entityId);
  const tiers = entity?.properties?.[key]?.improvisable?.tiers ?? [];
  return tiers.map((t) => ({ key: t.key, cap: t.cap, requiresConfirmation: t.requiresConfirmation === true })).sort((a, b) => TIER_KEYS.indexOf(a.key as never) - TIER_KEYS.indexOf(b.key as never));
}

/** What the whole-attempt check and the closing review need from the loop that calls them. */
export interface JudgeContext {
  referee: Referee;
  world: World;
  /** The steps that happened (not refused or failed), in order. */
  acts: ReviewAct[];
  log: RunLog;
  /** The attempt number its records carry. */
  attempt: number;
}

/**
 * Before a solve counts, the whole attempt as written is judged on the prose referee's standard -- the majority of
 * up to three answers, a third only when the first two disagree. It can only veto: the goal must already hold in
 * the engine's state. true when it works or no check chair is configured. Once any attempt has been vetoed
 * (`vetoed`), a later solve needs it unanimous over three answers (run 17c's 2098: a vetoed plan, reworded, passed
 * works/works on the next attempt); the caller keeps that flag.
 */
export async function judgeWholeAttempt(ctx: JudgeContext & { vetoed: boolean }, trigger: "step" | "review"): Promise<boolean> {
  const { referee, world, acts, log, attempt, vetoed } = ctx;
  const ask = () => referee.judgeAttempt({ problem: world.source.problemText, acts });
  const first = await ask();
  if (!first) return true;
  const answers = [first];
  if (vetoed) {
    // after a veto: three of three, the first "fails" ends it
    while (answers.length < 3 && answers[answers.length - 1].works) answers.push((await ask()) as NonNullable<typeof first>);
  } else {
    answers.push((await ask()) as NonNullable<typeof first>);
    if (answers[0].works !== answers[1].works) answers.push((await ask()) as NonNullable<typeof first>);
  }
  const works = vetoed ? answers.length === 3 && answers.every((a) => a.works) : answers.filter((a) => a.works).length * 2 > answers.length;
  log.write({ type: "attempt-check", attempt, trigger, acts: acts.map((a) => ({ ...a })), votes: answers.map((a) => a.answer), citations: answers.map((a) => a.citation), works });
  return works;
}

/**
 * The closing review SETTLES every judged goal clause (a clause on an improvisable value) with one
 * whole-result judgement (owner, 2026-10-17): step consequences still move those values, as evidence the
 * NPC and the records see, but never meet or fail a judged clause on their own. When an attempt ends --
 * DONE, or the step budget -- and the goal does not hold, the referee judges the finished arrangement
 * as the records show it standing, once per judged clause, on the screen's own standard: achieved /
 * not_achieved for a value to reach, unharmed / harmed for a value to keep (a harm clause: no
 * meaningful harm, whatever small debits the steps gave). achieved and unharmed each need a second,
 * separate confirmation; confirmed, a settle_goal resolution records the clause as met. Answers cite
 * the records, never the NPC's account. It does NOT run mid-attempt when the physical clauses hold: the
 * NPC decides when the work is finished, a mid-attempt review would judge unfinished work, cost a
 * referee call per step and give the review many chances per attempt. A physical-only goal still solves
 * mid-step, as ever.
 *
 * "skipped" when the goal already holds; "infra-error" (already logged) when a chair failed to deliver; else the
 * verdict line for the NPC and whether the goal now holds -- the caller runs the whole-attempt check on it.
 */
export async function reviewFinished(
  ctx: JudgeContext & { loaded: LoadedWorld; resolver: Resolver; plan: string },
  trigger: "done" | "step-budget",
  account: string
): Promise<{ kind: "skipped" } | { kind: "infra-error" } | { kind: "reviewed"; verdicts: string | null; goalHolds: boolean }> {
  const { loaded, resolver, referee, world, plan, acts, log, attempt } = ctx;
  if (goalStatus(loaded).holds) return { kind: "skipped" };
  const clauses = judgedClauses(world);
  let reviewed: Awaited<ReturnType<Referee["review"]>>;
  const settled: { value: string; answer: string; votes: string[]; confirmed: boolean; met: boolean }[] = [];
  const resolutions: Resolution[] = [];
  let verdicts: string | null;
  try {
    reviewed = await referee.review({ problem: world.source.problemText, plan, account, state: readState(loaded), clauses, acts });
    for (const c of clauses) {
      const answer = reviewed.answers[c.value] ?? (c.kind === "reach" ? "not_achieved" : "harmed");
      // The MAJORITY of up to three blind answers to the review's own question settles the clause (tuning 1633,
      // run 10: the same records drew achieved 3 of 5 from the review and 1 of 3 from the confirmation; needing
      // two agreeing 'achieved' passed a coin-flip arrangement a quarter of the time, and a first 'not_achieved'
      // was never checked). One blind confirmation always follows; when it disagrees, a third decides.
      const ask = () => referee.confirmReview({ problem: world.source.problemText, plan, account, state: readState(loaded), clauses, acts, clause: c });
      const votes = [answer];
      let deciding = await ask();
      votes.push(deciding.answer);
      if (MET_KEYS.includes(answer) !== deciding.confirmed) {
        deciding = await ask();
        votes.push(deciding.answer);
      }
      const met = deciding.confirmed;
      if (met) {
        const { resolution } = resolveSafely(loaded, resolver, SETTLE_GOAL, { value: c.value, met: true, citedAct: (MET_KEYS.includes(answer) ? reviewed.citations[c.value] : deciding.citation) ?? account, confirmation: deciding.reference });
        resolutions.push(resolution);
      }
      settled.push({ value: c.value, answer, votes, confirmed: met, met });
    }
    verdicts = verdictLine(readState(loaded), settled, clauses);
  } catch (e) {
    if (e instanceof InfraError) {
      log.write({ type: "infra-error", attempt, step: 0, chair: e.chair, tries: e.tries, error: e.lastError });
      return { kind: "infra-error" };
    }
    throw e;
  }
  const goal = goalStatus(loaded);
  const after = readState(loaded);
  log.write({ type: "review", attempt, trigger, account, prompt: reviewed.prompt, answers: reviewed.answers, citations: reviewed.citations, offSource: reviewed.offSource, settled, resolutions, stateAfter: snapshot(after), goal });
  return { kind: "reviewed", verdicts, goalHolds: goal.holds };
}

export async function runProblem(options: RunOptions): Promise<RunResult> {
  const { world, npc, referee, log } = options;
  const readNumbers = Boolean(options.decideStep) && !options.keepBlindReview;
  const maxAttempts = options.maxAttempts ?? MAX_ATTEMPTS;
  const maxSteps = options.maxStepsPerAttempt ?? MAX_STEPS_PER_ATTEMPT;
  log.write({
    type: "run-start",
    worldId: world.id,
    world,
    maxAttempts,
    maxStepsPerAttempt: maxSteps,
    npcSystem: NPC_SYSTEM,
    refereeSystem: REFEREE_SYSTEM,
    wholeAttemptSystem: WHOLE_ATTEMPT_SYSTEM,
    versions: { npcPrompt: NPC_PROMPT_VERSION, refereePrompt: REFEREE_VERSION },
    chairs: options.chairs ?? {},
  });
  const earlier: AttemptSummary[] = [];
  let totalSteps = 0;
  const finish = (outcome: RunResult["outcome"], solvedAtAttempt: number | null, attemptsUsed: number): RunResult => {
    log.write({ type: "run-end", outcome, solvedAtAttempt, attemptsUsed, steps: totalSteps });
    return { worldId: world.id, outcome, solvedAtAttempt, attemptsUsed, steps: totalSteps };
  };

  // One judge, one view: no one in the loop sees a judged value's reading -- not the review (b2a636e), and not the NPC,
  // whose step words the review now reads (JUDGE-AGREEMENT.md).
  const npcHidden: ReadonlySet<string> = new Set(judgedClauses(world).map((c) => c.value));
  // Once any attempt in this problem has been vetoed by the whole-attempt check, a later solve needs it unanimous over
  // three answers (run 17c's 2098: a vetoed plan, reworded, passed works/works on the next attempt).
  let vetoed = false;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const loaded = loadWorld(world);
    const resolver = buildResolver(loaded);
    const start = readState(loaded);
    log.write({ type: "attempt-start", attempt, gameId: loaded.gameId, state: snapshot(start) });
    const messages: ChatMessage[] = [
      { role: "system", content: NPC_SYSTEM },
      { role: "user", content: opening(world, start, attempt, maxAttempts, earlier, npcHidden) },
    ];
    const summary: AttemptSummary = { steps: [], ending: "", last: null, values: null };
    let plan = "";
    let ended: "declared-done" | "abandoned" | "step-budget" | null = null;
    const acts: ReviewAct[] = [];
    /** The whole-attempt check (`judgeWholeAttempt`); a veto is remembered for the rest of the problem. */
    const attemptWorks = async (trigger: "step" | "review"): Promise<boolean> => {
      const works = await judgeWholeAttempt({ referee, world, acts, log, attempt, vetoed }, trigger);
      if (!works) {
        vetoed = true;
        summary.values = [summary.values, "A judgement of the whole attempt, as written, found it would not work."].filter(Boolean).join(" ");
      }
      return works;
    };
    /** The closing review (`reviewFinished`), then the whole-attempt check. Returns the run's end when the review
     *  solves it or a chair failed, else null. */
    const closingReview = async (trigger: "done" | "step-budget", account: string): Promise<RunResult | null> => {
      // With the procedure as referee, code reads the number, so there is nothing left for a blind review to settle.
      if (readNumbers) return null;
      const reviewed = await reviewFinished({ loaded, resolver, referee, world, plan, acts, log, attempt }, trigger, account);
      if (reviewed.kind === "skipped") return null;
      if (reviewed.kind === "infra-error") return finish("infra-error", null, attempt);
      summary.values = reviewed.verdicts;
      if (reviewed.goalHolds) {
        let works: boolean;
        try {
          works = await attemptWorks("review");
        } catch (e) {
          if (e instanceof InfraError) {
            log.write({ type: "infra-error", attempt, step: 0, chair: e.chair, tries: e.tries, error: e.lastError });
            return finish("infra-error", null, attempt);
          }
          throw e;
        }
        if (works) {
          log.write({ type: "attempt-end", attempt, reason: "solved-at-review", goalHolds: true });
          return finish("solved", attempt, attempt);
        }
      }
      return null;
    };

    for (let step = 1; step <= maxSteps && !ended; step++) {
      // A call that failed to deliver is the harness's failure, never the NPC's move: it aborts the
      // problem as infra-error (the caller's retry wrapper has already retried it), spending no step.
      const infra = (e: unknown, chair: string): RunResult => {
        const f = e instanceof InfraError ? e : new InfraError(chair, 1, e instanceof Error ? `${e.name}: ${e.message}` : String(e));
        log.write({ type: "infra-error", attempt, step, chair: f.chair, tries: f.tries, error: f.lastError });
        return finish("infra-error", null, attempt);
      };
      if (options.beforeNpcTurn && (await options.beforeNpcTurn()) === "stop") {
        log.write({ type: "attempt-end", attempt, reason: "abandoned", goalHolds: false });
        return finish("gave_up", null, attempt);
      }
      let reply = "";
      let meta: Record<string, unknown> = {};
      try {
        ({ text: reply, meta } = await npc(messages));
      } catch (e) {
        return infra(e, "npc");
      }
      const parsed: NpcReply = parseNpcReply(reply);
      log.write({ type: "npc-turn", attempt, step, messages: messages.map((m) => ({ ...m })), reply, meta, error: null, parsed });

      if (parsed.kind === "impossible") {
        log.write({ type: "attempt-end", attempt, reason: "impossible", goalHolds: false });
        return finish("gave_up", null, attempt);
      }
      if (parsed.kind === "done") {
        const r = await closingReview("done", parsed.text);
        if (r) return r;
      }
      if (parsed.kind === "done" || parsed.kind === "abandon") {
        ended = parsed.kind === "done" ? "declared-done" : "abandoned";
        summary.ending = parsed.kind === "done" ? "You declared it done; the problem remained unsolved." : `You abandoned it: ${parsed.text}`;
        break;
      }
      if (parsed.kind === "malformed") {
        messages.push({ role: "assistant", content: reply }, { role: "user", content: MALFORMED_REMINDER });
        continue;
      }

      const stepPlan = parsed.plan || plan;
      const before = readState(loaded);
      const input: StepInput = { problem: world.source.problemText, plan: stepPlan, step: parsed.step, state: before, precedents: readPrecedents(loaded) };
      let ruling: RefereeRuling;
      let applied: Applied;
      let procedure: unknown;
      try {
        if (options.decideStep) ({ ruling, applied, procedure } = await options.decideStep({ world, loaded, resolver, input, attempt, step }));
        else {
          ruling = await referee.rule({ ...input, improvisableValues: improvisableValues(world) });
          applied = await applyRuling(loaded, resolver, referee, ruling, input);
        }
      } catch (e) {
        if (e instanceof InfraError) return infra(e, e.chair);
        throw e;
      }
      totalSteps++;
      plan = stepPlan;
      const after = readState(loaded);
      const goal = goalStatus(loaded, { readNumbers });
      const observation = renderObservation(applied.outcome, before, after, { hideValues: npcHidden });
      const o = applied.outcome;
      const note =
        o.kind === "refused" || o.kind === "engine-refused" || o.kind === "failed"
          ? `refused: ${renderOutcome(o, before, after, { hideValues: npcHidden })}`
          : JSON.stringify(snapshot(before).items) === JSON.stringify(snapshot(after).items) && JSON.stringify(snapshot(before).entities) === JSON.stringify(snapshot(after).entities)
            ? "it changed nothing"
            : null;
      summary.steps.push({ text: parsed.step, note });
      if (o.kind !== "refused" && o.kind !== "engine-refused" && o.kind !== "failed" && o.kind !== "no-result") acts.push({ step, text: parsed.step });
      summary.last = observation.split("\n")[0].replace(/^What happened: /, "");
      const { prompt: refereePrompt, ...rulingRecord } = ruling;
      log.write({
        type: "step",
        attempt,
        step,
        plan,
        intent: parsed.step,
        refereePrompt,
        ruling: rulingRecord,
        confirmation: applied.confirmation,
        resolution: applied.resolution,
        consequence: applied.consequence ?? null,
        outcome: applied.outcome,
        observation,
        stateAfter: snapshot(after),
        goal,
        ...(procedure === undefined ? {} : { procedure }),
      });
      if (goal.holds) {
        let works: boolean;
        try {
          works = await attemptWorks("step");
        } catch (e) {
          if (e instanceof InfraError) return infra(e, e.chair);
          throw e;
        }
        if (works) {
          log.write({ type: "attempt-end", attempt, reason: "solved", goalHolds: true });
          return finish("solved", attempt, attempt);
        }
        // The engine's goal holds but the attempt, as written, would not work: the attempt ends there.
        ended = "declared-done";
        summary.ending = "Your steps reached the goal in the world's records; the problem remained unsolved.";
        break;
      }
      messages.push({ role: "assistant", content: reply }, { role: "user", content: observation });
      if (parsed.thenDone !== undefined) {
        // G7b: the reply closed its step with DONE -- the attempt ends as done, after the step.
        const r = await closingReview("done", parsed.thenDone);
        if (r) return r;
        ended = "declared-done";
        summary.ending = "You declared it done; the problem remained unsolved.";
        break;
      }
      if (step === maxSteps) {
        ended = "step-budget";
        summary.ending = `It ran to its limit of ${maxSteps} steps.`;
      }
    }
    if (!ended) {
      ended = "step-budget";
      summary.ending = `It ran to its limit of ${maxSteps} steps.`;
    }
    if (ended === "step-budget") {
      // G9: run 4's 429 finished its pathway on the last step of every attempt and was never reviewed.
      const r = await closingReview("step-budget", "");
      if (r) return r;
    }
    log.write({ type: "attempt-end", attempt, reason: ended, goalHolds: goalStatus(loaded, { readNumbers }).holds });
    earlier.push(summary);
  }
  return finish("exhausted", null, maxAttempts);
}
