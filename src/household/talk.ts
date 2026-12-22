/**
 * Talk in a household: who a line is to, who hears it, whether it was said before, and a line that asks something being answered at
 * once. Code matches names, compares words and reads a question mark; it reads no meaning.
 */
import { lastWhere } from "./last.js";
import type { Act } from "./types.js";

/**
 * The most lines one conversation has, the first among them: a line said in an act, then each answer to it and to the answers. Bounded,
 * so that two people can never talk for ever in one minute.
 */
export const CONVERSATION = 6;

/** A line's words as they are compared for saying them again: letters, numbers and single spaces, in small letters. */
export function wordsOf(say: unknown): string {
  return String(say ?? "").toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** Whether a line asks something. Code reads only the question mark: a line with one asks, a line without one is heard and not answered. */
export function asks(say: unknown): boolean {
  return /[?\uFF1F]/.test(String(say ?? ""));
}

/** The record of this person's that `say` repeats word for word, the latest, or null. With `since`, only a line said at that minute or later. */
export function saidBefore<A extends Pick<Act, "who" | "say" | "start">>(acts: readonly A[], who: string, say: unknown, since = -Infinity): A | null {
  const words = wordsOf(say);
  if (!words) return null;
  return lastWhere(acts, (act) => act.who === who && Boolean(act.say) && act.start >= since && wordsOf(act.say) === words) ?? null;
}

/**
 * Who a line is to, by the TO line's names: the ids of the household it names, in the household's order, or every other person if it
 * names nobody of it (or says everyone, or there is no TO line).
 */
export function addressed(people: readonly { id: string; name: string }[], who: string, to: string | undefined | null): string[] {
  const others = people.filter((p) => p.id !== who);
  const words = String(to ?? "").toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  const named = others.filter((p) => words.includes(p.name.toLowerCase()));
  return (named.length ? named : others).map((p) => p.id);
}

/**
 * Who hears a line as said to them: those its TO line names, wherever they are; or, naming nobody of the household (or all of it),
 * everyone else in `room`, the room it is said in (the speaker's own unless told).
 */
export function hearers(people: readonly { id: string; name: string; room: string | null }[], who: string, to: string | undefined | null, room: string | null = people.find((p) => p.id === who)?.room ?? null): string[] {
  const ids = addressed(people, who, to);
  return to && ids.length < people.length - 1 ? ids : ids.filter((id) => people.find((p) => p.id === id)?.room === room);
}

/** A line as `converse` passes it on: who said it, what, and to whom. */
export type Line = Pick<Act, "who" | "say" | "to">;

/**
 * A conversation: each one a line is said to who can answer is asked at once (`answer`, which records what they say), but only when the
 * line asks something. An answer said aloud that itself asks something is answered in turn, up to `cap` lines in all, the first among
 * them. Whoever cannot answer just now (`canAnswer`: free and about to choose, elsewhere, asleep) hears the line when they next choose.
 * `stop` ends it early (a run's limit on turns).
 */
export async function converse<L extends Line>(first: L, { cap = CONVERSATION, canAnswer, answer, stop = () => false }: {
  cap?: number;
  canAnswer: (id: string, line: L) => boolean;
  answer: (id: string, line: L) => Promise<L>;
  stop?: () => boolean;
}): Promise<void> {
  const queue: L[] = [first];
  let said = 1;
  while (queue.length) {
    const line = queue.shift() as L;
    if (!asks(line.say)) continue;
    for (const id of line.to ?? []) {
      if (said >= cap || stop()) return;
      if (id === line.who || !canAnswer(id, line)) continue;
      const result = await answer(id, line);
      if (result.say) {
        said += 1;
        queue.push(result);
      }
    }
  }
}
