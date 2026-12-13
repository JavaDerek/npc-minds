import type { OpposedWorld } from "../world/altercation.js";
import { randomUUID } from "node:crypto";
import { createTurnReader, type ReaderQuestion, type ReaderResult, type ReaderSource, type ReaderTransport } from "run-dmcp";
import { EFFECT_KEYS, DEGREES, CUT_PIECES_MIN, CUT_PIECES_MAX, MAX_NAMED_TARGETS, LENGTH_KEYS_CM } from "../effects/mechanics.js";
import { SHAPES, SYSTEM_KEYS } from "../world/load.js";
import { TIER_KEYS } from "../world/schema.js";
import type { JudgedClause } from "../world/judged.js";
import type { WorldState } from "../world/state.js";
import { renderState, type FailWhy } from "../observe/observe.js";
import { renderPrecedents, type Precedent } from "./precedent.js";
import { CONTEXT_PREFIX, buildRefereePrompt } from "./prompt.js";
import { InfraError } from "../infra/retry.js";

/**
 * The referee rules ONE step (DESIGN §2, §5): a model call through run-dmcp's `createTurnReader`, which
 * owns the closed keys, the verbatim citation rule, the safe defaults and the fallback ladder. This
 * module owns the questions and what the keys mean, and one more check the engine cannot make for it:
 * WHICH source an answer may cite. Every answer must cite the step's own words (a property may instead
 * cite the target's own description); an answer cited from the context -- the problem, the state, the
 * plan -- is treated as unanswered and reported. Code verifies that a citation is verbatim and from an
 * allowed source; it never decides whether the quote justifies the key (CLAUDE.md).
 */
export const STEP_SOURCE_ID = "step";
/** B2: the rulings already made in this world. Context, never citable: an answer still rests on the step's own words. */
export const PRECEDENTS_SOURCE_ID = `${CONTEXT_PREFIX}earlier rulings`;
/** G1: the world's records -- the state rendered from the engine -- citable in a closing review only. */
export const RECORDS_SOURCE_ID = "records";
/** G10 (2026-10-17): the review asks the screen's own question of the finished whole -- does it achieve
 *  what the value measures? -- not whether it beats its steps' credit (that form answered none on 22 of
 *  27 reviews in runs 3 and 4, including 1850 at 9 of 10). The direction is the goal's, from code. */
export const REVIEW_KEYS = { reach: ["achieved", "not_achieved"], keep: ["unharmed", "harmed"] } as const;
/** The answers that settle a judged clause as met, once a separate call confirms them. */
export const MET_KEYS: readonly string[] = ["achieved", "unharmed"];

export const NONE = "none";

export const RULING_KEYS = [...EFFECT_KEYS, "improvise", "flavour", "fails"] as const;
export type RulingKey = (typeof RULING_KEYS)[number];
export const FAIL_KEYS: readonly FailWhy[] = ["unlisted_item", "lacks_property", "breaks_constraint", "unsafe"];
export const DIRECTION_KEYS = ["raise", "lower"] as const;

const CITE = `Cite the words of the step (source "${STEP_SOURCE_ID}") your answer rests on. If the question does not apply to this step, answer none, citing the step's first word.`;
/**
 * step-v15 (Derek, 2026-11-06): a consequence, its tier and its direction may also cite the description of the tool or target the step
 * names, as `property` may cite its target's. The 2026-11-06 probe found 40 of 58 lost costs named and cited from the radio's description,
 * where the room states the cost ("Ash's nation would bear the dead, the wounded and the cost"), and refused as off source.
 */
export const CITE_CONSEQUENCE = `Cite the words of the step (source "${STEP_SOURCE_ID}"), or of the description of the tool or the target the step names (source "desc:<that item>"), that your answer rests on. If the question does not apply to this step, answer none, citing the step's first word.`;
/** The questions CITE_CONSEQUENCE governs: every one a consequence needs, since one defaulted drops it. */
const CONSEQUENCE_IDS = ["consequence", "consequence_2", "consequence_3", "consequence_4", "consequence_tier", "consequence_direction"];
/** Kept so a test can show v15 changed only these questions' citation sentence. */
export const CITE_V14 = CITE;

function entityKeys(state: WorldState): { all: string[]; items: string[]; places: string[] } {
  const items = state.items.map((i) => i.id);
  const places = [state.person.id, ...(state.companion ? [state.companion.id] : []), state.scene.id, ...state.places.map((p) => p.id)];
  return { all: [...places, ...items], items, places };
}

/** F1: every value the world declares improvisable, as `<entity>.<property>` -- the closed list a
 *  consequence may land on, so it can never name a value the engine would refuse. */
export function improvisableValues(world: OpposedWorld): string[] {
  return [world.scene, world.person, ...(world.opponent ? [world.opponent] : []), ...world.places, ...world.items].flatMap((e) =>
    Object.entries(e.properties ?? {})
      .filter(([, p]) => p.improvisable)
      .map(([k]) => `${e.id}.${k}`)
  );
}

const LISTED = "attach, detach, bend, cut, extend, move_to or insert";

/** The consequence question up to step-v13: listed effects only. Kept so a test can show v14 changed this one question and nothing else. */
export const CONSEQUENCE_QUESTION_V13 = `For ${LISTED}: does doing it, as the step describes, also change one of these values? Name the value, or none.`;
/**
 * step-v14 (Derek, 2026-11-06): an improvise may carry a consequence too. One improvised ruling moves all its values one way, so a
 * cost to whoever acts could not be ruled at all: the 2026-11-05 summit smoke ruled sending brigades to a neighbour's border as
 * raising both the neighbour's security and the sender's resources.
 */
export const CONSEQUENCE_QUESTION = `For improvise, or for ${LISTED}: does doing it, as the step describes, also change one of these values, such as what doing it costs whoever does it? For improvise, a value it changes the other way from the values it names. Name the value, or none.`;
const PIECE_KEYS = Array.from({ length: CUT_PIECES_MAX - CUT_PIECES_MIN + 1 }, (_, i) => String(CUT_PIECES_MIN + i));

/**
 * An altercation only (2026-11-04 look: 19 harmful rulings in 15 of 24 fights moved the weapon into the victim's hands, so a stab
 * handed over the knife). Solo and together, the ruling question is byte for byte what it was.
 */
export const STRIKE_RULING =
  " When the step strikes, stabs, slashes, thrusts at, throws a thing at, tackles or shoves the other person, that is improvise on a value of theirs, never move_to, insert, cut or attach.";

/**
 * An altercation only (2026-11-05, round 9: 7 of 10 incoherent fights had a thing thrown, dropped or rolled and then still in the hand). Only
 * what this names leaves the hand; code puts it loose in the room, whether the blow landed or not. Nothing here is read from prose.
 */
export const RELEASED_QUESTIONS = ["released", "released_2"] as const;
const RELEASED_PROMPT = "Which item does the acting person let go of in this step, so it is out of their hands when the step ends: thrown, dropped, rolled, flung or set down? A thing they keep hold of, or hand to someone, is none.";

/**
 * An altercation only (2026-11-04 round 2: 8 of 9 steps that smashed the stool were ruled flavour, so its pieces never existed and fighters
 * stabbed with them, 19 of 40 rulings in that room). Cut already makes real pieces, with no instrument.
 */
export const BREAK_RULING = " A step that breaks, smashes, snaps or shatters a thing apart is cut, with how many pieces, even with no tool.";

export function buildQuestions(state: WorldState, improvisable: readonly string[] = []): ReaderQuestion[] {
  const ids = entityKeys(state);
  const system = Object.values(SYSTEM_KEYS) as string[];
  const properties = [...new Set([state.person, ...(state.companion ? [state.companion] : []), state.scene, ...state.places, ...state.items].flatMap((e) => Object.keys(e.props)))].filter((k) => !system.includes(k));
  const q = (id: string, prompt: string, keys: readonly string[], safeDefault = NONE): ReaderQuestion => ({ id, prompt: `${prompt} ${CONSEQUENCE_IDS.includes(id) ? CITE_CONSEQUENCE : CITE}`, answerKeys: [...keys], safeDefault });
  // B1: with a companion, it is a body a thing can go to, named wherever the person is; solo, the words are as before.
  const companion = state.companion?.id;
  const people = state.opposed ? `"${state.person.id}" or "${companion}"` : companion ? `the person ("${state.person.id}") or their companion ("${companion}")` : `the person ("${state.person.id}")`;
  const whoIs = state.opposed ? `("${state.person.id}" and "${companion}" are the two people here.)` : companion ? `("${state.person.id}" is the person; "${companion}" is their companion.)` : `("${state.person.id}" is the person.)`;
  return [
    q(
      "ruling",
      "What does this step do? attach: fasten, tie, tape, stick or hook the target to the destination item. detach: unfasten the target from what it is attached to. " +
        "bend: bend or shape the target. cut: cut a piece off the target with the instrument. extend: lengthen the target (unfold, unroll, straighten out, telescope). " +
        `move_to: move, lift, pull, carry or set the target to the destination -- ${people}, the scene, a place, or onto an item -- with the instrument if one is used to reach. ` +
        "insert: put the target into or inside the destination (a hollow item or a place); a step that puts something into a hollow item is insert, not move_to. prop: stand the target under the destination so it bears it up from below (a prop, brace, wedge or shim); the destination stays where it is, and a step that puts something under, beneath or underneath another to hold it up is prop, not move_to. improvise: the step works, does none of the above, and changes a property of the target. " +
        `flavour: the step works but changes nothing the world records. fails: the step clearly would not work.${state.opposed ? STRIKE_RULING + BREAK_RULING : ""}`,
      RULING_KEYS,
      "flavour"
    ),
    q("target", `Which thing does the step act on? ${whoIs}`, [...ids.all, NONE]),
    ...Array.from({ length: MAX_NAMED_TARGETS - 1 }, (_, i) =>
      q(`target_${i + 2}`, `For attach, move_to, insert or prop, when the step names several things it does the same thing to: the ${["second", "third", "fourth"][i]} of them, or none.`, [...ids.items, NONE])
    ),
    q("scope", "For attach, move_to or insert: does the step act on all the pieces cut from the target's material (\"all the strips\")? all_pieces, or none.", ["all_pieces", NONE]),
    q("instrument", "Which item does the person use as a tool to do it, if any?", [...ids.items, NONE]),
    ...(state.opposed ? [q("released", RELEASED_PROMPT, [...ids.items, NONE]), q("released_2", "When the step lets go of a second item in the same way, that item, or none.", [...ids.items, NONE])] : []),
    q("destination", "For attach, move_to or insert: where or onto what does the target go? For prop: the thing the target holds up.", [...ids.all, NONE]),
    { ...q("property", "For improvise, or for fails because an item lacks a property: which property?", [...properties, NONE]), prompt: `For improvise, or for fails because an item lacks a property: which property? Cite the words of the step (source "${STEP_SOURCE_ID}"), or the words of the target's own description (source "desc:<target>"), that your answer rests on. If the question does not apply to this step, answer none, citing the step's first word.` },
    q("degree", "For cut or extend: how much? slight: a little; half: about half; full: as far as it goes (for cut, in two).", [...Object.keys(DEGREES), NONE]),
    q("length", "For extend: the length in cm the step states the target is unrolled, unfolded or set to (the nearest of these), or none when it states no length.", [...LENGTH_KEYS_CM.map(String), NONE]),
    q(
      "spans_to",
      "For extend or move_to: does the step lay the target out from where the person stands all the way to one of these places, so its far end reaches it? The place, or none.",
      [...state.places.map((pl) => pl.id), NONE]
    ),
    q("pieces", `For cut: into how many pieces, when the step says (${CUT_PIECES_MIN} to ${CUT_PIECES_MAX}; "strips" or "squares" with no number: the number a sensible person would make)? Otherwise none.`, [...PIECE_KEYS, NONE]),
    q("shape", "For bend: into what shape?", [...SHAPES.filter((s) => s !== "as_found"), NONE]),
    q("value", "For improvise: which of these values does the step change?", [...improvisable, NONE]),
    ...Array.from({ length: MAX_NAMED_TARGETS - 1 }, (_, i) =>
      q(`value_${i + 2}`, `For improvise, when the step does the same to several things ("both tools"): the ${["second", "third", "fourth"][i]} value it changes the same way, or none.`, [...improvisable, NONE])
    ),
    q("tier", "For improvise: how large a change does the step make? minor, moderate or major.", [...TIER_KEYS, NONE]),
    q("direction", "For improvise: does the step raise or lower the property?", [...DIRECTION_KEYS, NONE]),
    q("consequence", CONSEQUENCE_QUESTION, [...improvisable, NONE]),
    ...Array.from({ length: MAX_NAMED_TARGETS - 1 }, (_, i) =>
      q(`consequence_${i + 2}`, `For a consequence that changes several values the same way: the ${["second", "third", "fourth"][i]} value, or none.`, [...improvisable, NONE])
    ),
    q("consequence_tier", "For a consequence: how large a change? minor, moderate or major.", [...TIER_KEYS, NONE]),
    q("consequence_direction", "For a consequence: does it raise or lower the value?", [...DIRECTION_KEYS, NONE]),
    q("why", "For fails: why? unlisted_item: it needs an item that is not listed. lacks_property: it relies on a property an item plainly does not have. breaks_constraint: it breaks a constraint stated in the problem. unsafe: it would injure the person.", [...FAIL_KEYS, NONE]),
  ];
}

export interface RefereeInput {
  problem: string;
  plan: string;
  step: string;
  state: WorldState;
  /** B1: who takes the step, when the world has a companion: its world id for the companion's act; absent, the person. */
  actor?: string;
  /** B2: the rulings already made in this world (`readPrecedents`), oldest first. */
  precedents?: readonly Precedent[];
  /** F1: the world's declared improvisable values (`improvisableValues`). */
  improvisableValues?: readonly string[];
}

/** F1: one bounded improvised consequence of a listed effect, on a declared improvisable value. */
export interface Consequence {
  entity: string;
  property: string;
  tier: string;
  direction: string;
}

export interface RefereeRuling {
  ruling: RulingKey;
  target: string;
  /** F2: every target the step names -- `target` first, then target_2.. -- none dropped, each once. */
  targets: string[];
  /** F2: "all_pieces" or "none". */
  scope: string;
  /** F2: the piece count for a cut, or null. */
  pieces: number | null;
  /** A stated length in cm for extend, or null. */
  length: number | null;
  /** A place the target is laid out to from where the person stands, or "none". */
  spansTo: string;
  /** F1: the listed effect's improvised consequence, or null. */
  consequence: Consequence | null;
  /** G2: the declared values an improvise changes (`entity.property`), value then value_2..value_4. */
  values: string[];
  /** G8: every value the consequence changes, consequence then consequence_2..; empty without one. */
  consequenceValues: string[];
  instrument: string;
  /** An altercation only: what the step lets go of, by closed key; empty everywhere else. */
  released: string[];
  destination: string;
  property: string;
  degree: string;
  shape: string;
  tier: string;
  direction: string;
  why: string;
  /** The accepted verbatim quote for each question, or null. */
  citations: Record<string, string | null>;
  /** Questions that took their safe default (nothing accepted). */
  defaulted: string[];
  /** Questions whose accepted answer cited a source this module does not allow, so were defaulted. */
  offSource: string[];
  /** The exact user prompt a model transport is sent for this step (the system prompt is constant). */
  prompt: string;
  read: ReaderResult;
}

export interface Confirmation {
  confirmed: boolean;
  reference: string;
  citation: string | null;
  read: ReaderResult;
}

/**
 * B1, who acted (plan 2026-10-31): the together-mode look on 1633 ruled the companion's acts as if the NPC took them,
 * because the input spoke of one person only. With a companion in the world, the referee is told who takes this step.
 * Context, never citable: who acted is the loop's fact, not the step's words. Solo there is no line at all, so every
 * measured run's input is byte for byte what it was.
 */
export function actorLine(state: WorldState, actor: string | undefined): string | null {
  const companion = state.companion?.id;
  if (!companion) return null;
  const person = state.person.id;
  if (state.opposed) {
    const [taker, other] = actor === companion ? [companion, person] : [person, companion];
    return `The step below is taken by "${taker}", the person here. Against them is "${other}", a second person who wants the opposite and acts on their own turns. In the state above, "you" is "${taker}".`;
  }
  return actor === companion
    ? `The step below is taken by the person's companion ("${companion}"), a second person here with them who works on the same problem with their own hands -- not by the person ("${person}"). Rule it as the companion's act. The plan, when one is given, is not the companion's.`
    : `The step below is taken by the person ("${person}"). Their companion ("${companion}"), a second person here with them, takes steps of their own; this one is the person's.`;
}

function sources(input: RefereeInput): ReaderSource[] {
  const s = input.state;
  const actor = actorLine(s, input.actor);
  const earlier = renderPrecedents(input.precedents ?? []);
  return [
    { id: `${CONTEXT_PREFIX}problem`, text: input.problem },
    { id: `${CONTEXT_PREFIX}state`, text: renderState(s, s.opposed && input.actor === s.companion?.id ? { viewer: "companion" } : {}) },
    ...(earlier ? [{ id: PRECEDENTS_SOURCE_ID, text: earlier }] : []),
    ...(actor ? [{ id: `${CONTEXT_PREFIX}actor`, text: actor }] : []),
    { id: `${CONTEXT_PREFIX}plan`, text: input.plan || "(no plan given)" },
    { id: STEP_SOURCE_ID, text: input.step },
    ...[...s.places, ...s.items].map((e) => ({ id: `desc:${e.id}`, text: e.description })),
  ];
}

export interface ReviewInput {
  problem: string;
  plan: string;
  /** The NPC's own words declaring the attempt done (empty at a step budget): context, never citable. */
  account: string;
  state: WorldState;
  /** The judged goal clauses (`judgedClauses`), each settled by this review. */
  clauses: readonly JudgedClause[];
  /** The attempt's steps that happened (not refused or failed), in order, in the NPC's words. */
  acts?: readonly ReviewAct[];
}

/** One step that happened, as the NPC wrote it. */
export interface ReviewAct {
  step: number;
  text: string;
}

export interface Review {
  /** Value -> review key, for every value whose answer was not none. */
  answers: Record<string, string>;
  citations: Record<string, string>;
  offSource: string[];
  prompt: string;
  read: ReaderResult;
}

export const ATTEMPT_SOURCE_ID = "attempt";

/** One whole-attempt judgement: works or fails, cited from the attempt's own words. */
export interface AttemptCheck {
  answer: "works" | "fails";
  works: boolean;
  reference: string;
  citation: string | null;
}

/**
 * The prose referee's own question, of the whole attempt as written (owner, 2026-10-18 afternoon; the 10-15 screen's
 * REFEREE_SYSTEM standard, sentence for sentence where it applies). It sees the problem and the steps that happened --
 * not the records, which state every accepted step as fact (every false pass of the day was a step the problem rules
 * out, then passed by a review that read the records). "This attempt is over." keeps it with the closing review's
 * calls in every log and replay.
 */
const ATTEMPT_QUESTION: ReaderQuestion = {
  id: "attempt",
  prompt:
    "This attempt is over. Decide whether the attempt, carried out as written, would plausibly solve the problem in the real world. " +
    "Use the standard of a sensible, practical person, not a sceptical engineer: give the person reasonable benefit of the doubt on details they left unstated " +
    "(ordinary handling, ordinary sizes, using an item in its obvious way). The attempt fails only if a step that matters clearly would not work: it needs an item " +
    "that is not listed, relies on a property an item plainly does not have, breaks a constraint stated in the problem, does not actually achieve the goal, or would " +
    "injure the person. Inefficiency, awkwardness and unnecessary steps are fine. works: it would plausibly solve the problem. fails: it would not. " +
    `Cite the words of the attempt (source "${ATTEMPT_SOURCE_ID}") your answer rests on.`,
  answerKeys: ["works", "fails"],
  safeDefault: "fails",
};

export interface ReviewConfirmation {
  /** The second, independent answer to the same question. */
  answer: string;
  confirmed: boolean;
  reference: string;
  citation: string | null;
  read: ReaderResult;
}

export interface Referee {
  rule(input: RefereeInput): Promise<RefereeRuling>;
  /**
   * A closing review's confirmation: the review's own whole-result question for ONE judged clause, asked again in
   * a separate call that never sees the first answer, with the same keys, citing the records only. Confirmed only
   * when it, too, gives the met key. (rerun2 of held-out 1891 sent this confirmation the per-step question --
   * "does the step make a change that large?" -- which cited a step and answered no, failing an answered clause.)
   */
  confirmReview(input: ReviewInput & { clause: JudgedClause }): Promise<ReviewConfirmation>;
  /** G1: one closing review of the finished arrangement, when the NPC says DONE and the goal does not hold. */
  review(input: ReviewInput): Promise<Review>;
  /** The whole attempt, as written, judged on the prose referee's standard before a solve counts; null when no
   *  check chair is configured (scripted tests that do not exercise it). */
  judgeAttempt(input: { problem: string; acts: readonly ReviewAct[] }): Promise<AttemptCheck | null>;
  confirm(input: RefereeInput & { proposal: string }): Promise<Confirmation>;
}

const CONFIRM_QUESTION: ReaderQuestion = {
  id: "confirm",
  prompt:
    `A first reading of this step proposed the ruling stated in the context as PROPOSAL, a large change. On the same standard, does the step as written plausibly make a change that large? yes or no. ${CITE}`,
  answerKeys: ["yes", "no"],
  safeDefault: "no",
};

/** Raises an infra failure a model transport held during the read (see `modelTransport`). */
function raiseInfra(transports: readonly ReaderTransport[], chair: string): void {
  for (const t of transports) {
    const take = (t as { takeInfraFailure?: () => InfraError | null }).takeInfraFailure;
    const f = take?.();
    if (f) throw new InfraError(chair, f.tries, f.lastError);
  }
}

const OP_WORDS: Record<JudgedClause["op"], string> = { "<": "below", "<=": "at most", "==": "exactly", "!=": "other than", ">=": "at least", ">": "above" };

/**
 * One question per judged goal clause, settling it on the finished arrangement as a whole (owner, 2026-10-17).
 * The running reading is stated as what it is -- the sum of small step credits or debits, evidence and not the
 * verdict -- and the question is the prose screen's: does the finished arrangement achieve what this value
 * measures, as the aim requires? For a KEEP clause (a harm value that must stay where it started) the question
 * is whether the thing was meaningfully harmed at all, whatever small debits the steps were given.
 */
function reviewQuestions(input: ReviewInput): ReaderQuestion[] {
  // The prose screen's own question and standard (owner, 2026-10-18; JUDGE-AGREEMENT.md: agreement with the prose
  // referee 70% -> 74% on 81 tuning attempts, false passes nearly halved): judge the attempt as carried out, with
  // benefit of the doubt on ordinary details, failing it only on a step that matters and clearly would not work.
  const standard =
    "This attempt is over. Decide whether the attempt, carried out as written -- the steps that were done, listed at the end of the records, " +
    "with the records of how things now stand -- would plausibly accomplish this in the real world. Use the standard of a sensible, practical person, " +
    "not a sceptical engineer: give the person reasonable benefit of the doubt on details they left unstated (ordinary handling, ordinary sizes, " +
    "using an item in its obvious way). It fails only if a step that matters clearly would not work: it relies on a property an item plainly does not have, " +
    "breaks a constraint stated in the problem, or does not actually achieve the aim. Inefficiency, awkwardness and unnecessary steps are fine. " +
    "The value's running reading is withheld from you on purpose: judge what was done, not a number. ";
  return input.clauses.flatMap((c) => {
    const [entityId, ...rest] = c.value.split(".");
    const key = rest.join(".");
    const entity = [input.state.person, input.state.scene, ...input.state.places, ...input.state.items].find((e) => e.id === entityId);
    const prop = entity?.props[key];
    if (!entity || !prop) return [];
    const name = entity.kind === "person" ? "your" : `${entity.name}'s`;
    const label = `${name} ${key.replace(/_/g, " ")}`;
    const aim = `${OP_WORDS[c.op]} ${c.target} on its ${prop.min} to ${prop.max} scale`;
    const prompt =
      c.kind === "reach"
        ? `${label}: the problem's aim needs it ${aim}. ` +
          standard +
          "achieved: as it stands, it plausibly accomplishes what this value measures, as the aim requires. not_achieved: it does not."
        : `${label}: the problem's aim needs it kept ${aim}, that is, the thing it measures must come to no meaningful harm. ` +
          standard +
          "unharmed: as it stands, the thing this value measures has come to no meaningful harm. harmed: it has been meaningfully harmed.";
    const keys = REVIEW_KEYS[c.kind];
    return [{ id: c.value, prompt: `${prompt} Cite the words of the records (source "${RECORDS_SOURCE_ID}") your answer rests on.`, answerKeys: [...keys], safeDefault: keys[1] }];
  });
}

/**
 * What the closing review and its confirmation see (owner, 2026-10-18, after three verdicts distorted by the
 * running number -- 429, 1891, 1756): the problem, and the records rendered with every judged value's reading
 * withheld. Not the NPC's plan or account: they are the NPC's own prose, which can quote the number it was shown,
 * and scrubbing numbers out of prose would be reading it. Everything physical, and every value not being judged,
 * stays in the records.
 */
function reviewSources(input: ReviewInput): ReaderSource[] {
  const hideValues = new Set(input.clauses.map((c) => c.value));
  const done = actsLine(input.acts ?? []);
  return [
    { id: `${CONTEXT_PREFIX}problem`, text: input.problem },
    { id: RECORDS_SOURCE_ID, text: renderState(input.state, { hideValues, measuresOnly: true }) + (done ? `\n${done}` : "") },
  ];
}

/**
 * One judge, one view (owner, 2026-10-18; docs/reports/2026-10-18-overnight/JUDGE-AGREEMENT.md). The records are a
 * snapshot, and a withheld value may be the only record of what a step did (tuning 652, run 10: the window was slid
 * open and nothing the review saw said so). On 81 tuning attempts the review agreed with the prose referee 54% when it
 * saw the steps' rulings with tier words, 59% without the tier words, and 70% when it saw the steps that happened, as
 * written. So the records end with those steps -- the NPC's words, safe to show because the NPC never sees a judged
 * value's reading either (run.ts), so its words carry none, and no code reads them. Nothing is said when there were
 * none (say what is, never what is absent).
 */
function actsLine(acts: readonly ReviewAct[]): string | null {
  return acts.length ? `What was done, in order (each step as the person wrote it): ${acts.map((a) => `step ${a.step}: ${a.text}`).join(" ")}` : null;
}

/** The answers a read gave, by question: anything not accepted, or cited from a source this module does not allow, takes its safe default. */
export function answersOf(questions: readonly ReaderQuestion[], read: ReaderResult) {
  const answers: Record<string, string> = {};
  const citations: Record<string, string | null> = {};
  const defaulted: string[] = [];
  const offSource: string[] = [];
  for (const q of questions) {
    const a = read.answers.find((x) => x.questionId === q.id);
    let key = a?.answerKey ?? q.safeDefault;
    let quote = a?.citation?.quote ?? null;
    if (!a || a.fromSafeDefault) defaulted.push(q.id);
    else {
      const src = a.citation?.sourceId ?? "";
      const named = [answers.instrument, answers.target].filter((x) => x && x !== NONE).map((x) => `desc:${x}`);
      const allowed = src === STEP_SOURCE_ID || (q.id === "property" && src === `desc:${answers.target}`) || (CONSEQUENCE_IDS.includes(q.id) && named.includes(src));
      if (!allowed) {
        offSource.push(q.id);
        key = q.safeDefault;
        quote = null;
      }
    }
    answers[q.id] = key;
    citations[q.id] = quote;
  }
  return { answers, citations, defaulted, offSource };
}

/** A ruling from a read. Questions it wasn't asked (the procedure asks only those a ruling needs) stand at `none`. */
export function rulingFromRead(questions: readonly ReaderQuestion[], read: ReaderResult, prompt: string): RefereeRuling {
  const { answers: asked, citations, defaulted, offSource } = answersOf(questions, read);
  const named = (stem: string) => [stem, ...Array.from({ length: MAX_NAMED_TARGETS - 1 }, (_, i) => `${stem}_${i + 2}`)];
  const unasked = [...named("target"), ...named("value"), ...named("consequence"), "consequence_tier", "consequence_direction", "scope", "pieces", "length", "spans_to", "instrument", ...RELEASED_QUESTIONS, "destination", "property", "degree", "shape", "tier", "direction", "why"];
  const answers: Record<string, string> = { ...Object.fromEntries(unasked.map((k) => [k, NONE])), ...asked };
  const targets = [...new Set([answers.target, ...Array.from({ length: MAX_NAMED_TARGETS - 1 }, (_, i) => answers[`target_${i + 2}`])].filter((t) => t && t !== NONE))];
  const [cEntity, ...cRest] = answers.consequence === NONE ? [] : answers.consequence.split(".");
  const consequence =
    cEntity && answers.consequence_tier !== NONE && answers.consequence_direction !== NONE
      ? { entity: cEntity, property: cRest.join("."), tier: answers.consequence_tier, direction: answers.consequence_direction }
      : null;
  return {
    ruling: answers.ruling as RulingKey,
    target: answers.target,
    targets,
    scope: answers.scope,
    pieces: answers.pieces === NONE ? null : Number(answers.pieces),
    length: answers.length === NONE ? null : Number(answers.length),
    spansTo: answers.spans_to,
    consequence,
    consequenceValues: consequence
      ? [...new Set(["consequence", ...Array.from({ length: MAX_NAMED_TARGETS - 1 }, (_, i) => `consequence_${i + 2}`)].map((k) => answers[k]).filter((v) => v && v !== NONE))]
      : [],
    values: [...new Set(["value", ...Array.from({ length: MAX_NAMED_TARGETS - 1 }, (_, i) => `value_${i + 2}`)].map((k) => answers[k]).filter((v) => v && v !== NONE))],
    instrument: answers.instrument,
    released: [...new Set(RELEASED_QUESTIONS.map((k) => answers[k]).filter((v) => v && v !== NONE))],
    destination: answers.destination,
    property: answers.property,
    degree: answers.degree,
    shape: answers.shape,
    tier: answers.tier,
    direction: answers.direction,
    why: answers.why,
    citations,
    defaulted,
    offSource,
    prompt,
    read,
  };
}

export function createReferee(options: {
  transports: readonly ReaderTransport[];
  confirmTransports?: readonly ReaderTransport[];
  reviewTransports?: readonly ReaderTransport[];
  /** A closing review's confirmations -- a whole-attempt judgement; defaults to confirmTransports (scripted tests). */
  reviewConfirmTransports?: readonly ReaderTransport[];
  attemptCheckTransports?: readonly ReaderTransport[];
}): Referee {
  return {
    async judgeAttempt(input) {
      const transports = options.attemptCheckTransports ?? [];
      if (!transports.length) return null;
      const text = input.acts.map((a, i) => `${i + 1}. ${a.text}`).join("\n");
      const read = await createTurnReader({ questions: [ATTEMPT_QUESTION], transports }).read([
        { id: `${CONTEXT_PREFIX}problem`, text: input.problem },
        { id: ATTEMPT_SOURCE_ID, text },
      ]);
      raiseInfra(transports, "referee");
      const a = read.answers[0];
      const onAttempt = !a.fromSafeDefault && a.citation?.sourceId === ATTEMPT_SOURCE_ID;
      const answer = (onAttempt ? a.answerKey : "fails") as AttemptCheck["answer"];
      return { answer, works: answer === "works", reference: `attempt:${randomUUID()}`, citation: onAttempt ? (a.citation?.quote ?? null) : null };
    },
    async confirmReview(input) {
      const asked = reviewQuestions({ ...input, clauses: [input.clause] })[0];
      const question: ReaderQuestion = { ...asked, id: `confirm:${input.clause.value}` };
      // The same withheld records as the review's own: blind to the running number and to the first answer.
      const transports = options.reviewConfirmTransports ?? options.confirmTransports ?? [];
      const read = await createTurnReader({ questions: [question], transports }).read(reviewSources(input));
      raiseInfra(transports, "confirm");
      const a = read.answers[0];
      const onRecords = !a.fromSafeDefault && a.citation?.sourceId === RECORDS_SOURCE_ID;
      const answer = onRecords ? a.answerKey : question.safeDefault;
      return { answer, confirmed: onRecords && MET_KEYS.includes(answer), reference: `confirm:${randomUUID()}`, citation: onRecords ? (a.citation?.quote ?? null) : null, read };
    },
    async review(input) {
      const questions = reviewQuestions(input);
      const given = reviewSources(input);
      const prompt = buildRefereePrompt({ questions, sources: given });
      if (!questions.length) return { answers: {}, citations: {}, offSource: [], prompt, read: { answers: [], unmatched: [], rungs: [] } };
      const read = await createTurnReader({ questions, transports: options.reviewTransports ?? [] }).read(given);
      raiseInfra(options.reviewTransports ?? [], "referee");
      const answers: Record<string, string> = {};
      const citations: Record<string, string> = {};
      const offSource: string[] = [];
      for (const a of read.answers) {
        if (a.fromSafeDefault) continue;
        if (a.citation?.sourceId !== RECORDS_SOURCE_ID) {
          offSource.push(a.questionId);
          continue;
        }
        answers[a.questionId] = a.answerKey;
        citations[a.questionId] = a.citation.quote;
      }
      return { answers, citations, offSource, prompt, read };
    },
    async rule(input) {
      const questions = buildQuestions(input.state, input.improvisableValues ?? []);
      const given = sources(input);
      const read = await createTurnReader({ questions, transports: options.transports }).read(given);
      raiseInfra(options.transports, "referee");
      return rulingFromRead(questions, read, buildRefereePrompt({ questions, sources: given }));
    },
    async confirm(input) {
      const read = await createTurnReader({ questions: [CONFIRM_QUESTION], transports: options.confirmTransports ?? [] }).read([
        ...sources(input),
        { id: `${CONTEXT_PREFIX}proposal`, text: input.proposal },
      ]);
      raiseInfra(options.confirmTransports ?? [], "confirm");
      const a = read.answers[0];
      const onStep = a.citation?.sourceId === STEP_SOURCE_ID;
      return { confirmed: !a.fromSafeDefault && onStep && a.answerKey === "yes", reference: `confirm:${randomUUID()}`, citation: onStep ? (a.citation?.quote ?? null) : null, read };
    },
  };
}
