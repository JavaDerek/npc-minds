import { buildResolver, EFFECT_KEYS } from "../effects/mechanics.js";
import type { ChatMessage, NpcModel } from "../npc/model.js";
import { ACTIVITY_SCALE, FORESIGHT_QUESTION, foresightReply, MORALITY_SCALE, NPC_ALTERCATION_PROMPT_VERSION, NPC_ALTERCATION_SYSTEM, NPC_MOTIVE_PROMPT_VERSION, NPC_MOTIVE_SYSTEM, parseTogetherReply, TRAIT_SCALES_VERSION } from "../npc/prompt.js";
import { renderObservation, renderState, type Viewer } from "../observe/observe.js";
import { REFEREE_SYSTEM, REFEREE_VERSION } from "../referee/prompt.js";
import { improvisableValues, type Referee, type RefereeRuling } from "../referee/referee.js";
import { readPrecedents } from "../referee/precedent.js";
import { aimMet, opposedWorld, type Altercation, type Contest, type Harm } from "../world/altercation.js";
import { TIER_KEYS } from "../world/schema.js";
import { loadWorld } from "../world/load.js";
import { readState, type WorldState } from "../world/state.js";
import { InfraError } from "../infra/retry.js";
import { applyRuling, emptyResolution, type Applied } from "./run.js";
import { actMargin, ALTERNATIVES_QUESTION, choose, DECIDE_VERSION, didThis, HELD_BACK, otherWeight, probe, touchesStakes, valueOf, type DecideOptions } from "./decide.js";
import { snapshot, type RunLog } from "./runLog.js";

/**
 * An altercation (plan 2026-11-03, step 4): two minds in ONE shared world, set against each other, turn about. Harm is not a
 * rule here: an attack is an unlisted act, ruled like any other by the same referee and applied through the same applyRuling ->
 * resolver.resolve() path, remembered as precedent. Each mind has its own prompt, problem and message history, and perceives the
 * other only as what the other said and did, rendered from engine state from its own body.
 *
 * Code ends it: the moment either body's `endsOn` value is at its minimum, read from state. There is no closing review and no
 * whole-attempt check, because there is no puzzle to have solved. As in runTogether, nothing here may crash a turn.
 *
 * With aims (Derek, 2026-11-05), giving up or calling it over is an offer: the other hears it and decides on their own turn, and it
 * is over when both stand by theirs at once (`settled`) or someone falls. Each aim is scored at the end and ends nothing itself.
 */
export interface AltercationOptions {
  setup: Altercation;
  minds: { person: NpcModel; opponent: NpcModel };
  referee: Referee;
  log: RunLog;
  maxRounds?: number;
  /** Who moves first; the person unless told otherwise. */
  first?: Viewer;
  chairs?: Record<string, string>;
  /** Which seats say what they expect the other to do before each choice stands; none unless told. Off by default, because it changes what a mind is asked. */
  foresee?: readonly Viewer[];
  /** The die for a contest, 0 up to 1; Math.random unless told otherwise. */
  rng?: () => number;
  /** Which seats choose by propose, rule in a probe, choose (docs/DESIGN-2026-11-05-MIXED-RIVAL.md); none unless told, and only in a room with stakes. */
  decide?: DecideOptions;
}

export interface AltercationResult {
  worldId: string;
  outcome: "fallen" | "stood-down" | "settled" | "out-of-rounds" | "infra-error";
  rounds: number;
  steps: number;
  fallen: string[];
  stoodDown: string | null;
  /** Whether each fighter's aim holds at the end, by id, when the room declares aims. */
  aims?: Record<string, boolean>;
}

export const MAX_ALTERCATION_ROUNDS = 20;
export const ALTERCATION_MALFORMED_REMINDER = "Your reply did not begin with SAY:, PLAN:, STEP:, DONE: or IMPOSSIBLE:. Reply in that form.";

export function landChance(contest: Contest, mine: number, theirs: number): number {
  return Math.min(contest.max, Math.max(contest.min, contest.base + contest.perPoint * (mine - theirs)));
}

/** Read from the ruling's closed keys and state: the step would lower a value of the other body, or take what the other holds. */
export function isContested(ruling: RefereeRuling, before: WorldState, otherId: string): boolean {
  const owns = (value: string) => value.split(".")[0] === otherId;
  if (ruling.ruling === "improvise" && ruling.direction === "lower" && (ruling.values.length ? ruling.values.some(owns) : ruling.target === otherId)) return true;
  if (ruling.consequence?.direction === "lower" && (ruling.consequenceValues.length ? ruling.consequenceValues.some(owns) : ruling.consequence.entity === otherId)) return true;
  if ((EFFECT_KEYS as readonly string[]).includes(ruling.ruling) && ruling.destination !== otherId) return ruling.targets.some((t) => before.items.find((i) => i.id === t)?.at.id === otherId);
  return false;
}

export const lowerTier = (a: string, b: string): string => (TIER_KEYS.indexOf(a as never) <= TIER_KEYS.indexOf(b as never) ? a : b);

/** The most a blow can hurt: the limit of the instrument the referee named, if the actor holds it; otherwise bare hands. */
export function harmAllowed(harm: Harm, instrument: string, actorId: string, state: Pick<WorldState, "items">): { allowed: string; instrument: string | null } {
  const thing = state.items.find((i) => i.id === instrument && i.at.id === actorId && !(i.join === "attached" && !i.joinedTo));
  if (!thing) return { allowed: harm.unarmed, instrument: null };
  return { allowed: harm.items[thing.origin ?? thing.id] ?? harm.unarmed, instrument: thing.id };
}

/** The ruling with its size held to the limit, where it lowers the value the fight ends on of the other body. */
function limitHarm(ruling: RefereeRuling, allowed: string, endsOn: string, otherId: string): RefereeRuling {
  const onEnd = `${otherId}.${endsOn}`;
  const blow = ruling.ruling === "improvise" && ruling.direction === "lower" && (ruling.values.length ? ruling.values.includes(onEnd) : ruling.target === otherId && ruling.property === endsOn);
  const side = ruling.consequence?.direction === "lower" && (ruling.consequenceValues.length ? ruling.consequenceValues.includes(onEnd) : ruling.consequence.entity === otherId && ruling.consequence.property === endsOn);
  return {
    ...ruling,
    ...(blow && ruling.tier !== "none" ? { tier: lowerTier(ruling.tier, allowed) } : {}),
    ...(side && ruling.consequence ? { consequence: { ...ruling.consequence, tier: lowerTier(ruling.consequence.tier, allowed) } } : {}),
  };
}

/** A thing the step lets go of goes to no one's hands: a listed move of only such things to a body goes to the room instead. */
function droppedInstead(ruling: RefereeRuling, sceneId: string, before: WorldState): RefereeRuling {
  const bodies = [before.person.id, before.companion?.id];
  const onlyReleased = ruling.targets.length > 0 && ruling.targets.every((t) => ruling.released.includes(t));
  return ruling.ruling === "move_to" && onlyReleased && bodies.includes(ruling.destination) ? { ...ruling, destination: sceneId } : ruling;
}

export async function runAltercation(options: AltercationOptions): Promise<AltercationResult> {
  const { setup, referee, log } = options;
  const maxRounds = options.maxRounds ?? MAX_ALTERCATION_ROUNDS;
  const rng = options.rng ?? Math.random;
  const world = opposedWorld(setup.world, setup.opponent);
  const loaded = loadWorld(world, { opponent: setup.opponent });
  const npcSystem = setup.aims ? NPC_MOTIVE_SYSTEM : NPC_ALTERCATION_SYSTEM;
  const resolver = buildResolver(loaded);
  log.write({
    type: "altercation-start",
    worldId: world.id,
    world: setup.world,
    opponent: setup.opponent,
    endsOn: setup.endsOn,
    gameId: loaded.gameId,
    state: snapshot(readState(loaded)),
    maxRounds,
    npcSystem,
    ...(setup.traits ? { traits: setup.traits } : {}),
    refereeSystem: REFEREE_SYSTEM,
    versions: { npcPrompt: setup.aims ? NPC_MOTIVE_PROMPT_VERSION : NPC_ALTERCATION_PROMPT_VERSION, refereePrompt: REFEREE_VERSION, ...(setup.traits ? { traitScales: TRAIT_SCALES_VERSION } : {}) },
    chairs: options.chairs ?? {},
  });

  const seat = (kind: Viewer, id: string, name: string, npc: NpcModel, problem: string) => ({ kind, id, name, npc, problem, plan: "", messages: [{ role: "system", content: npcSystem }] as ChatMessage[], pending: [problem] as string[], opened: false, stopped: false });
  const character = (t?: { morality?: number; activity?: number }) => [...(t?.morality === undefined ? [] : [MORALITY_SCALE[t.morality]]), ...(t?.activity === undefined ? [] : [ACTIVITY_SCALE[t.activity]])];
  const seats = [seat("person", world.person.id, world.person.name, options.minds.person, world.source.problemText), seat("companion", setup.opponent.id, setup.opponent.name, options.minds.opponent, setup.opponent.problem)];
  seats[0].pending.push(...character(setup.traits?.person));
  seats[1].pending.push(...character(setup.traits?.opponent));
  if (options.first === "companion") seats.reverse();

  let rounds = 0;
  let steps = 0;
  const finish = (outcome: AltercationResult["outcome"], fallen: string[] = [], stoodDown: string | null = null): AltercationResult => {
    const state = readState(loaded);
    const aims = setup.aims ? { aims: { [world.person.id]: aimMet(setup.aims.person, state), [setup.opponent.id]: aimMet(setup.aims.opponent, state) } } : {};
    log.write({ type: "altercation-end", outcome, rounds, steps, fallen, stoodDown, ...aims });
    return { worldId: world.id, outcome, rounds, steps, fallen, stoodDown, ...aims };
  };
  const infra = (e: unknown, chair: string): AltercationResult => {
    const f = e instanceof InfraError ? e : new InfraError(chair, 1, e instanceof Error ? `${e.name}: ${e.message}` : String(e));
    log.write({ type: "infra-error", attempt: 1, step: steps, chair: f.chair, tries: f.tries, error: f.lastError });
    return finish("infra-error");
  };
  const fallen = (): string[] => {
    const s = readState(loaded);
    return [s.person, s.companion]
      .filter((b) => {
        const p = b?.props[setup.endsOn];
        return p !== undefined && p.value <= p.min;
      })
      .map((b) => b?.id as string);
  };

  for (let round = 1; round <= maxRounds; round++) {
    rounds = round;
    for (const me of seats) {
      const other = seats.find((s) => s !== me) as (typeof seats)[number];
      if (!me.opened) {
        me.pending.push(`How things stand:\n${renderState(readState(loaded), { viewer: me.kind })}`);
        me.opened = true;
      }
      me.messages.push({ role: "user", content: me.pending.join("\n\n") });
      me.pending = [];
      let reply = "";
      let meta: Record<string, unknown> = {};
      try {
        ({ text: reply, meta } = await me.npc(me.messages));
      } catch (e) {
        return infra(e, me.id);
      }
      let parsed = parseTogetherReply(reply);
      if (options.foresee?.includes(me.kind) && (parsed.kind === "step" || parsed.kind === "done" || parsed.kind === "impossible")) {
        const draft = reply;
        try {
          me.messages.push({ role: "assistant", content: draft }, { role: "user", content: FORESIGHT_QUESTION });
          const { text: forecast } = await me.npc(me.messages);
          me.messages.push({ role: "assistant", content: forecast }, { role: "user", content: foresightReply(forecast) });
          ({ text: reply, meta } = await me.npc(me.messages));
          log.write({ type: "altercation-foresight", round, actor: me.id, draft, forecast, final: reply });
        } catch (e) {
          return infra(e, me.id);
        }
        parsed = parseTogetherReply(reply);
      }
      const say = parsed.say ?? null;
      log.write({ type: "altercation-turn", round, actor: me.id, messages: me.messages.map((m) => ({ ...m })), reply, meta, parsed, say });
      me.messages.push({ role: "assistant", content: reply });
      if (say) other.pending.push(`${me.name} says: "${say}"`);

      let chosenRuling: RefereeRuling | null = null;
      if (options.decide?.seats.includes(me.kind) && setup.stakes && parsed.kind === "step") {
        const stakes = setup.stakes;
        const t = (me.kind === "person" ? setup.traits?.person : setup.traits?.opponent) ?? {};
        const weight = otherWeight(t);
        const margin = actMargin(t);
        const candidates: { step: string; ruling: RefereeRuling; chance: number; value: number; touched: boolean }[] = [];
        try {
          const want = Math.max(0, options.decide.candidates - 1);
          const steps = [parsed.step];
          if (want > 0) {
            me.messages.push({ role: "user", content: ALTERNATIVES_QUESTION(want) });
            const { text } = await me.npc(me.messages);
            me.messages.push({ role: "assistant", content: text });
            for (const line of text.split("\n")) {
              const p = parseTogetherReply(line);
              if (p.kind === "step" && p.step && !steps.includes(p.step) && steps.length < options.decide.candidates) steps.push(p.step);
            }
          }
          for (const step of steps) {
            const before = readState(loaded);
            const input = { problem: me.problem, plan: parsed.plan || me.plan, step, state: before, actor: me.id, precedents: readPrecedents(loaded) };
            const ruling = await referee.rule({ ...input, improvisableValues: improvisableValues(world) });
            const read = (id: string) => [before.person, before.companion].find((b) => b?.id === id)?.props[setup.contest?.value ?? ""]?.value ?? 0;
            const chance = setup.contest && isContested(ruling, before, other.id) ? landChance(setup.contest, read(me.id), read(other.id)) : 1;
            const cap = setup.harm ? harmAllowed(setup.harm, ruling.instrument, me.id, before) : null;
            const limited = droppedInstead(cap ? limitHarm(ruling, cap.allowed, setup.endsOn, other.id) : ruling, before.scene.id, before);
            const after = await probe(async () => {
              await applyRuling(loaded, resolver, referee, limited, input);
              return readState(loaded);
            });
            candidates.push({ step, ruling, chance, value: chance * valueOf(before, after, me.id, other.id, stakes, weight), touched: touchesStakes(before, after, stakes) });
          }
        } catch (e) {
          return infra(e, e instanceof InfraError ? e.chair : me.id);
        }
        const touched = candidates.some((c) => c.touched);
        const chosen = choose([...candidates.map((c) => c.value), 0], margin, touched);
        log.write({ type: "altercation-decision", round, actor: me.id, version: DECIDE_VERSION, weight, margin, touched, chosen, candidates: [...candidates.map(({ step, ruling, chance, value, touched: t }) => ({ step, ruling: (({ prompt: _p, ...r }) => r)(ruling), chance, value, touched: t })), { step: null, value: 0 }] });
        const pick = candidates[chosen];
        if (!pick) {
          me.pending.push(HELD_BACK);
          continue;
        }
        parsed = { ...parsed, step: pick.step };
        chosenRuling = pick.ruling;
        me.pending.push(didThis(pick.step));
      }

      if (parsed.kind === "impossible" || parsed.kind === "done") {
        if (!setup.aims) return finish("stood-down", [], me.id);
        me.stopped = true;
        if (other.stopped) return finish("settled", [], me.id);
        other.pending.push(parsed.kind === "impossible" ? `${me.name} gives up: "${parsed.text}"` : `${me.name} considers this over: "${parsed.text}"`);
        continue;
      }
      if (parsed.kind === "malformed") {
        me.pending.push(ALTERCATION_MALFORMED_REMINDER);
        continue;
      }
      if (parsed.kind === "say") continue;

      me.stopped = false;
      me.plan = parsed.plan || me.plan;
      const before = readState(loaded);
      const input = { problem: me.problem, plan: me.plan, step: parsed.step, state: before, actor: me.id, precedents: readPrecedents(loaded) };
      let ruling: RefereeRuling;
      let applied: Applied;
      let contest: { value: string; chance: number; roll: number; landed: boolean } | null = null;
      let harmCap: { allowed: string; instrument: string | null } | null = null;
      const released: string[] = [];
      try {
        ruling = chosenRuling ?? (await referee.rule({ ...input, improvisableValues: improvisableValues(world) }));
        if (setup.contest && isContested(ruling, before, other.id)) {
          const { value } = setup.contest;
          const read = (id: string) => [before.person, before.companion].find((b) => b?.id === id)?.props[value]?.value ?? 0;
          const chance = landChance(setup.contest, read(me.id), read(other.id));
          const roll = rng();
          contest = { value, chance, roll, landed: roll < chance };
        }
        if (setup.harm) harmCap = harmAllowed(setup.harm, ruling.instrument, me.id, before);
        const limited = droppedInstead(harmCap ? limitHarm(ruling, harmCap.allowed, setup.endsOn, other.id) : ruling, before.scene.id, before);
        // A blow that does not land changes nothing, so it writes nothing and is no precedent for the next one.
        applied = contest && !contest.landed ? { outcome: { kind: "evaded", by: other.id }, resolution: emptyResolution(), confirmation: null } : await applyRuling(loaded, resolver, referee, limited, input);
        // Thrown or dropped, on a hit or a miss: it is out of the hand. What failed or was refused did not happen.
        if (applied.outcome.kind !== "failed" && applied.outcome.kind !== "refused") {
          for (const id of ruling.released) {
            if (readState(loaded).items.find((i) => i.id === id)?.at.id !== me.id) continue;
            const drop: RefereeRuling = { ...ruling, ruling: "move_to", target: id, targets: [id], scope: "none", spansTo: "none", instrument: "none", destination: before.scene.id, consequence: null, consequenceValues: [], citations: { ...ruling.citations, ruling: ruling.citations.released ?? ruling.citations.ruling } };
            const dropped = await applyRuling(loaded, resolver, referee, drop, input);
            if (dropped.outcome.kind === "listed") released.push(id);
          }
        }
      } catch (e) {
        if (e instanceof InfraError) return infra(e, e.chair);
        throw e;
      }
      steps++;
      const after = readState(loaded);
      const mine = renderObservation(applied.outcome, before, after, { viewer: me.kind }, released);
      const theirs = renderObservation(applied.outcome, before, after, { viewer: other.kind, byOther: me.name }, released);
      me.pending.push(mine);
      other.pending.push(`${me.name} did: ${parsed.step}\n${theirs}`);
      const { prompt: refereePrompt, ...rulingRecord } = ruling;
      log.write({ type: "altercation-step", round, step: steps, actor: me.id, plan: me.plan, intent: parsed.step, refereePrompt, ruling: rulingRecord, contest, harmCap, released, confirmation: applied.confirmation, resolution: applied.resolution, consequence: applied.consequence ?? null, outcome: applied.outcome, views: { [me.id]: mine, [other.id]: theirs }, stateAfter: snapshot(after) });
      const down = fallen();
      if (down.length) return finish("fallen", down);
      if (parsed.thenDone !== undefined) {
        if (!setup.aims) return finish("stood-down", [], me.id);
        me.stopped = true;
        if (other.stopped) return finish("settled", [], me.id);
        other.pending.push(`${me.name} considers this over: "${parsed.thenDone}"`);
      }
    }
  }
  return finish("out-of-rounds");
}
