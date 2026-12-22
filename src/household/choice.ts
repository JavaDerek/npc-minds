/**
 * A household mind's askings, put together from the pieces beside this file: the choice (asked again once after a step and once after a
 * line said before), an answer given at once (asked again once after a line said before), and the other acts a mind could take instead.
 */
import { askAgain, type Asked, type Rule } from "./ask.js";
import { MOST_ASKED, REPEAT_REFUSALS, STEP_REFUSALS, UNREADABLE } from "./clock.js";
import { alternativesQuestion, askAgainMessages, mindMessages, onlyAStep, readAlternatives, readMind, sameAct, sayAgainMessages, type Choice } from "./protocol.js";
import { saidBefore } from "./talk.js";
import type { Act, Message, Reply, Seat } from "./types.js";

/** How many acts are weighed at a choice made in code, the mind's own first; holding back is added to these. */
export const CANDIDATES = 3;

/** The rule that refuses a line this person has said word for word before, with when they said it. */
function repeatRule<R extends { say?: string | null }>(acts: readonly Act[], who: string, clock: (minute: number) => string, since?: number): Rule<R> {
  return {
    limit: REPEAT_REFUSALS,
    again: (read, replyText, messages) => {
      const earlier = read.say ? saidBefore(acts, who, read.say, since) : null;
      return earlier ? sayAgainMessages(messages, replyText, earlier, clock) : null;
    },
  };
}

interface Asking {
  mind: Seat;
  /** The day's records so far, by which a line said before is known. */
  acts: readonly Act[];
  who: string;
  /** Only a line said at this minute or later counts as said before (default: any). A client with days in its memory says which day is today. */
  since?: number;
  /** Says a minute as the mind is told it ("08:05"). */
  clock: (minute: number) => string;
  temperature?: number;
  /** The seed of the request at this place in the asking (`seedFor`). */
  seedOf: (index: number) => number;
}

/**
 * Asks one person for the next thing they do. A reply that cannot be read is asked for again, twice at most; one that is only a step
 * (the mind's own STEP line, or fewer minutes than `shortest`) is refused once with what was wrong; a line said word for word before is
 * refused once with when it was said. The last reply that could be read stands, a step among them: whether to take it is the caller's.
 */
export function askChoice({ mind, observation, acts, who, since, shortest, named = false, clock, temperature, seedOf }: Asking & { observation: string; shortest: number; named?: boolean }): Promise<Asked<Choice>> {
  return askAgain<Choice>({
    ask: (messages, index) => mind({ messages, temperature, seed: seedOf(index) }),
    read: readMind,
    messages: mindMessages(observation, { named }),
    rules: [
      { limit: STEP_REFUSALS, again: (read, replyText) => (onlyAStep(read, shortest) ? askAgainMessages(observation, replyText, read, shortest, { named }) : null) },
      repeatRule<Choice>(acts, who, clock, since),
    ],
    unreadable: UNREADABLE,
    most: MOST_ASKED,
  });
}

/**
 * Asks someone in the middle of an act for an answer, through whichever request `messages` is (spoken to, told of something) and
 * whichever `read` reads it. A line said word for word before is refused once. Only the last reply counts: one that cannot be read
 * ends the asking with nothing read, after `unreadable` of them (one, unless the caller asks again for its kind of answer).
 */
export function askAnswer<R extends { say?: string | null }>({ mind, messages, acts, who, since, read, unreadable = 1, clock, temperature, seedOf }: Asking & { messages: Message[]; read: (text: string) => R | null; unreadable?: number }): Promise<Asked<R>> {
  return askAgain<R>({
    ask: (asked, index) => mind({ messages: asked, temperature, seed: seedOf(index) }),
    read,
    messages,
    rules: [repeatRule<R>(acts, who, clock, since)],
    unreadable,
    most: MOST_ASKED,
    keep: "last",
  });
}

/**
 * After a choice, asks the mind once for other acts it could take instead (`asked` is the choice's own asking), and gives the candidates
 * to weigh, the mind's own first, `most` at most: steps and acts already named are dropped, and an act whose line was said word for word
 * before is kept without the line. Returns the candidates and the seat's reply, for the record.
 */
export async function otherActs({ mind, asked, acts, who, since, shortest, most = CANDIDATES, afterFor, temperature, seed }: Omit<Asking, "clock" | "seedOf"> & { asked: Asked<Choice>; shortest: number; most?: number; afterFor?: string; seed: number }): Promise<{ options: Choice[]; reply: Reply | null }> {
  if (!asked.read) return { options: [], reply: null };
  const options: Choice[] = [asked.read];
  const reply = await mind({ messages: [...asked.messages, { role: "assistant", content: asked.text }, { role: "user", content: alternativesQuestion(most - 1, { afterFor }) }], temperature, seed });
  for (const other of readAlternatives(reply.text)) {
    if (options.length < most && !onlyAStep(other, shortest) && !options.some((one) => sameAct(one, other))) options.push(other.say && saidBefore(acts, who, other.say, since) ? { ...other, say: null, to: undefined } : other);
  }
  return { options, reply };
}
