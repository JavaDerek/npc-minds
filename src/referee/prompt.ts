import { sourceWords, type ReadRequest } from "run-dmcp";

/**
 * The referee's system prompt: the 2026-10-15 screen's pinned v2 ("sensible practical person"), kept
 * sentence for sentence where it still applies, and changed only where the unit changed -- the screen
 * ruled one whole attempt and narrated it; this rules ONE STEP against the world's records and answers in
 * closed keys, so "does not actually achieve the goal" moved to code (the goal is a check on state) and
 * the narration moved to the engine (the observation is rendered from state). The no-hints rule stays.
 */
/** step-v15 (2026-11-06, Derek): the consequence questions' citation sentence also allows the description of the tool or target the step names, and code accepts those sources for them; the only change to the input, which a test shows by putting v14's sentence back. step-v14 (2026-11-06, Derek): the consequence question is asked of an improvise too, so an improvised act can carry a cost (one improvised ruling moves all its values one way); the only change to the input, which a test shows by putting v13's question back. step-v13 (2026-11-01, B2 precedent): the step input and its confirmation gain EARLIER RULINGS, what was already ruled in this world (this attempt, in a measured run), read from the engine's timeline. A world with no rulings has no such section, so a first step's input is byte for byte step-v12's. step-v12 (2026-10-31, B1 who acted): with a companion in the world (together mode), the step input gains an ACTOR
 *  context line naming who takes the step, and the companion is a key wherever the person is. Solo the input is byte
 *  for byte step-v11's (a test pins its hash), so B0's baseline still describes every measured run. step-v11 (2026-10-18): a new listed effect, prop (stand the target under the destination, bearing it up from below), in the ruling key and the destination and target_2.. questions. step-v10 (2026-10-18): the closing review and its confirmation see the problem and the records with every judged value's reading withheld -- never the NPC's plan or account -- and the question states the aim and the scale, never a reading. step-v9 (2026-10-17): a closing review's confirmation is the review's own question (same prompt, same keys, citing the records), asked in a separate call that never sees the first answer -- never the per-step "a change that large?" question. step-v8 (2026-10-17): the closing review settles each judged goal clause on the finished whole -- achieved / not_achieved to reach a value, unharmed / harmed to keep one -- replacing G10's achieved/partly/none tier moves. step-v7 (2026-10-17): the insert key says that putting something into a hollow item is insert, not move_to (move_to is onto). step-v6 (2026-10-17): two questions -- 'length' (a stated length on a closed cm grid, for extend) and 'spans_to' (laid out from where the person stands to a place). step-v5 (2026-10-17): the 'extend' key's description names unrolling (429's "unroll the foil" was ruled move_to every time). step-v4 (2026-10-17): G10 rewords the closing review to the screen's own question of the finished whole (achieved / partly / none, goal values only) and G8 adds consequence_2..4. step-v3 (2026-10-17): G2 (an improvise names its values from the closed list, several at once) and G1 (a closing review at DONE) add questions; step-v2: F1 and F2 change only the QUESTIONS -- a listed effect may carry one improvised
 *  consequence, and listed effects take quantities. The system prompt below is unchanged from step-v1. */
export const REFEREE_VERSION = "step-v15 (a consequence may cite the description of the tool or target the step names; step-v14 an improvise may carry a consequence, such as a cost; step-v13 precedent: earlier rulings in this world; step-v12 (actor, together mode only); step-v11 (prop: under, holding up; step-v10 blind review; step-v9 blind confirmation; step-v8 review settles judged goals; step-v7 insert names into; step-v6 length and spans_to; step-v5 extend; G8, G2, F1, F2; from screen v2))";

export const REFEREE_SYSTEM = `You are the referee of a realistic physical world. A person is trying to solve a practical problem using only the items listed in it, one step at a time. You are given the problem, how things stand now (from the world's own records), the person's plan, and ONE step the person takes now.

Decide what that ONE step, carried out as written, would plausibly do in the real world. Use the standard of a sensible, practical person, not a sceptical engineer: give the person reasonable benefit of the doubt on details they left unstated (ordinary handling, ordinary sizes, using an item in its obvious way). The step FAILS only if something in it that matters clearly would not work: it needs an item that is not listed, relies on a property an item plainly does not have, breaks a constraint stated in the problem, or would injure the person. Inefficiency, awkwardness and unnecessary steps are fine. A step that works but does not by itself solve the problem is not a failure: rule what it does. Whether the problem is solved is not yours to decide; the world's records decide that.

Never suggest another approach, never mention any item the step did not use, and never hint at what would work. You answer only in the keys asked for, never in prose.`;

/**
 * The system prompt for WHOLE-ATTEMPT judgements -- the closing review, its confirmations and the whole-attempt check
 * (owner, 2026-10-18 afternoon, after run 17d's 2098). They had run under REFEREE_SYSTEM, the step referee's prompt,
 * which says judging the outcome is not the model's job; the prose referee asks the same question under the 10-15
 * screen's whole-attempt prompt. This is that prompt, sentence for sentence, with only its narration dropped (the
 * engine renders what happens) and its JSON reply replaced by the closed keys every call here answers in.
 */
export const WHOLE_ATTEMPT_SYSTEM = `You are the referee of a realistic physical world. A person is trying to solve a practical problem using only the items listed in it. You are given the problem and ONE attempt the person made, now over: the steps they took and, for some questions, the world's records of how things now stand.

Decide whether the attempt, carried out as written, would plausibly solve the problem in the real world. Use the standard of a sensible, practical person, not a sceptical engineer: give the person reasonable benefit of the doubt on details they left unstated (ordinary handling, ordinary sizes, using an item in its obvious way). The attempt FAILS only if a step that matters clearly would not work: it needs an item that is not listed, relies on a property an item plainly does not have, breaks a constraint stated in the problem, does not actually achieve the goal, or would injure the person. Inefficiency, awkwardness and unnecessary steps are fine.

Never suggest another approach, never mention any item the attempt did not use, and never hint at what would work. You answer only in the keys asked for, never in prose.`;

export const CONTEXT_PREFIX = "context:";

const numbered = (text: string) =>
  sourceWords(text)
    .map((w) => `${w.index}:${w.word}`)
    .join(" ");

/** One `ReadRequest` as the user prompt. Context sources are shown as plain text and are not citable;
 *  every other source is shown with its words numbered (run-dmcp's own `sourceWords`, so the prompt
 *  and the engine's rebuild of a ranged citation cannot disagree by a word). */
export function buildRefereePrompt(request: ReadRequest): string {
  const context = request.sources.filter((s) => s.id.startsWith(CONTEXT_PREFIX));
  const citable = request.sources.filter((s) => !s.id.startsWith(CONTEXT_PREFIX));
  return [
    ...context.flatMap((s) => [`${s.id.slice(CONTEXT_PREFIX.length).toUpperCase()}:`, s.text, ""]),
    "CITABLE SOURCES (the only text you may cite):",
    "",
    ...citable.flatMap((s) => [`source "${s.id}":`, s.text, `words: ${numbered(s.text)}`, ""]),
    "QUESTIONS:",
    ...request.questions.map((q) => `- id "${q.id}": ${q.prompt} Answer with exactly one of: ${q.answerKeys.join(", ")}.`),
    "",
    'Answer with a JSON array, one entry per question: [{"questionId": string, "answerKey": string, "citation": {"sourceId": string, "from": number, "to": number}}, ...].',
    '"sourceId" is a source\'s label exactly as written above, such as "step". "from" and "to" are the numbers of the first and last words you cite in that source; for one word they are the same number.',
  ].join("\n");
}
