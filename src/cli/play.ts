import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runProblem, type DecideStep, type RunResult } from "../loop/run.js";
import { jsonlFileLog, type LogRecord, type RunLog } from "../loop/runLog.js";
import type { NpcModel } from "../npc/model.js";
import { createReferee, type Referee } from "../referee/referee.js";
import { runTogether, type HumanSeat, type TogetherResult } from "../loop/together.js";
import { modelTransport, type RefereeExchange, type RefereeModel } from "../referee/transport.js";
import { WHOLE_ATTEMPT_SYSTEM } from "../referee/prompt.js";
import type { World } from "../world/schema.js";
import { isHeldOutSet, isProblemSet, SET_USAGE, type ProblemSet } from "../sets.js";
import { NPC_TIMEOUT_MS, REFEREE_TIMEOUT_MS, retrying, type RetryOptions } from "../infra/retry.js";

/**
 * Live play, wired but injectable: `playSet` runs each world in turn -- serially, never two at once,
 * since a shared server makes a referee non-deterministic (the-prisoner OPEN-VARIANT §75) -- with one
 * NPC model and one referee model, writing `<runDir>/<world id>.jsonl` per problem (every record
 * `runProblem` writes, plus every referee exchange: system prompt, prompt, raw reply, the CLI's
 * reported model) and `<runDir>/results.json`. `playCli.ts` supplies the real models.
 */
export interface PlayArgs {
  set: ProblemSet;
  ids: string[];
  runDir: string;
}

export function parsePlayArgs(argv: readonly string[], stamp: () => string = () => new Date().toISOString().replace(/[:.]/g, "-")): PlayArgs {
  const [set, ...rest] = argv;
  if (!isProblemSet(set)) throw new Error(`usage: npm run play -- <${SET_USAGE}> [problemId ...] [--run-dir <dir>]`);
  const i = rest.indexOf("--run-dir");
  const runDir = i >= 0 ? rest[i + 1] : join("runs", `${stamp()}-${set}`);
  const ids = rest.filter((_, j) => i < 0 || (j !== i && j !== i + 1));
  return { set, ids, runDir };
}

/**
 * DESIGN follow-ups: Derek audits held-out worlds before any play; his sign-off is a committed file,
 * docs/audit/SIGNOFF.md. Held-out 1 needs the file. Every later held-out set needs its own section in
 * it, headed `## <set> sign-off`, so an older set's sign-off never authorises a newer draw. Tuning sets
 * (any set not in HELD_OUT_SETS) need none.
 */
export function assertSignedOff(root: string, set: ProblemSet): void {
  if (!isHeldOutSet(set)) return;
  const file = join(root, "docs", "audit", "SIGNOFF.md");
  if (!existsSync(file)) throw new Error(`${set} play refused: docs/audit/SIGNOFF.md (the owner's audit sign-off) does not exist`);
  if (set === "heldout") return;
  const heading = `## ${set} sign-off`;
  if (!readFileSync(file, "utf8").split("\n").some((l) => l.trimEnd() === heading))
    throw new Error(`${set} play refused: docs/audit/SIGNOFF.md has no '${heading}' section (the owner's audit of this set)`);
}

export interface PlaySetOptions {
  worlds: readonly World[];
  runDir: string;
  npc: NpcModel;
  refereeModel: RefereeModel;
  chairs: Record<string, string>;
  onProblem?: (worldId: string) => void;
  /** Injected in tests so the backoff takes no time. */
  sleep?: RetryOptions["sleep"];
  /** H: per-chair hard timeouts; default NPC_TIMEOUT_MS / REFEREE_TIMEOUT_MS. */
  timeouts?: { npc: number; referee: number };
}

/** Three problems in a row that hit infra-error stop the run: the outage is not over, and playing on
 *  would burn the set. */
export const MAX_CONSECUTIVE_INFRA_ERRORS = 3;

export interface PlaySetOutcome {
  results: RunResult[];
  /** Why the run stopped early, or null. */
  stopped: string | null;
}

export interface PlayWorldOptions {
  npc: NpcModel;
  refereeModel: RefereeModel;
  chairs: Record<string, string>;
  /** Every record of the run, with the referee's exchanges, in order. */
  log: RunLog;
  sleep?: RetryOptions["sleep"];
  timeouts?: { npc: number; referee: number };
  /** The referee as a procedure; off unless a caller asks. */
  decideStep?: DecideStep;
  keepBlindReview?: boolean;
  beforeNpcTurn?: () => Promise<"go" | "stop">;
}

/**
 * One world, played the way `playSet` plays each: every chair's call retried with backoff, each retry logged
 * with its time and error; the referee judging steps under the step prompt and whole attempts under the
 * whole-attempt prompt. The lab page plays through this too, so it measures the same loop.
 */
export async function playWorld(world: World, options: PlayWorldOptions): Promise<RunResult> {
  const { npc, referee, log } = wireChairs(options);
  return runProblem({ world, npc, referee, log, ...(options.decideStep ? { decideStep: options.decideStep, keepBlindReview: options.keepBlindReview } : {}), ...(options.beforeNpcTurn ? { beforeNpcTurn: options.beforeNpcTurn } : {}), chairs: { ...options.chairs, author: world.author.kind === "model" ? world.author.model : "hand" } });
}

/**
 * The chairs as playWorld and playTogether both wire them: every call retried with backoff, each retry logged; every
 * referee exchange logged against the turn it belongs to: the NPC turn's attempt and step, or in together mode the
 * step a human-wait names (the number the human's act takes), so every exchange joins its step or human-turn record.
 */
function wireChairs(options: PlayWorldOptions): { npc: NpcModel; referee: Referee; log: RunLog } {
  let attempt = 0;
  let step = 0;
  const log: RunLog = {
    write(record: LogRecord) {
      if (record.type === "npc-turn") ({ attempt, step } = record);
      if (record.type === "human-wait") ({ attempt, step } = { attempt: 1, step: record.step ?? record.round });
      options.log.write(record);
    },
  };
  const retry: RetryOptions = { sleep: options.sleep, onRetry: (e) => log.write({ type: "transport-retry", chair: e.chair, attempt: e.attempt, error: e.error, waitMs: e.waitMs, at: e.at }) };
  const npc = retrying("npc", options.npc, { ...retry, timeoutMs: options.timeouts?.npc ?? NPC_TIMEOUT_MS });
  const referee = wireReferee({ refereeModel: options.refereeModel, retry, timeoutMs: options.timeouts?.referee, onExchange: (exchange) => log.write({ type: "referee-exchange", attempt, step, exchange }) });
  return { npc, referee, log };
}

/**
 * The referee chair exactly as the loop wires it: every call retried with backoff, steps and their confirmations under
 * the step referee's system prompt, whole-attempt judgements (closing review, its confirmations, the whole-attempt
 * check) under the screen's whole-attempt prompt (run 17d). playWorld, playTogether and the referee set's scorer
 * (src/refereeSet) all use this one function, so the scorer measures the referee the loop runs, not a copy.
 */
export function wireReferee(options: { refereeModel: RefereeModel; retry?: RetryOptions; timeoutMs?: number; onExchange?: (exchange: RefereeExchange) => void }): Referee {
  const retry = { ...options.retry, timeoutMs: options.timeoutMs ?? REFEREE_TIMEOUT_MS };
  const transport = modelTransport(retrying("referee", options.refereeModel, retry), options.onExchange);
  const whole = modelTransport(retrying("referee", options.refereeModel, retry), options.onExchange, WHOLE_ATTEMPT_SYSTEM);
  return createReferee({ transports: [transport], confirmTransports: [transport], reviewTransports: [whole], reviewConfirmTransports: [whole], attemptCheckTransports: [whole] });
}

export interface PlayTogetherOptions extends PlayWorldOptions {
  /** The human companion's seat (the lab page's, in practice). */
  human: HumanSeat;
  maxRounds?: number;
}

/**
 * Together mode (src/loop/together.ts): the owner and the NPC in one shared world, with the chairs wired exactly as
 * playWorld wires them. A look, never a measurement.
 */
export async function playTogether(world: World, options: PlayTogetherOptions): Promise<TogetherResult> {
  const { npc, referee, log } = wireChairs(options);
  return runTogether({ world, npc, referee, log, human: options.human, maxRounds: options.maxRounds, chairs: { ...options.chairs, author: world.author.kind === "model" ? world.author.model : "hand" } });
}

export async function playSet(options: PlaySetOptions): Promise<PlaySetOutcome> {
  mkdirSync(options.runDir, { recursive: true });
  const results: RunResult[] = [];
  let stopped: string | null = null;
  let inARow = 0;
  for (const world of options.worlds) {
    options.onProblem?.(world.id);
    const result = await playWorld(world, { npc: options.npc, refereeModel: options.refereeModel, chairs: options.chairs, log: jsonlFileLog(join(options.runDir, `${world.id}.jsonl`)), sleep: options.sleep, timeouts: options.timeouts });
    results.push(result);
    inARow = result.outcome === "infra-error" ? inARow + 1 : 0;
    if (inARow >= MAX_CONSECUTIVE_INFRA_ERRORS) {
      stopped = `stopped: ${MAX_CONSECUTIVE_INFRA_ERRORS} problems in a row hit infra-error (last: ${world.id}); the outage is not over. Nothing after it was played.`;
      break;
    }
  }
  writeFileSync(join(options.runDir, "results.json"), JSON.stringify({ chairs: options.chairs, results, stopped }, null, 1) + "\n");
  return { results, stopped };
}
