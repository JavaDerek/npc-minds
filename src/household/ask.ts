/**
 * Asking again: a reply that breaks a rule is refused and asked for once more with what was wrong, a bounded number of times, so that
 * nobody is ever left choosing. What a rule is belongs to whoever asks (a step that is not an act, a line said word for word before);
 * each is decided by closed answers and comparisons, never by what a sentence means.
 */
import type { Message, Reply } from "./types.js";

/** One rule a reply may break. */
export interface Rule<R> {
  /** How many times in one asking this rule refuses a reply; after that the reply is taken as it is. */
  limit: number;
  /** The messages that ask again if `read` breaks the rule (`messages` is the request it answered, `replyText` its words), or null if it does not. */
  again: (read: R, replyText: string, messages: Message[]) => Message[] | null;
}

/** What an asking came to. */
export interface Asked<R> {
  /** Every reply given, in order: the record of the asking. */
  replies: Reply[];
  /** The reply that stands, read; null where none could be read. */
  read: R | null;
  /** The words of the reply that stands, or "" for none. */
  text: string;
  /** The request as it last stood, with whatever was added in asking again. */
  messages: Message[];
}

/**
 * Asks, reads, and asks again.
 *   ask         asks the seat: the messages, and the place of this request in the asking (0 first), for its seed
 *   read        reads a reply, or gives null for one that cannot be read
 *   rules       tried in order on each reply that reads; the first one broken, with refusals left, asks again
 *   unreadable  how many replies that cannot be read end the asking; before that, the same request is asked again
 *   most        the most requests in all; the asking ends there whatever the last reply was
 *   keep        "readable" (the default): the last reply that could be read stands, even if a later one could not. "last": only the
 *               last reply counts, so an asking that ends on one that cannot be read has read nothing.
 */
export async function askAgain<R>({ ask, read, messages, rules = [], unreadable, most, keep = "readable" }: {
  ask: (messages: Message[], index: number) => Promise<Reply>;
  read: (text: string) => R | null;
  messages: Message[];
  rules?: readonly Rule<R>[];
  unreadable: number;
  most: number;
  keep?: "readable" | "last";
}): Promise<Asked<R>> {
  const replies: Reply[] = [];
  const used = rules.map(() => 0);
  let stands: R | null = null;
  let text = "";
  let unread = 0;
  asking: while (replies.length < most) {
    const reply = await ask(messages, replies.length);
    replies.push(reply);
    const got = read(reply.text);
    if (got === null) {
      if (keep === "last") {
        stands = null;
        text = "";
      }
      if (++unread >= unreadable) break;
      continue;
    }
    stands = got;
    text = reply.text;
    for (let i = 0; i < rules.length; i += 1) {
      if (used[i] >= rules[i].limit) continue;
      const next = rules[i].again(got, reply.text, messages);
      if (!next) continue;
      used[i] += 1;
      messages = next;
      continue asking;
    }
    break;
  }
  return { replies, read: stands, text, messages };
}
