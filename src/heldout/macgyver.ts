import { PyRandom } from "./pyRandom.js";

/**
 * The MacGyver sheet as the 2026-10-15 screen read it (`screen.py`'s `load_problems` and `sample`),
 * reproduced exactly so the held-out draw (DESIGN §6) can exclude every problem the screen touched:
 * the 24 solvable unconventional problems it ran (now the tuning set), the 8 unsolvable ones, and both
 * referee-calibration sets drawn from the solvable remainder.
 */
export interface MacGyverProblem {
  id: string;
  problem: string;
  solvable: boolean;
  unconventional: boolean;
  gpt4Solution: string;
  label: string | null;
}

export const SCREEN_SEED = 20261015;
const N_SOLVABLE = 24;
const N_UNSOLVABLE = 8;
const N_CAL_FEASIBLE = 20;
const N_CAL_INFEASIBLE = 20;

type Row = Record<string, unknown>;

function cell(row: Row, column: string): string | undefined {
  const value = row[column];
  return typeof value === "string" ? value : undefined;
}

/** `rows = sheet1[1:]`; one problem per row with non-empty column B. */
export function loadProblems(sheetJson: unknown): MacGyverProblem[] {
  const rows = (sheetJson as Record<string, unknown>)["xl/worksheets/sheet1.xml"];
  if (!Array.isArray(rows)) throw new Error("loadProblems: expected the sheet's 'xl/worksheets/sheet1.xml' row list");
  return (rows.slice(1) as Row[])
    .filter((r) => Boolean(cell(r, "B")))
    .map((r) => ({
      id: String(r.A),
      problem: cell(r, "B") as string,
      solvable: cell(r, "C") === "Yes",
      unconventional: cell(r, "D") === "unconventional",
      gpt4Solution: cell(r, "E") || "",
      label: cell(r, "F") ?? null,
    }));
}

export interface ScreenSample {
  /** `chosen`: 24 solvable unconventional, then 8 unsolvable -- the screen's run list. */
  chosen: MacGyverProblem[];
  /** The first 24 of `chosen`: DESIGN §6's tuning set. */
  tuning: MacGyverProblem[];
  unsolvable: MacGyverProblem[];
  calibrationA: MacGyverProblem[];
  calibrationB: MacGyverProblem[];
}

/** `screen.py`'s `sample()`, line for line, on one generator seeded with `SCREEN_SEED`. */
export function screenSample(problems: readonly MacGyverProblem[]): ScreenSample {
  const rng = new PyRandom(SCREEN_SEED);
  const solv = problems.filter((p) => p.solvable && p.unconventional);
  const uns = problems.filter((p) => !p.solvable);
  const tuning = rng.sample(solv, N_SOLVABLE);
  const unsolvable = rng.sample(uns, N_UNSOLVABLE);
  const chosen = [...tuning, ...unsolvable];
  const used = new Set(chosen.map((p) => p.id));
  const rest = solv.filter((p) => !used.has(p.id));
  const feas = rest.filter((p) => p.label === "efficient" || p.label === "inefficient");
  const infeas = rest.filter((p) => p.label === "infeasible");
  const calibrationA = [...rng.sample(feas, N_CAL_FEASIBLE), ...rng.sample(infeas, N_CAL_INFEASIBLE)];
  for (const p of calibrationA) used.add(p.id);
  const feas2 = feas.filter((p) => !used.has(p.id));
  const infeas2 = infeas.filter((p) => !used.has(p.id));
  const calibrationB = [...rng.sample(feas2, N_CAL_FEASIBLE), ...rng.sample(infeas2, N_CAL_INFEASIBLE)];
  return { chosen, tuning, unsolvable, calibrationA, calibrationB };
}

/** Every id the screen ran or calibrated on. */
export function usedIds(sample: ScreenSample): Set<string> {
  return new Set([...sample.chosen, ...sample.calibrationA, ...sample.calibrationB].map((p) => p.id));
}

/** A fresh draw of `count` solvable unconventional problems from those not in `used`, in sheet order,
 *  on its own generator so it depends on nothing but the sheet, `used` and `seed`. */
export function drawHeldOut(problems: readonly MacGyverProblem[], used: ReadonlySet<string>, seed: number, count: number): MacGyverProblem[] {
  const remainder = problems.filter((p) => p.solvable && p.unconventional && !used.has(p.id));
  return new PyRandom(seed).sample(remainder, count);
}
