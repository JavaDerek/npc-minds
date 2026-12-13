import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Snapshot } from "../loop/runLog.js";
import type { RefereeRuling, ReviewAct } from "../referee/referee.js";
import type { World } from "../world/schema.js";

/**
 * The referee set (B0, docs/PLAN-2026-10-31-REFEREE-AND-ARCHIVE.md): every case is a frozen, replayable input to one
 * of the referee's own functions, built from a LOGGED run -- never a hand-invented state. A case carries what it
 * needs to rebuild the exact input: the world the run played (by file, under data/referee/worlds/), the logged
 * rulings and resolutions that led to the state the ruling saw (`restore`), and that state's logged snapshot, which
 * the restore must reproduce exactly or the case refuses to run.
 */
export type Category = "consistency" | "near-repeat" | "actor" | "generous";

export interface CaseSource {
  /** The run log, relative to the repository (or `outside-repo:` and its last two path parts, for a look kept outside it). */
  log: string;
  /** The record's 0-based line in that log. */
  record: number;
  /** True for a together-mode look: never a measurement, only a source of examples. */
  look?: boolean;
}

/** One logged change, replayed in order: a ruling through applyRuling (with its logged confirmations, in the order
 *  applyRuling asks them), or a raw resolution (a closing review's settle_goal). */
export type ReplayStep =
  | { kind: "ruling"; ruling: Omit<RefereeRuling, "prompt">; plan: string; step: string; confirms: boolean[]; actor?: string }
  | { kind: "resolution"; mechanic: string; parameters: Record<string, unknown> };

export interface Restore {
  replay: ReplayStep[];
  /** B1: the world was loaded with the companion's body (a together log since 2026-10-31). */
  companion?: boolean;
  /** The logged snapshot of the state the call saw; the replay must reproduce it exactly. */
  expected: Snapshot;
}

interface CaseBase {
  id: string;
  category: Category;
  /** Why this case was picked. */
  why: string;
  source: CaseSource;
  /** The world file id under data/referee/worlds/ (`<world id>-<sha8>`). */
  world: string;
}

export interface RuleCase extends CaseBase {
  kind: "rule";
  restore: Restore;
  plan: string;
  step: string;
  /** B1: the companion's world id when the companion took the step (a together log since 2026-10-31). */
  actor?: string;
  /** sha256 of the logged referee prompt; the scorer checks every trial's prompt against it. */
  promptSha256: string;
  /** What the logged ruling said, for the report (never scored as truth). */
  logged: { ruling: string; target: string; outcome: string };
  /** Near-repeat pairs: the pair id and which member. */
  pair?: string;
  member?: "a" | "b";
}

export interface AttemptCheckCase extends CaseBase {
  kind: "attempt-check";
  acts: ReviewAct[];
  /** Whether an earlier attempt of the same problem had been vetoed (the loop then needs three of three). */
  vetoed: boolean;
  logged: { votes: string[]; works: boolean };
  /** The prose referee's independent verdict (two calls), when there is one. */
  prose: { works: boolean[]; source: string } | null;
}

export interface ReviewCase extends CaseBase {
  kind: "review";
  restore: Restore;
  plan: string;
  account: string;
  trigger: "done" | "step-budget";
  acts: ReviewAct[];
  vetoed: boolean;
  logged: { solved: boolean; settled?: unknown; checkVotes?: string[] };
}

export type RefereeCase = RuleCase | AttemptCheckCase | ReviewCase;

export interface RefereeSet {
  built: string;
  /** REFEREE_VERSION when the set was built. */
  refereeVersion: string;
  notes: string[];
  cases: RefereeCase[];
}

export const promptSha256 = (text: string) => createHash("sha256").update(text).digest("hex");

export const worldFileId = (world: World) => `${world.id}-${createHash("sha256").update(JSON.stringify(world)).digest("hex").slice(0, 8)}`;

export function loadSet(dir: string): { set: RefereeSet; worldOf: (id: string) => World } {
  const set = JSON.parse(readFileSync(join(dir, "cases.json"), "utf8")) as RefereeSet;
  const cache = new Map<string, World>();
  const worldOf = (id: string) => {
    if (!cache.has(id)) cache.set(id, JSON.parse(readFileSync(join(dir, "worlds", `${id}.json`), "utf8")) as World);
    return cache.get(id) as World;
  };
  return { set, worldOf };
}
