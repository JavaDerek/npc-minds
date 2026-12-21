/**
 * The measures a day is judged by, as far as they are about minds and not about any one world: how many choices, how many could not be
 * read, were refused or cut short, how much was said, how the lines asked at once went, and how often someone said again what they had
 * said. Counted from the day's records by closed keys; nobody's prose is read.
 */
import { wordsOf } from "./talk.js";
import type { Act } from "./types.js";

export interface DayMeasures {
  /** Choices resolved: every record that is not a line said outside an act. */
  acts: number;
  /** Of them, replies that could be read by no label. */
  unreadable: number;
  /** Of them, acts that began nothing (the place was taken, the way blocked). */
  refused: number;
  /** Of them, acts that ended before their time. */
  cutShort: number;
  /** Acts that began: neither unreadable nor refused. */
  began: number;
  /** Of those that began, acts with something said aloud. */
  said: number;
  /** Lines asked for outside an act (answers given at once): how many, how many were said aloud, how many ended an act. */
  lines: { asked: number; said: number; stopped: number };
  /** Lines of anyone's, in an act or outside one, said word for word as one of their own before. */
  repeated: number;
}

/** Counts a day. `counted` leaves out of `lines` whatever lines the world counts elsewhere (its own notices); every line counts unless told. */
export function dayMeasures(acts: readonly Act[], { counted = () => true }: { counted?: (line: Act) => boolean } = {}): DayMeasures {
  const m: DayMeasures = { acts: 0, unreadable: 0, refused: 0, cutShort: 0, began: 0, said: 0, lines: { asked: 0, said: 0, stopped: 0 }, repeated: 0 };
  const before = new Set<string>();
  for (const act of acts) {
    if (act.say) {
      const key = `${act.who}\t${wordsOf(act.say)}`;
      if (before.has(key)) m.repeated += 1;
      else before.add(key);
    }
    if (act.line) {
      if (!counted(act)) continue;
      m.lines.asked += 1;
      if (act.say) m.lines.said += 1;
      if (act.stops != null) m.lines.stopped += 1;
      continue;
    }
    m.acts += 1;
    if (act.cutShortBy) m.cutShort += 1;
    if (act.unreadable) { m.unreadable += 1; continue; }
    if (act.refused) { m.refused += 1; continue; }
    m.began += 1;
    if (act.say) m.said += 1;
  }
  return m;
}
