/**
 * The observation's memory: what someone is told of the day so far, made from its records. Their own acts with how long each took, the
 * one thing most of their day has gone on, their own words and what the others said where they were, and a line said to them marked so.
 * Every line says what is so; code groups by closed keys and compares minutes and rooms, and reads no meaning.
 */
import { lastWhere } from "./last.js";
import type { Act } from "./types.js";

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** "7:05 in the morning", from a minute counted from a midnight. */
export function clockWords(minute: number): string {
  const m = ((Math.round(minute) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const part = h < 5 ? "at night" : h < 12 ? "in the morning" : h < 17 ? "in the afternoon" : h < 21 ? "in the evening" : "at night";
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m % 60).padStart(2, "0")} ${part}`;
}

/** "07:05", from a minute counted from a midnight. */
export const clock = (minute: number) => `${String(Math.floor((((minute % 1440) + 1440) % 1440) / 60)).padStart(2, "0")}:${String(((minute % 60) + 60) % 60).padStart(2, "0")}`;

/** The day a minute falls on, when the run's first midnight began the weekday numbered `weekday` (0 is Monday). */
export function dayWords(minute: number, weekday: number): string {
  return WEEKDAYS[(weekday + Math.floor(minute / 1440)) % 7];
}

/** Minutes as words: "5 hours 10 minutes", "2 hours", "45 minutes". */
export function hoursWords(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  const part = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  return [h ? part(h, "hour") : "", m || !h ? part(m, "minute") : ""].filter(Boolean).join(" ");
}

/** How many of their own acts of the day someone is shown. */
export const DONE_TODAY = 8;
/** The least time one motion must have taken of someone's day for them to be told of it. */
export const MOST_OF_DAY = 120;
/** How many lines of what was said someone remembers: their own and those said where they were. */
export const REMEMBERED = 12;
/** How many lines said in the room since they last chose someone is told. */
export const HEARD = 6;

const dayOf = (minute: number) => Math.floor(minute / 1440);

/** The act someone is in the middle of at `t`: their latest, if it has not ended and was not refused. Otherwise null. */
export function doing<A extends Act>(acts: readonly A[], who: string, t: number): A | null {
  const last = lastWhere(acts, (act) => act.who === who && !act.line);
  return last && last.end > t && !last.refused ? last : null;
}

/** Someone's own acts (never lines) of the day the minute `t` falls on, the latest `limit` of them, in order. */
export function doneToday<A extends Act>(acts: readonly A[], who: string, t: number, limit = DONE_TODAY): A[] {
  return acts.filter((act) => act.who === who && !act.line && dayOf(act.start) === dayOf(t)).slice(-limit);
}

/** How long an act took and whether it was only a step of an act, as it is added to its line: " (12 minutes.)". Nothing for an act that was refused. */
export function tookWords(act: Act): string {
  if (act.refused) return "";
  const took = act.end - act.start;
  return ` (${took} ${took === 1 ? "minute" : "minutes"}${act.step ? `: only a step${act.for ? ` on the way to ${act.for}` : ""}` : ""}.)`;
}

/** The one motion most of a day has gone on. */
export interface Most {
  motion: string;
  minutes: number;
  count: number;
  /** When the first act of it began. */
  since: number;
  /** The words of the latest act of it. */
  latest: string;
}

/**
 * The motion that has taken the most of these acts' minutes up to `t`, if it is MOST_OF_DAY or more. Acts with no motion, refused acts
 * and whatever the world counts as rest (`resting`: a night's sleep) are not counted. Only the latest few acts are listed to a mind, so
 * without this a day of one thing looks like a morning of it.
 */
export function mostOfDay(acts: readonly Act[], t: number, { resting = () => false }: { resting?: (act: Act) => boolean } = {}): Most | null {
  const by = new Map<string, Most>();
  for (const act of acts) {
    if (!act.motion || resting(act) || act.refused) continue;
    const minutes = Math.max(0, Math.min(act.end, t) - act.start);
    const one = by.get(act.motion) ?? { motion: act.motion, minutes: 0, count: 0, since: act.start, latest: "" };
    one.minutes += minutes;
    one.count += 1;
    one.latest = act.do ?? "";
    by.set(act.motion, one);
  }
  const top = [...by.values()].sort((x, y) => y.minutes - x.minutes)[0];
  return top && top.minutes >= MOST_OF_DAY ? top : null;
}

/** What someone is told of it, with their own words for the latest act of it. */
export function mostOfDayLine(most: Most): string {
  return `Most of your day so far has gone on one thing: ${hoursWords(most.minutes)} in ${most.count} acts since ${clock(most.since)}, the latest "${most.latest}"`;
}

/**
 * What was said, as `who` has it, in the room they are in now:
 *   heard       what someone else said in this room since they last chose (told once, as new)
 *   remembered  before that: their own words, and what anyone else said in the room they were in when it was said, in the order it was
 *               said. The room they were in is that of their latest act before the line; the record has none for the time before
 *               their first act, so what was said then is told once, as new, and is not remembered.
 * Nothing here judges what is a question or an answer.
 */
export function talkMemory<A extends Act>(acts: readonly A[], who: string, room: string | null): { remembered: A[]; heard: A[] } {
  const mine = acts.filter((act) => act.who === who && !act.line);
  const since = mine.at(-1)?.start ?? -Infinity;
  const heard = acts.filter((act) => act.who !== who && Boolean(act.say) && act.room === room && act.start >= since);
  const earlier = (x: Act, y: Act) => x.start - y.start || (x.n ?? 0) - (y.n ?? 0);
  const roomWhen = (act: Act) => lastWhere(mine, (own) => earlier(own, act) < 0)?.room ?? null;
  const remembered = acts.filter((act) => Boolean(act.say) && (act.who === who || (!heard.includes(act) && roomWhen(act) === act.room)));
  return { remembered, heard };
}

/**
 * `talkMemory` as the lines of an observation, each part after an empty line, and nothing where nothing was said: the latest REMEMBERED
 * of what is remembered, then the latest HEARD of what is new. A line said to them and not to everyone else (by the speaker's own TO
 * line; `others` is how many other people there are) is marked ", to you", so that what was answered to them stands out.
 */
export function talkLines(acts: readonly Act[], who: string, { room, nameOf, others, when = (act) => clock(act.start) }: { room: string | null; nameOf: (id: string) => string; others: number; when?: (act: Act) => string }): string[] {
  const { remembered, heard } = talkMemory(acts, who, room);
  const toYou = (act: Act) => (Array.isArray(act.to) && act.to.includes(who) && act.to.length < others ? ", to you" : "");
  const lines: string[] = [];
  if (remembered.length) {
    lines.push("", "What you said before now, and what the others said where you were, the latest last:");
    for (const act of remembered.slice(-REMEMBERED)) lines.push(`  ${act.who === who ? "You" : `${nameOf(act.who)}${toYou(act)}`}, at ${when(act)}: "${act.say}"`);
  }
  if (heard.length) {
    lines.push("", "Said in this room since you last chose:");
    for (const act of heard.slice(-HEARD)) lines.push(`  ${nameOf(act.who)}${toYou(act)}, at ${when(act)}: "${act.say}"`);
  }
  return lines;
}
