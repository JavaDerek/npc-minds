import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import type { LogRecord } from "../loop/runLog.js";
import { createReferee, improvisableValues } from "../referee/referee.js";
import type { World } from "../world/schema.js";
import { promptSha256, type RuleCase } from "./cases.js";
import { extractRestore, ruleInputOf } from "./extract.js";
import { restore, RestoreMismatch } from "./restore.js";

/**
 * Building the referee set from logged runs (B0). Selection uses exact keys only -- ids, the logged ruling key, exact
 * step words, the logged state -- never a reading of what prose means. Held-out runs are never opened: a log is
 * read only when its path names no held-out set and its world id is in a tuning set.
 */
export interface StepEntry {
  log: string;
  record: number;
  /** The world the run played, by content hash. */
  worldKey: string;
  intent: string;
  /** The logged state before the step, without its time. */
  stateKey: string;
  plan: string;
  ruling: string;
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/** Two-member pairs from groups of logged steps with the same world, the same words and the same state before, whose
 *  logged rulings differ: per group, the first two members (in hash order) with different rulings, different plans
 *  preferred. One pair per group. */
export function nearRepeatPairs(entries: readonly StepEntry[]): [StepEntry, StepEntry][] {
  const groups = new Map<string, StepEntry[]>();
  for (const e of entries) {
    const k = JSON.stringify([e.worldKey, e.intent, e.stateKey]);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  const out: [StepEntry, StepEntry][] = [];
  for (const g of groups.values()) {
    const members = [...g].sort((x, y) => sha(`${x.log}#${x.record}`).localeCompare(sha(`${y.log}#${y.record}`)));
    let best: [StepEntry, StepEntry] | null = null;
    for (let i = 0; i < members.length && !(best && best[0].plan !== best[1].plan); i++)
      for (let j = i + 1; j < members.length; j++) {
        if (members[i].ruling === members[j].ruling) continue;
        if (!best || (best[0].plan === best[1].plan && members[i].plan !== members[j].plan)) best = [members[i], members[j]];
        if (best[0].plan !== best[1].plan) break;
      }
    if (best) out.push(best);
  }
  return out.sort((x, y) => sha(`${x[0].log}#${x[0].record}`).localeCompare(sha(`${y[0].log}#${y[0].record}`)));
}

export function tuningIds(root: string): Set<string> {
  const ids = new Set<string>();
  for (const set of ["tuning", "tuning2", "tuning3"])
    for (const f of readdirSync(join(root, "data", "worlds", set))) if (f.endsWith(".json") && !f.includes("provenance")) ids.add(f.slice(0, -5));
  return ids;
}

/** Every run log a build may read: under runs/, no held-out set in its path, not a merged copy of another run. */
export function candidateLogs(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (/heldout/i.test(p) || /-merged/.test(p)) continue;
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith(".jsonl")) out.push(p);
    }
  };
  walk(join(root, "runs"));
  return out.sort();
}

/** How a case names the file it came from: relative to the repository when the file is inside it; otherwise
 *  `outside-repo:` and the file's last two path parts. Never the absolute path, which would write a login name and a
 *  private folder into committed data (src/__tests__/privateNames.test.ts). */
export function sourceLabel(root: string, path: string): string {
  const rel = relative(resolve(root), resolve(path));
  if (!rel.startsWith("..") && !isAbsolute(rel)) return rel;
  return `outside-repo:${resolve(path).split(sep).slice(-2).join("/")}`;
}

export function readLog(path: string): LogRecord[] {
  return readFileSync(path, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as LogRecord);
}

export const stateKeyOf = (s: { t: number }) => sha(JSON.stringify({ ...s, t: undefined }));

/** The step entries of one log, when its world is a tuning world and its referee prompt is step-v11 (today's). */
export function stepEntries(root: string, path: string, records: readonly LogRecord[], tuning: Set<string>): StepEntry[] {
  const first = records[0];
  if (!first || first.type !== "run-start" || !tuning.has(first.worldId) || !first.versions.refereePrompt?.startsWith("step-v11")) return [];
  const worldKey = sha(JSON.stringify(first.world));
  const out: StepEntry[] = [];
  records.forEach((r, i) => {
    if (r.type !== "step") return;
    const { expected } = extractRestore(records, i);
    out.push({ log: relative(root, path), record: i, worldKey, intent: r.intent, stateKey: stateKeyOf(expected), plan: r.plan, ruling: r.ruling.ruling });
  });
  return out;
}

/**
 * A rule case from a logged step or companion act, verified: the restore must reproduce the logged state, and the
 * referee must be handed the logged prompt byte for byte. Null (with the reason) when either fails. The input is the
 * pre-B2 one, with no earlier rulings, because the set is built from step-v11 logs: a step-v13 log's later steps are
 * rejected here as "prompt differs", loudly, until a set is built from such logs.
 */
export async function verifiedRuleCase(world: World, records: readonly LogRecord[], index: number, base: Omit<RuleCase, "kind" | "restore" | "plan" | "step" | "actor" | "promptSha256" | "logged">): Promise<{ case: RuleCase } | { reason: string }> {
  const r = records[index];
  if (r.type !== "step" && !(r.type === "human-turn" && r.kind === "act")) return { reason: `record ${index} is not a ruled step` };
  const logged = (r as { refereePrompt?: string }).refereePrompt;
  if (!logged) return { reason: "no logged prompt" };
  const rest = extractRestore(records, index);
  let state;
  try {
    ({ state } = await restore(world, rest.replay, rest.expected, { companion: rest.companion }));
  } catch (e) {
    return { reason: e instanceof RestoreMismatch ? "restore mismatch" : `restore failed: ${e instanceof Error ? e.message : String(e)}` };
  }
  const { plan, step, actor } = ruleInputOf(records, index);
  const ruled = await createReferee({ transports: [async () => []] }).rule({ problem: world.source.problemText, plan, step, state, ...(actor ? { actor } : {}), improvisableValues: improvisableValues(world) });
  if (ruled.prompt !== logged) return { reason: "prompt differs from the logged one" };
  const rec = r as Extract<LogRecord, { type: "step" }>;
  const o = rec.outcome as { kind: string; effect?: string; code?: string; why?: string | null };
  const outcome = o.kind === "listed" ? `listed:${o.effect}` : o.kind === "refused" ? `refused:${o.code}` : o.kind === "failed" ? `failed:${o.why ?? "none"}` : o.kind;
  return { case: { kind: "rule", ...base, restore: rest, plan, step, ...(actor ? { actor } : {}), promptSha256: promptSha256(logged), logged: { ruling: rec.ruling.ruling, target: rec.ruling.target, outcome } } };
}

/** Where a run's log for a problem lives: runs/<run>/<id>/macgyver-<id>.jsonl, or runs/<run>/macgyver-<id>.jsonl. */
export function logFor(root: string, run: string, id: string): string | null {
  for (const p of [join(root, "runs", run, id, `macgyver-${id}.jsonl`), join(root, "runs", run, `macgyver-${id}.jsonl`)]) if (existsSync(p)) return p;
  return null;
}
