/**
 * Choosing in code in a world on a clock (src/mind/choice.ts, "Worlds on a clock"): every candidate is begun in a probe that is always
 * rolled back, all are lived forward to ONE horizon, the longest of them as the world would begin it, and each is worth what it leaves
 * the chooser at that horizon less what holding back over it would. What a candidate is, how it is begun and how the world is lived
 * forward with nobody choosing are the client's.
 */
import { chooseAmong, probeSync, relativeTo, touched, worthOf, type Stake } from "../mind/choice.js";

export interface HorizonChoice {
  /** The index of the candidate to begin, or the number of candidates for holding back. */
  picked: number;
  /** Whether they hold back. */
  held: boolean;
  /** The minutes every candidate was lived over. */
  horizon: number;
  /** One number for each candidate, to a thousandth, null where it was refused; and 0 last, for holding back. */
  values: (number | null)[];
}

/**
 *   now         the minute it is
 *   candidates  the acts to weigh, the mind's own first
 *   begin       begins one as the world would, and says when it would end, or that it was refused (its place taken)
 *   liveTo      lives the world forward to a minute with nobody choosing
 *   stakes      what counts to the chooser as the world then stands, always in the same order
 *   least       the shortest horizon (when every candidate was refused)
 *   margin      how far a candidate must beat holding back
 *   probe       runs a function and takes back everything it wrote; the engine's savepoint unless told
 * When no candidate moves any stake differently from holding back, the mind's own stands (D9). Nothing is left changed.
 */
export function chooseOverHorizon<C>({ now, candidates, begin, liveTo, stakes, least = 5, margin = 0, probe = probeSync }: {
  now: number;
  candidates: readonly C[];
  begin: (candidate: C) => { refused?: unknown; end: number };
  liveTo: (minute: number) => void;
  stakes: () => Stake[];
  least?: number;
  margin?: number;
  probe?: <R>(fn: () => R) => R;
}): HorizonChoice {
  const begun = candidates.map((c) => probe(() => begin(c)));
  const horizon = Math.max(least, ...begun.filter((r) => !r.refused).map((r) => r.end - now));
  const after = (c: C | null) => probe(() => {
    if (c !== null) begin(c);
    liveTo(now + horizon);
    return stakes();
  });
  const hold = after(null);
  const tried = candidates.map((c, i) => (begun[i].refused ? null : after(c)));
  const values = relativeTo(worthOf(hold), tried.map((s) => (s ? worthOf(s) : null))).map((x) => (x === null ? null : Math.round(x * 1000) / 1000));
  const any = tried.some((s) => s !== null && touched(hold, s));
  const picked = chooseAmong(values, margin, any);
  return { picked, held: picked === candidates.length, horizon, values };
}
