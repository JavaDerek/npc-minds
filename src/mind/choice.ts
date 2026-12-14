import { getDatabase } from "run-dmcp";

/**
 * The mixed-world mind's choice, with no world in it (docs/DESIGN-2026-11-05-MIXED-RIVAL.md, D3 to D5 and D9; made generic 2026-12-14).
 *
 * A mind proposes candidate acts; each is resolved by the world's real rules inside a probe that is always rolled back; code chooses by
 * what the world says counts. Nothing here knows how many bodies a world has, what its values are called or how an act is resolved: the
 * caller turns whatever it holds into `Stake`s and numbers, and keeps its own weighing of one body against another.
 *
 * The contract of `chooseAmong`: one value per candidate, the mind's own first, and LAST the value of holding back. Values are relative to
 * holding back, so holding back is 0.
 *
 * Worlds on a clock. Where acts take time, candidates differ in length, and an act's worth at its own end cannot be compared with
 * another's at a different moment, nor with a world that kept moving while nothing was done. The one rule: every candidate is compared
 * over ONE horizon (the caller's, at least as long as its longest candidate), and a candidate's value is its worth at that horizon LESS
 * THE WORTH OF HOLDING BACK OVER THE SAME HORIZON. Holding back is then 0, as above, and `chooseAmong` applies unchanged. `relativeTo`
 * does the subtraction.
 */

/** One thing that counts to a chooser: where it stands, the floor it is measured from, and how much it counts beside the others (1 unless told). */
export interface Stake {
  value: number;
  min: number;
  weight?: number;
}

/**
 * D4: the worth of a set of stakes, each its weight times the log of one more than its value above its minimum, so the same point means
 * more to whoever has less. A value below its minimum counts as at it: the log never sees a negative.
 */
export function worthOf(stakes: readonly Stake[]): number {
  return stakes.reduce((sum, s) => sum + (s.weight ?? 1) * Math.log(1 + Math.max(0, s.value - s.min)), 0);
}

/** D9: whether any stake's value moved, compared place by place. The two lists are the same stakes, before and after. */
export function touched(before: readonly Stake[], after: readonly Stake[]): boolean {
  if (before.length !== after.length) throw new Error(`touched: the lists differ in length (${before.length} before, ${after.length} after); they must be the same stakes in the same order`);
  return before.some((s, i) => s.value !== after[i].value);
}

/** For a world on a clock (the header's rule): each worth at the horizon less the worth of holding back over it, then holding back itself, last, at 0. */
export function relativeTo(hold: number, worths: readonly (number | null)[]): (number | null)[] {
  return [...worths.map((w) => (w === null ? null : w - hold)), 0];
}

/**
 * The best candidate, or the index of holding back (the last) when none beats it by the margin (D5). Ties go to the earlier, the mind's own
 * first. A null is a candidate that could not be ruled or begun; it is never chosen.
 * D9 (2026-11-06): when no candidate touches a stake (`touched` false), the mind's own step, the first: code decides inside the model, and
 * a step that changes nothing it counts is the open world's. Scored one step at a time, a step on the way to an act (tuning the radio before
 * the order) is worth nothing and lost every tie with holding back, so a mind could never take an act of two steps (2026-11-06 smoke).
 */
export function chooseAmong(values: readonly (number | null)[], margin: number, touched = true): number {
  if (!touched) return 0;
  const hold = values.length - 1;
  let best = hold;
  for (let i = 0; i < hold; i++) {
    const v = values[i];
    if (v !== null && v > margin && (best === hold || v > (values[best] as number))) best = i;
  }
  return best;
}

/**
 * D3: run `fn` against the live engine database and take back every write it made, returned or thrown, as Brink's forward model does. The
 * savepoint spans awaits; that is safe only because one fight runs per process and nothing else writes while a probe is open.
 */
export async function probe<T>(fn: () => T | Promise<T>): Promise<T> {
  const db = getDatabase();
  db.exec("SAVEPOINT choice_probe");
  try {
    return await fn();
  } finally {
    db.exec("ROLLBACK TO choice_probe");
    db.exec("RELEASE choice_probe");
  }
}

/** D3 for a world whose resolution never awaits: the same savepoint, opened and taken back within one call, so nothing can write between. */
export function probeSync<T>(fn: () => T): T {
  const db = getDatabase();
  db.exec("SAVEPOINT choice_probe_sync");
  try {
    return fn();
  } finally {
    db.exec("ROLLBACK TO choice_probe_sync");
    db.exec("RELEASE choice_probe_sync");
  }
}
