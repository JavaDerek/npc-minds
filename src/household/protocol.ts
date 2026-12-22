/**
 * The seats' words for a household, and how their replies are read (the farm's days of December 2026, where each of these was found by
 * living a day and reading it). One person, told how things are, says in their own words what they want and the one thing they do next.
 * A reply is read only by the labels this file defines, each at the start of a line; code never decides what a sentence means.
 *
 * The texts are the ones the days were lived with, word for word: a client that replays a kept day needs them unchanged, so a change to
 * any of them is a new version of this protocol, decided as one.
 */
import { wordsOf } from "./talk.js";
import type { Message } from "./types.js";

export const MIND_SYSTEM = `You are one person in a household, on an ordinary day at home. You are told who you are, how you feel, what is in the house and what the others are doing.

Choose the next thing you do: one thing, what this person would really do next at this hour and feeling as they do. Ordinary is right. People eat, wash, work, do chores, rest, play, talk to each other and go to bed.

An act is a stretch of your day, from five minutes to a few hours: a meal, a shower, a spell of work, a game, a night's sleep. Going somewhere, fetching or carrying what you need, putting things down, opening things and switching them on or off are steps inside an act, never acts of their own: the act begins before them and ends after them. A reply whose DO line is only such a step is not taken, and you are asked again.

You are shown what you did earlier and how long each thing took. Where the last of them is marked as only a step, choose now the whole thing it was a step towards.

You are shown what has been said where you were, your own words among it. What you asked and what you were answered still stand: go by the answer you were given, and ask again only if something has changed since. Never say again, word for word, what you have said before.

Answer with these lines and nothing else:
WANT: what you want just now, in one sentence.
DO: the one thing you do next, as one plain sentence that begins with your name and says where in the house you do it and what with.
FOR: what you do it for, in a few words: the whole thing you are about, such as "breakfast" or "getting the washing done".
STEP: "yes" if the DO line is only a step on the way to the FOR line (going, fetching, carrying, putting down, opening, switching). "no" if it is the thing itself.
MINUTES: how many minutes it takes, as a number, five or more.
SAY: what you say aloud to whoever is in the room with you, if anything. Leave this line out if you say nothing.
TO: who you say it to: their names, or "everyone". Leave this line out if you say nothing.`;

/** Added to the choice only where the observation names what presses most on the person: they are asked to meet it, in their own way. */
export const NAMED_RULE = `You are told what presses on you most just now. Choose something that meets it, in your own way, unless what is so in the house stops you. Where nothing presses, choose as you like.`;

export const LABELS = ["WANT", "DO", "FOR", "STEP", "MINUTES", "SAY", "TO"] as const;

/** A choice as read from the mind's reply. */
export interface Choice {
  want: string;
  do: string;
  minutes: number;
  say: string | null;
  to?: string;
  for?: string;
  step?: true;
}

/**
 * A reply read by labels: the words after each `LABEL:` that begins a line, with any line that begins with no label joined to the label
 * before it. Words before the first label are dropped. Only labels found are in the result.
 */
export function readLabelled<L extends string>(text: string, labels: readonly L[]): Partial<Record<L, string>> {
  const found: Partial<Record<L, string>> = {};
  let current: L | null = null;
  for (const raw of String(text).split("\n")) {
    const line = raw.trim();
    const label = labels.find((l) => line.startsWith(`${l}:`));
    if (label) {
      current = label;
      found[label] = line.slice(label.length + 1).trim();
    } else if (current && line) found[current] += ` ${line}`;
  }
  return found;
}

const unquoted = (words: string) => words.replace(/^["“]|["”]$/g, "");
const saysYes = (words: string | undefined) => /^["“]?yes\b/i.test(words ?? "");
/** What a SAY line says aloud: null where it is empty or says in a word that nothing is said. */
export function spoken(words: string | undefined): string | null {
  const say = unquoted(words ?? "").trim();
  return !say || /^\(?(nothing|none|silence|-)\)?\.?$/i.test(say) ? null : say;
}

/** The messages for one choice; with `named`, the mind is told to meet what the observation names. */
export function mindMessages(observation: string, { named = false }: { named?: boolean } = {}): Message[] {
  return [{ role: "system", content: named ? MIND_SYSTEM.replace("\n\nAnswer with these lines", `\n\n${NAMED_RULE}\n\nAnswer with these lines`) : MIND_SYSTEM }, { role: "user", content: observation }];
}

/**
 * Reads a choice by its labels, or null if it has no DO line or no whole number of minutes over nothing. `say` is null where nothing is
 * said; `for` is what the act is for in the mind's words; `step` is there where the mind itself answered STEP with yes.
 */
export function readMind(text: string): Choice | null {
  const found = readLabelled(text, LABELS);
  const minutes = Number.parseInt(found.MINUTES ?? "", 10);
  if (!found.DO || !Number.isFinite(minutes) || minutes < 1) return null;
  const purpose = unquoted(found.FOR ?? "").replace(/\.$/, "");
  const say = found.SAY ? unquoted(found.SAY) : null;
  return {
    want: found.WANT ?? "", do: found.DO, minutes, say: say || null,
    ...(say && found.TO ? { to: found.TO } : {}),
    ...(purpose ? { for: purpose } : {}),
    ...(saysYes(found.STEP) ? { step: true as const } : {}),
  };
}

/**
 * Whether a choice is only a step of an act, by the mind's own closed answers and nothing read from its sentences: it answered STEP with
 * yes, or gave fewer minutes than the shortest an act may be.
 */
export function onlyAStep(chosen: Pick<Choice, "minutes" | "step">, shortest: number): boolean {
  return chosen.step === true || chosen.minutes < shortest;
}

/** The messages that ask again after a choice that was only a step: the choice as it was asked, the reply, and what was wrong with it. */
export function askAgainMessages(observation: string, replyText: string, chosen: Pick<Choice, "minutes" | "step" | "for">, shortest: number, { named = false }: { named?: boolean } = {}): Message[] {
  const why = chosen.step === true
    ? `That is only a step${chosen.for ? ` on the way to "${chosen.for}"` : ""}, and a step is not taken as an act.`
    : `You gave it ${chosen.minutes} ${chosen.minutes === 1 ? "minute" : "minutes"}. An act is ${shortest} minutes or more, so that is only a step${chosen.for ? ` on the way to "${chosen.for}"` : ""}.`;
  return [
    ...mindMessages(observation, { named }),
    { role: "assistant", content: replyText },
    { role: "user", content: `${why} Answer again with the same lines. Make DO the whole of what you are about, with the going, fetching and putting down inside it, and MINUTES how long all of it takes.` },
  ];
}

/**
 * The messages that ask again after a reply that says, word for word, what this person said before: the request as it was, the reply,
 * and when they said it (`earlier`, their record of it; `clockOf` says its minute).
 */
export function sayAgainMessages(messages: readonly Message[], replyText: string, earlier: { start: number }, clockOf: (minute: number) => string): Message[] {
  return [
    ...messages,
    { role: "assistant", content: replyText },
    { role: "user", content: `You said exactly that at ${clockOf(earlier.start)}, and it was heard. Answer again with the same lines: say something else, or leave SAY out.` },
  ];
}

/** Answering at once: someone spoken to in the middle of an act is asked straight away whether they say anything back and whether they stop. */
export const REPLY_SYSTEM = `You are one person in a household, on an ordinary day at home. You are told who you are, how you feel, what is in the house and what the others are doing.

You are in the middle of doing something, and someone has just spoken to you. Answer as this person would, just now. Ordinary is right: a word back, a question, nothing at all, or leaving what you are doing to see to it.

Never say again, word for word, what you have said before.

Answer with these lines and nothing else:
SAY: what you say back, aloud. Leave this line out if you say nothing.
TO: who you say it to: their names, or "everyone". Leave this line out if you say nothing.
STOP: "yes" if you stop what you are doing now, to do something else. "no" if you carry on with it.`;

const SPOKEN_TO = "and someone has just spoken to you.";

/** An answer as read: what is said back (null for nothing), to whom, and whether they stop what they are doing. */
export interface Answer {
  say: string | null;
  to?: string;
  stop: boolean;
}

/** The messages for an answer: the observation, then what they are doing and what was just said to them. */
export function replyMessages(observation: string, { doing, speaker, say }: { doing: string; speaker: string; say: string }): Message[] {
  return [
    { role: "system", content: REPLY_SYSTEM },
    { role: "user", content: `${observation}\n\nYou are in the middle of this: ${doing}\n\n${speaker} has just said to you: "${say}"` },
  ];
}

/** Reads an answer, or null if it has no STOP line and no SAY line. */
export function readReply(text: string): Answer | null {
  const found = readLabelled(text, ["SAY", "TO", "STOP"] as const);
  if (found.SAY === undefined && found.STOP === undefined) return null;
  const say = spoken(found.SAY);
  return { say, ...(say === null || !found.TO ? {} : { to: found.TO }), stop: saysYes(found.STOP) };
}

/**
 * The same seat for someone told of something other than a line said to them (someone waits on them, a knock, a ring): the answering
 * text with `happened` in place of having been spoken to, as "and you have just heard a knock at the front door." It is answered with the
 * same three lines and read by `readReply`. Whether they do anything about it is theirs to say; nothing in code decides it.
 */
export function toldSystem(happened: string): string {
  return REPLY_SYSTEM.replace(SPOKEN_TO, happened);
}

/** The messages for being told: the observation, what they are doing, and what the world sees, as one sentence the client writes from state. */
export function toldMessages(system: string, observation: string, { doing, sentence }: { doing: string; sentence: string }): Message[] {
  return [
    { role: "system", content: system },
    { role: "user", content: `${observation}\n\nYou are in the middle of this: ${doing}\n\n${sentence}` },
  ];
}

/**
 * What the mind is asked after it has chosen, where code chooses among candidates (src/mind/choice.ts): other acts it could take instead.
 * Range is asked for, including what the mind would not choose, because the menu is the mind's and the choice is code's.
 * `afterFor` is a line a client adds after the FOR line (the STEP line, where its world asks the mind whether an alternative is only a step).
 */
export const alternativesQuestion = (n: number, { afterFor = "" }: { afterFor?: string } = {}) => `Do not choose yet. Name ${n === 1 ? "one other thing" : `up to ${n} other things`} you could do now instead: real choices open to you here and now, as unlike what you chose and each other as you can, including ones you would not choose yourself. Each is a whole act, as before, never a step. For each, give these lines and nothing else:
DO: the act, as one plain sentence that begins with your name and says where in the house you do it and what with.
FOR: what it is for, in a few words.${afterFor ? `\n${afterFor}` : ""}
MINUTES: how many minutes it takes, as a number, five or more.
SAY: what you say aloud to whoever is in the room with you, if anything. Leave this line out if you say nothing.
TO: who you say it to: their names, or "everyone". Leave this line out if you say nothing.`;

/** The acts of a reply to `alternativesQuestion`, each read as a choice is, speech and all: a new act begins at each DO line. One that cannot be read is dropped. */
export function readAlternatives(text: string): Choice[] {
  const blocks: string[][] = [];
  for (const raw of String(text).split("\n")) {
    if (raw.trim().startsWith("DO:")) blocks.push([]);
    if (blocks.length) blocks[blocks.length - 1].push(raw);
  }
  return blocks.map((lines) => readMind(lines.join("\n"))).filter((act): act is Choice => act !== null).map((act) => ({ ...act, want: "" }));
}

/** Whether two acts are the same in their words, as lines are compared (`wordsOf`). */
export const sameAct = (x: { do: string }, y: { do: string }) => wordsOf(x.do) === wordsOf(y.do);
