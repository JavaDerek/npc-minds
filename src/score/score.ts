import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { LogRecord } from "../loop/runLog.js";
import type { RefusalCode } from "../effects/mechanics.js";

/**
 * The scoreboard DESIGN §6 pre-registered, read from run logs and nothing else:
 *   - solved by attempt 1 / 2 / 4, and IMPOSSIBLE declarations;
 *   - steps the engine refused (an effect's own refusal, or the engine's), each with a SUGGESTED layer;
 *   - for an unsolved problem, the LAST BLOCKER: the last step of its last attempt that took a step,
 *     when that step was refused;
 *   - on the tuning set, the comparison with the 2026-10-15 prose screen, problem by problem, counting
 *     D4's "refused by the engine that the prose referee accepted" (prose solved it; the engine path
 *     did not, and an engine refusal was the last blocker). D4 allows at most 2.
 *
 * The layer is a rule from the refusal code, a starting label for a person to confirm -- never a verdict
 * read from prose. A refusal from the world's own numbers or flags points at world authoring; a ruling
 * that named too little to act on points at the referee; a step that repeats or contradicts state points
 * at the NPC; running out of room for derived items points at the effect vocabulary.
 */
export type Layer = "world-authoring" | "effect-vocabulary" | "referee" | "npc";
export type BlockCode = RefusalCode | "engine-refused";

const LAYERS: Record<BlockCode, Layer> = {
  "out-of-reach": "world-authoring",
  "not-bendable": "world-authoring",
  "no-cutting-edge": "world-authoring",
  "no-length": "world-authoring",
  "at-full-length": "world-authoring",
  "not-hollow": "world-authoring",
  "engine-refused": "world-authoring",
  "missing-slot": "referee",
  "unknown-entity": "referee",
  "not-an-item": "referee",
  "would-loop": "npc",
  "already-joined": "npc",
  "not-joined": "npc",
  "already-shaped": "npc",
  "already-there": "npc",
  "too-many-pieces": "effect-vocabulary",
};

export function layerOf(code: BlockCode): Layer {
  return LAYERS[code];
}

export interface Refusal {
  attempt: number;
  step: number;
  code: BlockCode;
  layer: Layer;
}

export interface ProblemScore {
  worldId: string;
  problemId: string;
  outcome: "solved" | "gave_up" | "exhausted" | "infra-error";
  solvedAtAttempt: number | null;
  attemptsUsed: number;
  steps: number;
  impossibleDeclared: boolean;
  /** G1: solved by the closing review at DONE, not by a step. */
  solvedAtReview: boolean;
  refusedSteps: number;
  refusals: Refusal[];
  lastBlocker: Refusal | null;
}

type Step = Extract<LogRecord, { type: "step" }>;

function refusalOf(s: Step): Refusal | null {
  const o = s.outcome;
  if (o.kind === "refused") return { attempt: s.attempt, step: s.step, code: o.code, layer: layerOf(o.code) };
  if (o.kind === "engine-refused") return { attempt: s.attempt, step: s.step, code: "engine-refused", layer: layerOf("engine-refused") };
  return null;
}

export function scoreProblem(records: readonly LogRecord[]): ProblemScore {
  const start = records.find((r) => r.type === "run-start");
  const end = records.find((r) => r.type === "run-end");
  if (!start || start.type !== "run-start" || !end || end.type !== "run-end") throw new Error("score: a run log needs its run-start and run-end records");
  const steps = records.filter((r): r is Step => r.type === "step");
  const refusals = steps.map(refusalOf).filter((r): r is Refusal => r !== null);
  const last = steps.at(-1);
  const lastRefusal = last ? refusalOf(last) : null;
  return {
    worldId: start.worldId,
    problemId: start.world.source.problemId ?? start.worldId,
    outcome: end.outcome,
    solvedAtAttempt: end.solvedAtAttempt,
    attemptsUsed: end.attemptsUsed,
    steps: end.steps,
    impossibleDeclared: records.some((r) => r.type === "attempt-end" && r.reason === "impossible"),
    solvedAtReview: records.some((r) => r.type === "attempt-end" && r.reason === "solved-at-review"),
    refusedSteps: refusals.length,
    refusals,
    lastBlocker: end.outcome === "solved" ? null : lastRefusal,
  };
}

export interface SetScore {
  n: number;
  solvedBy: { 1: number; 2: number; 4: number };
  impossible: number;
  /** G1: how many of the solves came at the closing review. */
  solvedAtReview: number;
  refusedSteps: number;
  problemsWithRefusal: number;
  lastBlockerRefusals: { problemId: string; code: BlockCode; layer: Layer }[];
  /** Problems aborted by a transport failure: excluded from every rate above, reported here. */
  infraErrors: string[];
}

export function scoreSet(all: readonly ProblemScore[]): SetScore {
  const problems = all.filter((p) => p.outcome !== "infra-error");
  const by = (k: number) => problems.filter((p) => p.solvedAtAttempt !== null && p.solvedAtAttempt <= k).length;
  return {
    n: problems.length,
    solvedBy: { 1: by(1), 2: by(2), 4: by(4) },
    impossible: problems.filter((p) => p.impossibleDeclared).length,
    solvedAtReview: problems.filter((p) => p.solvedAtReview).length,
    refusedSteps: problems.reduce((s, p) => s + p.refusedSteps, 0),
    problemsWithRefusal: problems.filter((p) => p.refusedSteps > 0).length,
    infraErrors: all.filter((p) => p.outcome === "infra-error").map((p) => p.problemId),
    lastBlockerRefusals: problems.filter((p) => p.lastBlocker).map((p) => ({ problemId: p.problemId, code: (p.lastBlocker as Refusal).code, layer: (p.lastBlocker as Refusal).layer })),
  };
}

/** The prose screen's verdict for one problem, from its `runs.jsonl` (read-only). */
export interface ProseVerdict {
  outcome: string;
  attempts: number;
}

export function readProseBaseline(path: string, model: string): Map<string, ProseVerdict> {
  const out = new Map<string, ProseVerdict>();
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const r = JSON.parse(line) as { model?: string; id?: string; outcome?: string; attempts?: number };
    if (r.model === model && r.id) out.set(r.id, { outcome: String(r.outcome), attempts: Number(r.attempts) });
  }
  return out;
}

export interface ProseRow {
  problemId: string;
  prose: string;
  engine: string;
  engineRefusedProseAccepted: boolean;
  lastBlocker: Refusal | null;
}

export const D4_MAX_ENGINE_REFUSED_PROSE_ACCEPTED = 2;

export function compareWithProse(all: readonly ProblemScore[], baseline: ReadonlyMap<string, ProseVerdict>): { rows: ProseRow[]; engineRefusedProseAccepted: number; d4Max: number; infraErrors: string[] } {
  const problems = all.filter((p) => p.outcome !== "infra-error");
  const label = (outcome: string, at: number | null) => (outcome === "solved" ? `solved@${at}` : outcome);
  const rows = problems.map((p): ProseRow => {
    const prose = baseline.get(p.problemId);
    const proseSolved = prose?.outcome === "solved";
    return {
      problemId: p.problemId,
      prose: prose ? label(prose.outcome, prose.attempts) : "no prose verdict",
      engine: label(p.outcome, p.solvedAtAttempt),
      engineRefusedProseAccepted: proseSolved && p.outcome !== "solved" && p.lastBlocker !== null,
      lastBlocker: p.lastBlocker,
    };
  });
  return { rows, engineRefusedProseAccepted: rows.filter((r) => r.engineRefusedProseAccepted).length, d4Max: D4_MAX_ENGINE_REFUSED_PROSE_ACCEPTED, infraErrors: all.filter((p) => p.outcome === "infra-error").map((p) => p.problemId) };
}

/** Every `<world>.jsonl` problem log in a run directory, scored. */
export function scoreRunDir(dir: string): ProblemScore[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".jsonl"))
    .sort()
    .map((f) =>
      scoreProblem(
        readFileSync(join(dir, f), "utf8")
          .split("\n")
          .filter((l) => l.trim())
          .map((l) => JSON.parse(l) as LogRecord)
      )
    );
}
