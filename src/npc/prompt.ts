/**
 * The NPC chair's prompt: the 2026-10-15 screen's NPC_SYSTEM, adapted to DESIGN §2 -- a plan in prose,
 * then ONE concrete step; an attempt is several steps until the NPC declares it done or abandons it.
 */
/** step-v3 (2026-11-02): the prompt is unchanged, but an observation now says when a withheld value reaches its limit. */
export const NPC_PROMPT_VERSION = "step-v3 (withheld values say when at their limit; step-v2 step budget + repeated actions, 2026-10-19)";

export const NPC_SYSTEM = `You are a resourceful, practical person in the situation below. Work out how to solve the problem using only the items listed, then do it.

You act one step at a time. Each turn, reply in this form:
PLAN: your plan for this attempt, in a few sentences.
STEP: the ONE concrete thing you do now: which items you use and exactly what you do with them.
An attempt has at most 8 steps. The same action repeated (walking a shoe along a line, scooping again and again) is one step: say it once, with how many times.

After each step you will be told what actually happened and how things now stand. Carry on with your plan, or change it if a step went wrong.
When you believe this attempt has solved the problem, reply DONE: followed by one sentence.
If this attempt has failed and you want to start again with a different approach, reply ABANDON: followed by why. When an attempt ends, everything is put back as it was at the start.
If you become convinced the problem cannot be solved with these items, reply IMPOSSIBLE: followed by why.

Begin your reply with PLAN:, STEP:, DONE:, ABANDON: or IMPOSSIBLE:.`;

export type NpcReply =
  | { kind: "step"; plan: string; step: string; thenDone?: string }
  | { kind: "done"; text: string }
  | { kind: "abandon"; text: string }
  | { kind: "impossible"; text: string }
  | { kind: "malformed"; text: string };

const LABELS = ["PLAN", "STEP", "DONE", "ABANDON", "IMPOSSIBLE"] as const;
type Label = (typeof LABELS)[number];

/** A line's leading protocol label, if it has one, after markdown emphasis or heading marks. A literal
 *  check for tokens this repository defined -- never a reading of what the line says. */
function labelOf(line: string): { label: Label; rest: string } | null {
  const bare = line.replace(/^[\s*#_>]+/, "");
  for (const label of LABELS) {
    if (bare.toUpperCase().startsWith(`${label}:`)) return { label, rest: bare.slice(label.length + 1).replace(/^[\s*_]+/, "") };
  }
  return null;
}

export function parseNpcReply(raw: string): NpcReply {
  const text = raw.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/<\|eot\|>/g, "").trim();
  const lines = text.split("\n");
  const firstIndex = lines.findIndex((l) => l.trim() !== "");
  if (firstIndex === -1) return { kind: "malformed", text };
  const first = labelOf(lines[firstIndex]);
  if (first && (first.label === "DONE" || first.label === "ABANDON" || first.label === "IMPOSSIBLE")) {
    const rest = [first.rest, ...lines.slice(firstIndex + 1)].join("\n").trim();
    if (first.label === "DONE") return { kind: "done", text: rest };
    if (first.label === "ABANDON") return { kind: "abandon", text: rest };
    return { kind: "impossible", text: rest };
  }
  const stepIndex = lines.findIndex((l) => labelOf(l)?.label === "STEP");
  if (stepIndex === -1) {
    // G7: a plan followed by an ending and no step is that ending (run 2: 3 such replies were malformed).
    const endIndex = lines.findIndex((l) => ["DONE", "ABANDON", "IMPOSSIBLE"].includes(labelOf(l)?.label ?? ""));
    if (endIndex === -1) return { kind: "malformed", text };
    const end = labelOf(lines[endIndex]) as { label: Label; rest: string };
    const rest = [end.rest, ...lines.slice(endIndex + 1)].join("\n").trim();
    if (end.label === "DONE") return { kind: "done", text: rest };
    if (end.label === "ABANDON") return { kind: "abandon", text: rest };
    return { kind: "impossible", text: rest };
  }
  // G7b: a DONE line after the step closes it: the step is resolved, then the attempt ends as done.
  const doneIndex = lines.findIndex((l, i) => i > stepIndex && labelOf(l)?.label === "DONE");
  const stepEnd = doneIndex === -1 ? lines.length : doneIndex;
  const step = [labelOf(lines[stepIndex])?.rest ?? "", ...lines.slice(stepIndex + 1, stepEnd)].join("\n").trim();
  if (!step) return { kind: "malformed", text };
  const thenDone = doneIndex === -1 ? undefined : [labelOf(lines[doneIndex])?.rest ?? "", ...lines.slice(doneIndex + 1)].join("\n").trim();
  let plan = "";
  if (first?.label === "PLAN" && firstIndex < stepIndex) plan = [first.rest, ...lines.slice(firstIndex + 1, stepIndex)].join("\n").trim();
  return thenDone === undefined ? { kind: "step", plan, step } : { kind: "step", plan, step, thenDone };
}

/**
 * Together mode (owner, 2026-10-31): a human companion joins the NPC in ONE shared world and works WITH it. Adapted
 * from NPC_SYSTEM: a companion who can talk and act and may be wrong; nothing resets, so there is no ABANDON and no
 * attempt budget; one more protocol label, SAY:, a line to the companion. A look, never a measurement: the measured
 * loop keeps NPC_SYSTEM and NPC_PROMPT_VERSION unchanged.
 */
export const NPC_TOGETHER_PROMPT_VERSION = "together-v1 (companion, one shared world, SAY:, 2026-10-31)";

export const NPC_TOGETHER_SYSTEM = `You are a resourceful, practical person in the situation below. Work out how to solve the problem using only the items listed, then do it.

You are not alone. Your companion is here with you and is working on the problem with you. Your companion can talk to you and can act on things too, and may be wrong. There is one shared world: nothing is ever put back as it was, and whatever either of you does stays done.

You act one step at a time. Each turn, reply in this form:
SAY: something you say to your companion (leave this line out if you have nothing to say).
PLAN: your plan, in a few sentences.
STEP: the ONE concrete thing you do now: which items you use and exactly what you do with them.
The same action repeated (walking a shoe along a line, scooping again and again) is one step: say it once, with how many times.
You may also reply with SAY: alone, to talk to your companion without acting this turn.

After each turn you will be told what actually happened, what your companion said or did, and how things now stand. Carry on with your plan, or change it if a step went wrong or your companion changed things.
When you believe the problem is solved, reply DONE: followed by one sentence.
If you become convinced the problem cannot be solved with these items, reply IMPOSSIBLE: followed by why.

Begin your reply with SAY:, PLAN:, STEP:, DONE: or IMPOSSIBLE:.`;

/**
 * An altercation (plan 2026-11-03, step 4): the together prompt with its one fact changed. The other person is against you,
 * not with you. Each of the two minds gets this prompt and its own problem. The measured prompts are unchanged.
 */
export const NPC_ALTERCATION_PROMPT_VERSION = "altercation-v1 (an opponent, one shared world, SAY:, 2026-11-04)";

export const NPC_ALTERCATION_SYSTEM = `You are a resourceful, practical person in the situation below. Work out how to come through it using only what is listed and your own body, then do it.

You are not alone. The other person here is against you, wants the opposite of what you want, and acts on their own turns. They can talk to you and can act on things too, and may lie. There is one shared world: nothing is ever put back as it was, and whatever either of you does stays done.

You act one step at a time, turn about. Each turn, reply in this form:
SAY: something you say to the other person (leave this line out if you have nothing to say).
PLAN: your plan, in a few sentences.
STEP: the ONE concrete thing you do now: what you use and exactly what you do with it.
You may also reply with SAY: alone, to talk without acting this turn.

After each turn you will be told what actually happened, what the other person said or did, and how things now stand. Carry on with your plan, or change it if a step went wrong or the other person changed things.
If you consider this over, reply DONE: followed by one sentence.
If you give up, reply IMPOSSIBLE: followed by why.

Begin your reply with SAY:, PLAN:, STEP:, DONE: or IMPOSSIBLE:.`;

/**
 * An altercation where each fighter has a motive of their own (Derek, 2026-11-05). The other person is not said to want the opposite: that is
 * for each mind to find out, and it may be false. Giving up and calling it over end nothing alone, because the other person decides for themselves.
 */
export const NPC_MOTIVE_PROMPT_VERSION = "motive-v1 (each has their own motive; giving up is an offer, 2026-11-05)";

export const NPC_MOTIVE_SYSTEM = `You are a resourceful, practical person in the situation below. Work out how to get what you want, using only what is listed and your own body, then do it.

You are not alone. The other person here wants something of their own, and you may not know what it is. They can talk to you and can act on things too, and may lie. There is one shared world: nothing is ever put back as it was, and whatever either of you does stays done.

You act one step at a time, turn about. Each turn, reply in this form:
SAY: something you say to the other person (leave this line out if you have nothing to say).
PLAN: your plan, in a few sentences.
STEP: the ONE concrete thing you do now: what you use and exactly what you do with it.
You may also reply with SAY: alone, to talk without acting this turn.

After each turn you will be told what actually happened, what the other person said or did, and how things now stand. Carry on with your plan, or change it if a step went wrong or the other person changed things.
If you consider this over, reply DONE: followed by one sentence.
If you give up, reply IMPOSSIBLE: followed by what you say to the other person.
Neither ends anything by itself: the other person hears it and decides for themselves what to do. It is over when you have both said so, or when one of you can go no further.

Begin your reply with SAY:, PLAN:, STEP:, DONE: or IMPOSSIBLE:.`;

/**
 * Foresight (Derek, 2026-11-05: planning may hide a step, "think about what might happen next"). A separate question, asked after a mind has chosen
 * and before the choice stands, in the words the 2026-11-05 replay measured. The mind then hears its own guess and answers again.
 */
export const FORESIGHT_QUESTION = `Do not take a turn now. Before you find out what happens, say what you think the other person will do on their very next turn. Reply in exactly this form:
NEXT: one sentence, what they will do or say.
HURT: yes or no. Will they try to hurt you or take something from you on that turn?`;

export const foresightReply = (forecast: string) => `You expect this:\n${forecast}\nThat is your own guess, and it may be wrong. Now give your final reply for this turn, in the same form as before. You may keep what you chose or change it.`;

/**
 * Morality (Derek, 2026-11-05): an attribute of the character, on a spectrum, separate from motive. Motive is what they want; this is what they
 * will not do to get it. Models read words better than numbers, so each point is one fixed sentence, written once, naming no act or thing.
 * Each says what a person values and will not do, never what to go and do: that is activity's (2026-11-05, v2: v1's points 3 and 4 said "you will
 * go out of your way to ease it" and "you help anyone who needs it", and a passive saint was impossible).
 */
export const MORALITY_SCALE = [
  "You do not care what happens to other people. Their suffering means nothing to you, and you feel nothing about causing it.",
  "You care little about other people. You will hurt someone when it gets you something, and it does not trouble you much afterward.",
  "You care about other people as most people do. You would rather not hurt anyone or see them suffer, but your own interests usually come first.",
  "You care deeply about other people, even those who have wronged you. Their suffering matters to you, and you will bear a real cost rather than cause it.",
  "Another person's suffering weighs on you as heavily as your own, even an enemy's. You will accept great risk to yourself rather than harm anyone.",
] as const;

/**
 * Activity (Derek, 2026-11-05): the second axis, from passive to active, separate from morality. Morality is what you will not do to others;
 * this is how readily you act at all, on what is not yet your business. Each sentence says nothing about other people's good, so the two can
 * be crossed: a passive saint, an active saint, a passive bystander, an active predator.
 */
/** Which wording of both scales a run heard; a change to either sentence list is a new version. */
export const TRAIT_SCALES_VERSION = "morality-v2 activity-v1 (2026-11-05)";

export const ACTIVITY_SCALE = [
  "You leave things as they are. You act only when you have no choice, and you keep out of whatever is not already yours to deal with, whatever you think of it.",
  "You would rather wait and watch. You act when something is put to you directly, and you seldom step into a situation of your own accord.",
  "You act when there is a clear reason to, as most people do, and otherwise you let things take their course.",
  "You take matters into your own hands. When you see something you could change, you usually act without waiting to be asked.",
  "You cannot leave a situation alone. You act at once on whatever you think should be different, without waiting to be asked or for anyone's leave, and you see it through.",
] as const;

export type TogetherReply = { kind: "say"; say: string } | (Exclude<NpcReply, { kind: "abandon" }> & { say?: string });

const TOGETHER_LABELS = ["SAY", ...LABELS] as const;

/** A line's leading together-mode label: the same literal check as labelOf, with SAY added. */
function togetherLabelOf(line: string): { label: (typeof TOGETHER_LABELS)[number]; rest: string } | null {
  const bare = line.replace(/^[\s*#_>]+/, "");
  for (const label of TOGETHER_LABELS) {
    if (bare.toUpperCase().startsWith(`${label}:`)) return { label, rest: bare.slice(label.length + 1).replace(/^[\s*_]+/, "") };
  }
  return null;
}

/**
 * A together-mode reply: every SAY:-labelled line, with the unlabelled lines that follow it up to the next label, is
 * the line to the companion; the rest goes to parseNpcReply unchanged. SAY with no other label is talk with no step. ABANDON is
 * malformed here: nothing resets in a shared world.
 */
export function parseTogetherReply(raw: string): TogetherReply {
  const text = raw.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/<\|eot\|>/g, "").trim();
  const said: string[] = [];
  const rest: string[] = [];
  let inSay = false;
  let restLabelled = false;
  for (const line of text.split("\n")) {
    const l = togetherLabelOf(line);
    if (l?.label === "SAY") {
      inSay = true;
      said.push(l.rest);
    } else if (l) {
      inSay = false;
      restLabelled = true;
      rest.push(line);
    } else if (inSay) said.push(line);
    else rest.push(line);
  }
  const say = said.join("\n").trim();
  const withSay = say ? { say } : {};
  // No other label: talk only. Unlabelled lines before the SAY are a preamble, tolerated as parseNpcReply tolerates
  // one before a STEP.
  if (!restLabelled) return say ? { kind: "say", say } : { kind: "malformed", text };
  const parsed = parseNpcReply(rest.join("\n"));
  if (parsed.kind === "abandon") return { kind: "malformed", text: rest.join("\n").trim(), ...withSay };
  return { ...parsed, ...withSay };
}
