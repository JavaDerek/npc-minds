import { chooseAmong, probe as coreProbe, touched, worthOf, type Stake } from "../mind/choice.js";
import type { WorldState } from "../world/state.js";

type Bodies = Pick<WorldState, "person" | "companion">;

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

/** D3: the probe, now the generic one (src/mind/choice.ts). */
export const probe: <T>(fn: () => Promise<T>) => Promise<T> = coreProbe;

/** A body's stakes as the generic choice reads them: the room's stakes that this body carries, in the room's order. */
function stakesOf(state: Bodies, id: string, stakes: readonly string[]): Stake[] {
  const body = [state.person, state.companion].find((b) => b?.id === id);
  if (!body) return [];
  return stakes.flatMap((key) => {
    const p = body.props[key];
    return p === undefined ? [] : [{ value: p.value, min: p.min }];
  });
}

/** D4: a body's worth over the room's stakes, each the log of one more than its value above its minimum, so a point means more to whoever has less. */
export function worth(state: Bodies, id: string, stakes: readonly string[]): number {
  return worthOf(stakesOf(state, id, stakes));
}

/** D4: how much the other body's worth counts to a chooser, morality over four; with no point told, the middle. */
export const otherWeight = (t: { morality?: number }) => (t.morality ?? 2) / 4;

/** D5: how far an act must beat holding back before it is chosen, a tenth for each point below fully active; none with no point told. */
export const actMargin = (t: { activity?: number }) => (t.activity === undefined ? 0 : (4 - t.activity) * 0.1);

/** The value of a change, to a chooser: its own worth's change plus the other's, weighed. */
export function valueOf(before: Bodies, after: Bodies, me: string, other: string, stakes: readonly string[], weight: number): number {
  return worth(after, me, stakes) - worth(before, me, stakes) + weight * (worth(after, other, stakes) - worth(before, other, stakes));
}

/** Whether a probe moved any value at stake, of either body. */
export function touchesStakes(before: Bodies, after: Bodies, stakes: readonly string[]): boolean {
  return [before.person, before.companion].some((b) => {
    if (!b) return false;
    const was = stakesOf(before, b.id, stakes);
    const is = stakesOf(after, b.id, stakes);
    return was.length !== is.length || touched(was, is);
  });
}

/** The generic choice (src/mind/choice.ts), under the name this loop has always called it: D5's margin, D9's rule, holding back last. */
export const choose = chooseAmong;
