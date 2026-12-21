/**
 * The records the household pieces read and the seats they ask. A client keeps its world where it likes (the engine, for one that is
 * measured) and hands these pieces only records of this shape; every field beyond the few named is the client's own and is carried untouched.
 */

/** One message of a request to a seat. */
export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

/** What a seat answers: its words, and whatever the transport says about the call. */
export interface Reply {
  text: string;
  meta?: unknown;
}

/** What a seat is asked. */
export interface SeatRequest {
  messages: Message[];
  format?: unknown;
  temperature?: number;
  seed?: number;
}

/** A seat: a model asked one request at a time. Every seat has a scripted form (`scriptedSeat`), and no test asks a live one. */
export type Seat = (request: SeatRequest) => Promise<Reply>;

/**
 * One record of a day, as the world kept it: an act someone began (from `start` to `end`, in minutes on the world's clock), or a line
 * said outside an act (`line`: an answer given at once, which takes no time). Closed keys only; `do` and `say` are the mind's own words
 * and are never read for meaning.
 */
export interface Act {
  who: string;
  start: number;
  end: number;
  /** The record's number in the run, by which records at one minute are ordered. */
  n?: number;
  /** A line said outside an act. */
  line?: boolean;
  /** The act in the mind's words. */
  do?: string;
  /** What was said aloud, if anything. */
  say?: string | null;
  /** Who it was said to, by id. */
  to?: string[];
  /** Where it was done or said. */
  room?: string | null;
  /** The closed key the act was staged with, by which a day's acts are grouped. */
  motion?: string | null;
  /** The act began nothing (its place was taken, its way blocked): what refused it. */
  refused?: unknown;
  /** The reply could be read by no label, and they stood idle. */
  unreadable?: boolean;
  /** The act was only a step of an act, taken as it was after being refused once. */
  step?: boolean;
  /** What the act was for, in the mind's words. */
  for?: string;
  /** For a line: the number of the act it ended, where the speaker stopped to say it. */
  stops?: number | null;
  /** The act ended before its time: what ended it. */
  cutShortBy?: unknown;
  [key: string]: unknown;
}
