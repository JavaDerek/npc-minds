/**
 * The problem sets, in one place: every command that takes a set (paste, author, play, check-worlds,
 * audit-packet) and every schema that names one reads this list. A new draw is one line here, plus its
 * `data/macgyver/<set>.json`; a test holds the files to the list.
 *
 * Held-out 1 (`heldout`) is retired: its second play was tuned on (REPORT 2026-10-18 §7). Held-out 2
 * (`heldout2`, seed 20261018) was played once on 2026-10-18 and stopped at 7 of 24 by the owner's 90% rule;
 * its 17 unplayed problems are a clean reserve. `tuning2` (48) and `heldout3` (24) were drawn 2026-10-18 for the
 * overnight loop (docs/OVERNIGHT-LOOP.md): tune on tuning2, never read heldout3, play it once at the end. `tuning3` (24)
 * was drawn 2026-10-19 on Derek's request: a fresh tuning set to loop on until the 90%-of-prose target is met.
 */
export const SET_SIZES: Record<(typeof PROBLEM_SETS)[number], number> = { tuning: 24, heldout: 24, heldout2: 24, tuning2: 48, heldout3: 24, tuning3: 24 };
export const PROBLEM_SETS = ["tuning", "heldout", "heldout2", "tuning2", "heldout3", "tuning3"] as const;
export type ProblemSet = (typeof PROBLEM_SETS)[number];

/** The sets drawn to be scored, never tuned on; play of each needs the owner's sign-off. */
export const HELD_OUT_SETS = ["heldout", "heldout2", "heldout3"] as const satisfies readonly ProblemSet[];
export type HeldOutSet = (typeof HELD_OUT_SETS)[number];

/** For usage lines: `tuning|heldout|heldout2`. */
export const SET_USAGE = PROBLEM_SETS.join("|");

export function isProblemSet(set: string | undefined): set is ProblemSet {
  return (PROBLEM_SETS as readonly (string | undefined)[]).includes(set);
}

export function isHeldOutSet(set: string | undefined): set is HeldOutSet {
  return (HELD_OUT_SETS as readonly (string | undefined)[]).includes(set);
}
