import { getDatabase } from "run-dmcp";
import type { WorldState } from "../world/state.js";

/**
 * The mixed-world mind's choice (docs/DESIGN-2026-11-05-MIXED-RIVAL.md): the mind proposes, the referee rules each candidate inside a probe
 * that is always rolled back, and code chooses by what the room says counts, weighed by the chooser's traits. Off unless asked.
 */
export interface DecideOptions {
  /** Which seats choose this way. */
  seats: readonly ("person" | "companion")[];
  /** How many acts a seat may weigh, its own first; holding back is added to these. */
  candidates: number;
}

export const DECIDE_VERSION = "decide-v3 (code chooses only when a candidate touches a stake; decide-v2 propose a range, rule in a probe, choose; 2026-11-06)";

/**
 * D2: asked once, after the mind has chosen, for other acts it could take instead. It asks for range, including what the mind would not choose,
 * because the menu is the mind's ideas and the choice is code's: a passive mind asked only for "other things" names only idle ones (2026-11-05 smoke).
 */
export const ALTERNATIVES_QUESTION = (n: number) =>
  `Do not take a turn yet. Name up to ${n} other things you could do now instead: real choices open to you here, as unlike each other as you can, including ones you would not choose yourself. One per line, each beginning STEP:.`;

/** D7: what a mind hears about what it did. */
export const didThis = (step: string) => `You did: ${step}`;
export const HELD_BACK = "You held back this turn.";

/**
 * D3: run `fn` against the live engine database and take back every write it made, returned or thrown, as Brink's forward model does. The
 * savepoint spans awaits; that is safe only because one fight runs per process and nothing else writes while a probe is open.
 */
export async function probe<T>(fn: () => Promise<T>): Promise<T> {
  const db = getDatabase();
  db.exec("SAVEPOINT decide_probe");
  try {
    return await fn();
  } finally {
    db.exec("ROLLBACK TO decide_probe");
    db.exec("RELEASE decide_probe");
  }
}

/** D4: a body's worth over the room's stakes, each the log of one more than its value above its minimum, so a point means more to whoever has less. */
export function worth(state: Pick<WorldState, "person" | "companion">, id: string, stakes: readonly string[]): number {
  const body = [state.person, state.companion].find((b) => b?.id === id);
  if (!body) return 0;
  return stakes.reduce((sum, key) => {
    const p = body.props[key];
    return p === undefined ? sum : sum + Math.log(1 + p.value - p.min);
  }, 0);
}

/** D4: how much the other body's worth counts to a chooser, morality over four; with no point told, the middle. */
export const otherWeight = (t: { morality?: number }) => (t.morality ?? 2) / 4;

/** D5: how far an act must beat holding back before it is chosen, a tenth for each point below fully active; none with no point told. */
export const actMargin = (t: { activity?: number }) => (t.activity === undefined ? 0 : (4 - t.activity) * 0.1);

/** The value of a change, to a chooser: its own worth's change plus the other's, weighed. */
export function valueOf(before: Pick<WorldState, "person" | "companion">, after: Pick<WorldState, "person" | "companion">, me: string, other: string, stakes: readonly string[], weight: number): number {
  return worth(after, me, stakes) - worth(before, me, stakes) + weight * (worth(after, other, stakes) - worth(before, other, stakes));
}

/** Whether a probe moved any value at stake, of either body. */
export function touchesStakes(before: Pick<WorldState, "person" | "companion">, after: Pick<WorldState, "person" | "companion">, stakes: readonly string[]): boolean {
  const bodies = (s: Pick<WorldState, "person" | "companion">) => [s.person, s.companion].filter((b): b is NonNullable<typeof b> => !!b);
  return bodies(before).some((b) => stakes.some((k) => b.props[k]?.value !== bodies(after).find((a) => a.id === b.id)?.props[k]?.value));
}

/**
 * The best candidate, or the index of holding back (the last) when none beats it by the margin. Ties go to the earlier, the mind's own first.
 * D9 (2026-11-06): when no candidate touches a stake (`touched` false), the mind's own step, the first: code decides inside the model, and
 * a step that changes nothing it counts is the open world's. Scored one step at a time, a step on the way to an act (tuning the radio before
 * the order) is worth nothing and lost every tie with holding back, so a mind could never take an act of two steps (2026-11-06 smoke).
 */
export function choose(values: readonly (number | null)[], margin: number, touched = true): number {
  if (!touched) return 0;
  const hold = values.length - 1;
  let best = hold;
  for (let i = 0; i < hold; i++) {
    const v = values[i];
    if (v !== null && v > margin && (best === hold || v > (values[best] as number))) best = i;
  }
  return best;
}
