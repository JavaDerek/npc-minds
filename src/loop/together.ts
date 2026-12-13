import { buildResolver } from "../effects/mechanics.js";
import type { ChatMessage, NpcModel } from "../npc/model.js";
import { NPC_TOGETHER_PROMPT_VERSION, NPC_TOGETHER_SYSTEM, parseTogetherReply, type TogetherReply } from "../npc/prompt.js";
import { renderObservation, renderState } from "../observe/observe.js";
import { REFEREE_SYSTEM, REFEREE_VERSION, WHOLE_ATTEMPT_SYSTEM } from "../referee/prompt.js";
import { improvisableValues, type Referee, type RefereeRuling, type ReviewAct } from "../referee/referee.js";
import { goalStatus, judgedClauses } from "../world/goal.js";
import { COMPANION_ID, loadWorld } from "../world/load.js";
import type { World } from "../world/schema.js";
import { readState } from "../world/state.js";
import { InfraError } from "../infra/retry.js";
import { readPrecedents } from "../referee/precedent.js";
import { applyRuling, judgeWholeAttempt, reviewFinished, type Applied } from "./run.js";
import { snapshot, type RunLog } from "./runLog.js";

/**
 * Together mode (owner, 2026-10-31): a human companion joins the NPC in ONE shared world and works WITH it on the
 * problem. It is a look, never a measurement: every measured number comes from runProblem, with nobody else in
 * the room, and nothing here changes it.
 *
 * The world is loaded once and never reset (DESIGN §2a's timed variant): what either person does stays done, so
 * there are no attempts. Each round:
 *
 *   human-wait (the shared world from the companion's body, and what the NPC last said) -> the human's turn -> the NPC's turn
 *
 * A say goes to the NPC verbatim, with no referee. An act is ruled by the same referee.rule and applied through the
 * same applyRuling -> resolver.resolve() path as an NPC step, and the NPC sees it rendered from engine state. The
 * goal is checked by code after every act; a solve still needs the whole-attempt check (and, on the NPC's DONE, the
 * closing review), each over both people's acts, the human's prefixed "Your companion: ".
 *
 * NOTHING HERE MAY CRASH A TURN, as in runProblem: a malformed reply draws a reminder, a chair that fails to
 * deliver ends the session as infra-error, and a seat that rejects ends it as "ended".
 */
export type HumanTurn = { kind: "say"; text: string } | { kind: "act"; text: string } | { kind: "end" };

export interface HumanPrompt {
  round: number;
  /** What the NPC said to the companion on its last turn (its SAY:), or null. */
  npcSaid: string | null;
  /** renderState of the shared world from the companion's own body (B1), with judged values hidden, as the NPC's is. */
  view: string;
}

export type HumanSeat = (prompt: HumanPrompt) => Promise<HumanTurn>;

export interface TogetherOptions {
  world: World;
  npc: NpcModel;
  referee: Referee;
  human: HumanSeat;
  log: RunLog;
  maxRounds?: number;
  chairs?: Record<string, string>;
}

export interface TogetherResult {
  worldId: string;
  outcome: "solved" | "gave_up" | "ended" | "out-of-rounds" | "infra-error";
  rounds: number;
  steps: number;
}

export const MAX_ROUNDS = 20;

/** Every review and check record in together mode carries attempt 1: there is one shared world and no attempts. */
const ATTEMPT = 1;

export const TOGETHER_MALFORMED_REMINDER = "Your reply did not begin with SAY:, PLAN:, STEP:, DONE: or IMPOSSIBLE:. Reply in that form.";
export const COMPANION_ACT_PREFIX = "Your companion: ";
const UNSETTLED_DONE = "You declared it done; the problem remains unsolved.";
const VETOED = "A judgement of the whole attempt, as written, found it would not work.";
/** Told on DONE (or at the end of the rounds) when the goal holds, a check already vetoed it, and no act came since. */
export const VETO_STANDS = "That judgement of the whole attempt stands: no act has been taken since it found the attempt would not work.";

const refused = (o: Applied["outcome"]) => o.kind === "refused" || o.kind === "engine-refused" || o.kind === "failed";

export async function runTogether(options: TogetherOptions): Promise<TogetherResult> {
  const { world, npc, referee, human, log } = options;
  const maxRounds = options.maxRounds ?? MAX_ROUNDS;
  // B1 (D2): the companion has a body of its own, standing with the NPC; its acts are its own.
  const loaded = loadWorld(world, { companion: true });
  const resolver = buildResolver(loaded);
  const hidden: ReadonlySet<string> = new Set(judgedClauses(world).map((c) => c.value));
  const problem = world.source.problemText;
  log.write({
    type: "together-start",
    worldId: world.id,
    world,
    gameId: loaded.gameId,
    companion: true,
    state: snapshot(readState(loaded)),
    maxRounds,
    npcSystem: NPC_TOGETHER_SYSTEM,
    refereeSystem: REFEREE_SYSTEM,
    wholeAttemptSystem: WHOLE_ATTEMPT_SYSTEM,
    versions: { npcPrompt: NPC_TOGETHER_PROMPT_VERSION, refereePrompt: REFEREE_VERSION },
    chairs: options.chairs ?? {},
  });

  let rounds = 0;
  let steps = 0;
  let plan = "";
  let vetoed = false;
  /** How many acts the last whole-attempt check judged. Nothing resets in a shared world, so a vetoed record stays
   *  standing with the goal holding; it is judged again only once the acts have grown (a refused act adds none). */
  let checkedAt = -1;
  let npcSaid: string | null = null;
  const acts: ReviewAct[] = [];
  const messages: ChatMessage[] = [{ role: "system", content: NPC_TOGETHER_SYSTEM }];
  /** What the NPC's next user message will say: the opening, then whatever happened since its last reply. */
  let pending: string[] = [problem];
  let opened = false;

  const finish = (outcome: TogetherResult["outcome"]): TogetherResult => {
    log.write({ type: "together-end", outcome, rounds, steps });
    return { worldId: world.id, outcome, rounds, steps };
  };
  const infra = (e: unknown, chair: string, step: number): TogetherResult => {
    const f = e instanceof InfraError ? e : new InfraError(chair, 1, e instanceof Error ? `${e.name}: ${e.message}` : String(e));
    log.write({ type: "infra-error", attempt: ATTEMPT, step, chair: f.chair, tries: f.tries, error: f.lastError });
    return finish("infra-error");
  };
  /** The whole-attempt check over both people's acts; a veto is remembered, and the NPC is told the verdict. */
  const checkWorks = async (trigger: "step" | "review"): Promise<boolean> => {
    checkedAt = acts.length;
    const works = await judgeWholeAttempt({ referee, world, acts, log, attempt: ATTEMPT, vetoed }, trigger);
    if (!works) {
      vetoed = true;
      pending.push(VETOED);
    }
    return works;
  };
  /** One act by either person: ruled as that person's, applied through the resolver naming them, observed from state.
   *  Throws InfraError. */
  const act = async (words: string, actPlan: string, actor: string) => {
    const before = readState(loaded);
    const input = { problem, plan: actPlan, step: words, state: before, actor, precedents: readPrecedents(loaded) };
    const ruling: RefereeRuling = await referee.rule({ ...input, improvisableValues: improvisableValues(world) });
    const applied = await applyRuling(loaded, resolver, referee, ruling, input);
    steps++;
    const after = readState(loaded);
    const observation = renderObservation(applied.outcome, before, after, { hideValues: hidden });
    const { prompt: refereePrompt, ...rulingRecord } = ruling;
    return { applied, observation, after, goal: goalStatus(loaded), refereePrompt, ruling: rulingRecord };
  };
  /** Whether the whole-attempt check has anything new to judge: the goal holds and the acts grew since the last one. */
  const unjudged = () => acts.length > checkedAt;
  /** The closing review, then the check: "solved", "infra-error", or null to play on. When the goal already holds the
   *  review is skipped (as in runProblem); the check then runs only on acts it has not judged, else its veto stands. */
  const review = async (trigger: "done" | "step-budget", account: string): Promise<TogetherResult | null> => {
    const reviewed = await reviewFinished({ loaded, resolver, referee, world, plan, acts, log, attempt: ATTEMPT }, trigger, account);
    if (reviewed.kind === "infra-error") return finish("infra-error");
    if (reviewed.kind === "skipped") {
      if (!unjudged()) {
        pending.push(VETO_STANDS);
        return null;
      }
    } else {
      if (reviewed.verdicts) pending.push(reviewed.verdicts);
      if (!reviewed.goalHolds) return null;
    }
    try {
      if (await checkWorks("review")) return finish("solved");
    } catch (e) {
      if (e instanceof InfraError) return infra(e, e.chair, 0);
      throw e;
    }
    return null;
  };

  for (let round = 1; round <= maxRounds; round++) {
    rounds = round;
    // ---- the human's turn
    // The shared world from the companion's own body: its hands are "your hands".
    const view = renderState(readState(loaded), { hideValues: hidden, viewer: "companion" });
    // `step` is the number the next act will take, so wireChairs logs this turn's referee exchanges against it.
    log.write({ type: "human-wait", round, step: steps + 1, npcSaid, view });
    let turn: HumanTurn;
    try {
      turn = await human({ round, npcSaid, view });
    } catch {
      turn = { kind: "end" };
    }
    if (turn.kind === "end") {
      log.write({ type: "human-turn", round, kind: "end", text: "" });
      return finish("ended");
    }
    if (turn.kind === "say") {
      log.write({ type: "human-turn", round, kind: "say", text: turn.text });
      pending.push(`Your companion says: "${turn.text}"`);
    } else {
      let r: Awaited<ReturnType<typeof act>>;
      try {
        r = await act(turn.text, "", COMPANION_ID);
      } catch (e) {
        if (e instanceof InfraError) return infra(e, e.chair, round);
        throw e;
      }
      if (!refused(r.applied.outcome)) acts.push({ step: steps, text: `${COMPANION_ACT_PREFIX}${turn.text}` });
      log.write({
        type: "human-turn",
        round,
        step: steps,
        kind: "act",
        text: turn.text,
        refereePrompt: r.refereePrompt,
        ruling: r.ruling,
        confirmation: r.applied.confirmation,
        resolution: r.applied.resolution,
        consequence: r.applied.consequence ?? null,
        outcome: r.applied.outcome,
        observation: r.observation,
        stateAfter: snapshot(r.after),
        goal: r.goal,
      });
      pending.push(`Your companion did: ${turn.text}\n${r.observation}`);
      if (r.goal.holds && unjudged()) {
        try {
          if (await checkWorks("step")) return finish("solved");
        } catch (e) {
          if (e instanceof InfraError) return infra(e, e.chair, round);
          throw e;
        }
      }
    }

    // ---- the NPC's turn
    if (!opened) {
      // the opening: the problem, what the companion did first, then how things stand after it
      pending.push(`How things stand:\n${renderState(readState(loaded), { hideValues: hidden })}`);
      opened = true;
    }
    messages.push({ role: "user", content: pending.join("\n\n") });
    pending = [];
    let reply = "";
    let meta: Record<string, unknown> = {};
    try {
      ({ text: reply, meta } = await npc(messages));
    } catch (e) {
      return infra(e, "npc", round);
    }
    const parsed: TogetherReply = parseTogetherReply(reply);
    npcSaid = parsed.say ?? null;
    // step: the number this turn's act would take (as in runProblem), so its exchanges join its step record.
    log.write({ type: "npc-turn", attempt: ATTEMPT, step: steps + 1, messages: messages.map((m) => ({ ...m })), reply, meta, error: null, parsed, say: npcSaid });
    messages.push({ role: "assistant", content: reply });

    if (parsed.kind === "impossible") return finish("gave_up");
    if (parsed.kind === "malformed") {
      pending.push(TOGETHER_MALFORMED_REMINDER);
      continue;
    }
    if (parsed.kind === "say") continue;
    if (parsed.kind === "done") {
      const end = await review("done", parsed.text);
      if (end) return end;
      pending.push(UNSETTLED_DONE);
      continue;
    }

    const stepPlan = parsed.plan || plan;
    let r: Awaited<ReturnType<typeof act>>;
    try {
      r = await act(parsed.step, stepPlan, world.person.id);
    } catch (e) {
      if (e instanceof InfraError) return infra(e, e.chair, round);
      throw e;
    }
    plan = stepPlan;
    if (!refused(r.applied.outcome)) acts.push({ step: steps, text: parsed.step });
    log.write({
      type: "step",
      attempt: ATTEMPT,
      step: steps,
      plan,
      intent: parsed.step,
      refereePrompt: r.refereePrompt,
      ruling: r.ruling,
      confirmation: r.applied.confirmation,
      resolution: r.applied.resolution,
      consequence: r.applied.consequence ?? null,
      outcome: r.applied.outcome,
      observation: r.observation,
      stateAfter: snapshot(r.after),
      goal: r.goal,
    });
    pending.push(r.observation);
    if (r.goal.holds && unjudged()) {
      try {
        if (await checkWorks("step")) return finish("solved");
      } catch (e) {
        if (e instanceof InfraError) return infra(e, e.chair, round);
        throw e;
      }
    }
    if (parsed.thenDone !== undefined) {
      const end = await review("done", parsed.thenDone);
      if (end) return end;
      pending.push(UNSETTLED_DONE);
    }
  }
  // G9's lesson: work finished on the last turn is still reviewed before the session ends.
  const end = await review("step-budget", "");
  if (end) return end;
  return finish("out-of-rounds");
}
