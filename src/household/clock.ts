/**
 * The loop for a world that runs on a clock with many minds: whoever is free chooses, one person at a time, so each sees what the one
 * before began; when nobody is free, time passes to the moment the next thing is due. The world is the client's: what an act is, how it
 * is ruled and resolved, and what else is due (a caller, a pet, a ring) are behind `ClockWorld`.
 */

/** How long someone stands doing nothing when the mind's reply could not be read. */
export const IDLE = 10;
/** How many replies that cannot be read end a choice. */
export const UNREADABLE = 2;
/**
 * How many times in one choice a reply that is only a step of an act is refused and asked for again. After that the step is taken as it
 * is and recorded as one, so nobody is ever left choosing.
 */
export const STEP_REFUSALS = 1;
/** How many times in one choice or answer a line said word for word before is refused and asked for again. */
export const REPEAT_REFUSALS = 1;
/** The most a mind is asked in one choice: each refusal, the reply after it, and one that could not be read. */
export const MOST_ASKED = STEP_REFUSALS + REPEAT_REFUSALS + UNREADABLE;

/** The sampling seed of one request: the run's seed, the number of the choice it belongs to (`n`), and its place among that choice's requests. */
export const seedFor = (seed: number, n: number, index: number) => seed + n * MOST_ASKED + index;

/** What the loop needs of a world. Minutes are counted on the world's own clock. */
export interface ClockWorld {
  /** The minute it is. */
  now(): number;
  /** Whatever the world itself has due at this minute, settled before anyone chooses (who is back, what has arrived). Called at each moment before the end. */
  settle?(): Promise<void>;
  /** Who is free to choose at this minute, in the order they choose. */
  free(): string[];
  /** With nobody free: the next minute something happens (an act ends, something is due). */
  nextMoment(): number;
  /** Passes this many minutes with nobody choosing. */
  pass(minutes: number): void;
  /** One person's turn: they are asked, their act is ruled and begun and recorded, and whatever follows at once (answers, notices) is done. */
  turn(who: string): Promise<void>;
  /** How many turns the run has taken so far, answers given at once among them. */
  turns(): number;
}

/**
 * Runs the world from its clock as it stands until the minute `until`, or until `maxTurns` turns have been taken and someone is next
 * free to choose. Returns how many turns were taken in all and which of the two stopped it.
 */
export async function runOnClock(world: ClockWorld, { until, maxTurns = Infinity }: { until: number; maxTurns?: number }): Promise<{ turns: number; stopped: "until" | "maxTurns" }> {
  for (;;) {
    if (world.settle && world.now() < until) await world.settle();
    const t = world.now();
    if (t >= until) return { turns: world.turns(), stopped: "until" };
    const free = world.free();
    if (!free.length) {
      world.pass(Math.min(world.nextMoment(), until) - t);
      continue;
    }
    if (world.turns() >= maxTurns) return { turns: world.turns(), stopped: "maxTurns" };
    await world.turn(free[0]);
  }
}
