import { drawHeldOut, screenSample, SCREEN_SEED, usedIds, type MacGyverProblem } from "./macgyver.js";

/**
 * DESIGN §6: "the report uses a fresh, never-touched sample of MacGyver's solvable unconventional
 * problems, drawn by seed before anything is built." The seed is new (the screen's was 20261015, the day
 * it ran; this is the day the draw was made) and is never changed: re-drawing because a set looks hard is
 * exactly the tuning-on-the-test-set this list exists to prevent.
 */
export const HELDOUT_SEED = 20261016;
export const HELDOUT_COUNT = 24;

export interface ProblemList {
  description: string;
  seed: number;
  sourceSha256: string;
  problems: { id: string; problem: string }[];
}

export interface DrawArtifacts {
  tuning: ProblemList;
  heldout: ProblemList;
  screenUsed: { description: string; sourceSha256: string; ids: string[] };
}

const brief = (p: MacGyverProblem) => ({ id: p.id, problem: p.problem });

export function buildDrawArtifacts(problems: readonly MacGyverProblem[], sourceSha256: string): DrawArtifacts {
  const sample = screenSample(problems);
  const used = usedIds(sample);
  const heldout = drawHeldOut(problems, used, HELDOUT_SEED, HELDOUT_COUNT);
  return {
    tuning: {
      description:
        "TUNING set: the 24 solvable unconventional problems the 2026-10-15 screen ran (screen.py sample(), seed 20261015). Build and tune against these only.",
      seed: SCREEN_SEED,
      sourceSha256,
      problems: sample.tuning.map(brief),
    },
    heldout: {
      description:
        "HELD-OUT set (DESIGN §6): 24 solvable unconventional problems drawn with a new seed from those the screen never touched. Not read while building; used only for the report.",
      seed: HELDOUT_SEED,
      sourceSha256,
      problems: heldout.map(brief),
    },
    screenUsed: {
      description:
        "Every id the 2026-10-15 screen ran or calibrated on: 24 solvable + 8 unsolvable (seed 20261015), referee calibration A (40) and B (40). Excluded from the held-out draw.",
      sourceSha256,
      ids: [...used],
    },
  };
}
