import { appendFileSync } from "node:fs";
import type { ChatMessage } from "../npc/model.js";
import type { NpcReply, TogetherReply } from "../npc/prompt.js";
import type { StepOutcome } from "../observe/observe.js";
import type { RefereeRuling, Confirmation } from "../referee/referee.js";
import type { RefereeExchange } from "../referee/transport.js";
import type { Opponent, Traits } from "../world/altercation.js";
import type { World } from "../world/schema.js";
import type { WorldState } from "../world/state.js";

/**
 * The run log: one JSON line per record, so every prompt, reply, ruling, resolution and state snapshot
 * of a run can be read back and audited (a citation is checked by code to be verbatim; whether it
 * justifies its key is audited by a person, from here).
 */
export interface Snapshot {
  t: number;
  entities: { id: string; props: Record<string, number> }[];
  items: { id: string; at: string; joinedTo: string | null; join: string | null; shape: string | null; spansTo: string | null; props: Record<string, number> }[];
}

export function snapshot(state: WorldState): Snapshot {
  const props = (p: Record<string, { value: number }>) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v.value]));
  return {
    t: state.t,
    entities: [state.person, ...(state.opposed && state.companion ? [state.companion] : []), state.scene, ...state.places].map((e) => ({ id: e.id, props: props(e.props) })),
    items: state.items.map((i) => ({ id: i.id, at: i.at.id, joinedTo: i.joinedTo, join: i.join, shape: i.shape, spansTo: i.spansTo, props: props(i.props) })),
  };
}

export interface Resolution {
  mechanic: string | null;
  parameters: Record<string, unknown> | null;
  eventId: string | null;
  result: Record<string, unknown> | null;
  /** Set when the effect or the engine refused; the attempt is then recorded as a failed attempt. */
  error: string | null;
  /** The failed-attempt resolution that remembers a refused act on the timeline. */
  rememberedBy: string | null;
}

/** F1: what became of a listed effect's improvised consequence. */
export type StepConsequence =
  | { resolution: Resolution; confirmation: Confirmation | null; outcome: StepOutcome }
  | { skipped: string; proposed: { entity: string; property: string; tier: string; direction: string } };

/** Every record carries `at`, the time it was written (owner, 2026-10-17: run 1's turns had none, so an
 *  outage could only be placed by problem). Stamped by the writer when the record has none. */
export type LogRecord = LogBody & { at?: string };

type LogBody =
  | { type: "run-start"; worldId: string; world: World; maxAttempts: number; maxStepsPerAttempt: number; npcSystem: string; refereeSystem: string; wholeAttemptSystem?: string; versions: Record<string, string>; chairs: Record<string, string> }
  | { type: "attempt-start"; attempt: number; gameId: string; state: Snapshot }
  /** `say` (together mode only): the line the NPC said to its companion, pulled out by its SAY: label. */
  | { type: "npc-turn"; attempt: number; step: number; messages: ChatMessage[]; reply: string; meta: Record<string, unknown>; error: string | null; parsed: NpcReply | TogetherReply; say?: string | null }
  | {
      type: "step";
      attempt: number;
      step: number;
      plan: string;
      intent: string;
      refereePrompt: string;
      ruling: Omit<RefereeRuling, "prompt">;
      confirmation: Confirmation | null;
      resolution: Resolution;
      consequence: StepConsequence | null;
      outcome: StepOutcome;
      observation: string;
      stateAfter: Snapshot;
      goal: { holds: boolean; t: number; rows: unknown };
      /** The referee procedure's whole table, or why it refused, when that option ruled this step. */
      procedure?: unknown;
    }
  | { type: "referee-exchange"; attempt: number; step: number; exchange: RefereeExchange }
  | {
      type: "review";
      attempt: number;
      /** G9: what ended the attempt -- the NPC's DONE, or the step budget. */
      trigger: "done" | "step-budget";
      account: string;
      prompt: string;
      answers: Record<string, string>;
      citations: Record<string, string>;
      offSource: string[];
      /** One entry per judged goal clause: the review's answer, every blind answer in order (the review's first; a third
       *  only when the first two disagree), whether the majority settled it met (`confirmed` and `met` agree). */
      settled: { value: string; answer: string; votes?: string[]; confirmed: boolean; met: boolean }[];
      resolutions: Resolution[];
      stateAfter: Snapshot;
      goal: { holds: boolean; t: number; rows: unknown };
    }
  /** The whole-attempt check before a solve counts: every answer in order (a third only when the first two disagree). */
  | { type: "attempt-check"; attempt: number; trigger: "step" | "review"; acts: { step: number; text: string }[]; votes: string[]; citations: (string | null)[]; works: boolean }
  | { type: "attempt-end"; attempt: number; reason: "solved" | "solved-at-review" | "declared-done" | "abandoned" | "step-budget" | "impossible"; goalHolds: boolean }
  | { type: "transport-retry"; chair: string; attempt: number; error: string; waitMs: number }
  | { type: "infra-error"; attempt: number; step: number; chair: string; tries: number; error: string }
  | { type: "run-end"; outcome: "solved" | "gave_up" | "exhausted" | "infra-error"; solvedAtAttempt: number | null; attemptsUsed: number; steps: number }
  /** Together mode (src/loop/together.ts): one shared world with a human companion. A look, never a measurement. Its
   *  NPC turns, steps, reviews and checks reuse the records above, every one with attempt 1 (there are no attempts). */
  /** `companion` (B1, since 2026-10-31): the world was loaded with the companion's body. Absent in older logs: none. */
  | { type: "together-start"; worldId: string; world: World; gameId: string; companion?: boolean; state: Snapshot; maxRounds: number; npcSystem: string; refereeSystem: string; wholeAttemptSystem: string; versions: Record<string, string>; chairs: Record<string, string> }
  /** The loop is waiting for the human: what the NPC last said to them, and the view they see. `step` is the number
   *  the human's act would take, the key its referee exchanges are logged under. */
  | { type: "human-wait"; round: number; step?: number; npcSaid: string | null; view: string }
  /** The human's turn: a say (no referee), an act (ruled and resolved like an NPC step), or the end. */
  | {
      type: "human-turn";
      round: number;
      /** An act's step number, shared with the NPC's steps (one count for both people). */
      step?: number;
      kind: "say" | "act" | "end";
      text: string;
      refereePrompt?: string;
      ruling?: Omit<RefereeRuling, "prompt">;
      confirmation?: Confirmation | null;
      resolution?: Resolution;
      consequence?: StepConsequence | null;
      outcome?: StepOutcome;
      observation?: string;
      stateAfter?: Snapshot;
      goal?: { holds: boolean; t: number; rows: unknown };
    }
  | { type: "altercation-start"; traits?: Traits; worldId: string; world: World; opponent: Opponent; endsOn: string; gameId: string; state: Snapshot; maxRounds: number; npcSystem: string; refereeSystem: string; versions: Record<string, string>; chairs: Record<string, string> }
  | { type: "altercation-turn"; round: number; actor: string; messages: ChatMessage[]; reply: string; meta: Record<string, unknown>; parsed: TogetherReply; say: string | null }
  | { type: "altercation-step"; round: number; step: number; actor: string; plan: string; intent: string; refereePrompt: string; ruling: Omit<RefereeRuling, "prompt">; contest: { value: string; chance: number; roll: number; landed: boolean } | null; harmCap: { allowed: string; instrument: string | null } | null; released: string[]; confirmation: Confirmation | null; resolution: Resolution; consequence: StepConsequence | null; outcome: StepOutcome; views: Record<string, string>; stateAfter: Snapshot }
  | { type: "altercation-end"; outcome: string; rounds: number; steps: number; fallen: string[]; stoodDown: string | null }
  | { type: "altercation-foresight"; round: number; actor: string; draft: string; forecast: string; final: string }
  | { type: "altercation-decision"; round: number; actor: string; version: string; weight: number; margin: number; touched: boolean; chosen: number; candidates: { step: string | null; ruling?: Omit<RefereeRuling, "prompt">; chance?: number; value: number; touched?: boolean }[] }
  | { type: "together-end"; outcome: "solved" | "gave_up" | "ended" | "out-of-rounds" | "infra-error"; rounds: number; steps: number };

export interface RunLog {
  write(record: LogRecord): void;
}

const stamped = (r: LogRecord, now: () => string): LogRecord => (r.at ? r : { at: now(), ...r });
const isoNow = () => new Date().toISOString();

export function memoryLog(now: () => string = isoNow): RunLog & { records: LogRecord[] } {
  const records: LogRecord[] = [];
  return { records, write: (r) => void records.push(JSON.parse(JSON.stringify(stamped(r, now))) as LogRecord) };
}

export function jsonlFileLog(path: string, now: () => string = isoNow): RunLog {
  return { write: (r) => appendFileSync(path, JSON.stringify(stamped(r, now)) + "\n") };
}
