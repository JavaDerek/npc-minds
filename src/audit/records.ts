import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { World } from "../world/schema.js";
import { PASTE_BATCH_SIZE } from "../author/paste.js";
import { AUDITOR_VERSION, worldHash, type AuditCall, type AuditResult, type AuditVote } from "./chair.js";

/**
 * Audit records: `data/audits/<set>/<world id>.json`, one per world, each tied to the exact world
 * (`worldHash`) and ledger (`ledgerHash`) it judged. A re-authored world, or any change to the ledger,
 * makes the record stale, and a stale record keeps the world out of play until it is audited again.
 * Status, reports and refusals carry ids and lesson ids only, never a quote, so held-out content is not
 * printed while building.
 */
export interface AuditRecord {
  worldId: string;
  set: string;
  worldHash: string;
  ledgerHash: string;
  /** AUDITOR_VERSION when the audit was made: the auditor's instructions it was judged under. */
  auditorVersion: string;
  auditor: string;
  at: string;
  verdict: "pass" | "fail" | "error";
  results: AuditResult[];
  calls: AuditCall[];
  /** Each independent audit, in turn (AUDIT_VOTES of them). */
  votes: AuditVote[];
}
export type AuditStatus = "pass" | "ruled" | "fail" | "error" | "missing" | "stale";

/**
 * The owner's ruling on a world the chair fails (Derek, 2026-10-18): he read the quotes and passed it
 * anyway, for a stated reason. Tied to the exact world (a re-authored world loses it) and to the lessons
 * ruled on; it covers a fail only when every failed lesson is among them. Stored in
 * data/audits/<set>/rulings.json, written by hand from the owner's instruction, never by a tool.
 */
export interface OwnerRuling {
  worldId: string;
  worldHash: string;
  lessons: string[];
  by: string;
  date: string;
  reason: string;
}

const rulingsPath = (root: string, set: string) => join(root, "data", "audits", set, "rulings.json");

export function readOwnerRulings(root: string, set: string): OwnerRuling[] {
  const p = rulingsPath(root, set);
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as OwnerRuling[]) : [];
}

export function writeOwnerRulings(root: string, set: string, rulings: OwnerRuling[]): void {
  mkdirSync(join(root, "data", "audits", set), { recursive: true });
  writeFileSync(rulingsPath(root, set), JSON.stringify(rulings, null, 1) + "\n");
}
export interface AuditRow {
  set: string;
  world: World;
  record: AuditRecord | undefined;
  status: AuditStatus;
}

export const WORLD_AUDITS_REPORT = "docs/world-audits.md";
const recordPath = (root: string, set: string, worldId: string) => join(root, "data", "audits", set, `${worldId}.json`);

export function writeAuditRecord(root: string, record: AuditRecord): void {
  mkdirSync(join(root, "data", "audits", record.set), { recursive: true });
  writeFileSync(recordPath(root, record.set, record.worldId), JSON.stringify(record, null, 1) + "\n");
}

export function readAuditRecord(root: string, set: string, worldId: string): AuditRecord | undefined {
  const p = recordPath(root, set, worldId);
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as AuditRecord) : undefined;
}

export function auditStatus(record: AuditRecord | undefined, world: World, ledgerHash: string, rulings: readonly OwnerRuling[] = []): AuditStatus {
  if (!record) return "missing";
  if (record.worldHash !== worldHash(world) || record.ledgerHash !== ledgerHash || record.auditorVersion !== AUDITOR_VERSION) return "stale";
  if (record.verdict === "fail") {
    const failed = record.results.filter((r) => r.verdict === "fail").map((r) => r.lesson);
    const covered = rulings.some((r) => r.worldId === world.id && r.worldHash === worldHash(world) && failed.every((l) => r.lessons.includes(l)));
    if (covered) return "ruled";
  }
  return record.verdict;
}

export function auditRows(root: string, set: string, worlds: readonly World[], ledgerHash: string): AuditRow[] {
  const rulings = readOwnerRulings(root, set);
  return worlds.map((world) => {
    const record = readAuditRecord(root, set, world.id);
    return { set, world, record, status: auditStatus(record, world, ledgerHash, rulings) };
  });
}

const failedLessons = (r: AuditRow) => (r.status === "fail" || r.status === "ruled" ? (r.record?.results ?? []).filter((x) => x.verdict === "fail").map((x) => x.lesson) : []);
const describe = (r: AuditRow) => (r.status === "fail" || r.status === "ruled" ? `${r.status}: ${failedLessons(r).join(", ")}` : r.status);

/** Play is refused unless every world has a current passing audit, or a fail the owner ruled on. */
export function assertAudited(root: string, set: string, worlds: readonly World[], ledgerHash: string): void {
  const bad = auditRows(root, set, worlds, ledgerHash).filter((r) => r.status !== "pass" && r.status !== "ruled");
  if (bad.length)
    throw new Error(`${set} play refused: ${bad.length} world(s) without a current passing audit (npm run audit-worlds -- ${set}): ${bad.map((r) => `${r.world.id} (${describe(r)})`).join("; ")}`);
}

/**
 * The re-author requests an audit implies: the failing problems in batches of PASTE_BATCH_SIZE (a reply
 * the paste route has handled whole), each batch citing every lesson any of its problems failed.
 */
export function failedForReauthor(rows: readonly AuditRow[]): { problemIds: string[]; lessons: string[] }[] {
  const failing: { id: string; lessons: string[] }[] = [];
  for (const r of rows.filter((x) => x.status === "fail")) {
    const id = r.world.source.problemId ?? r.world.id;
    const known = failing.find((f) => f.id === id);
    if (known) for (const l of failedLessons(r)) { if (!known.lessons.includes(l)) known.lessons.push(l); }
    else failing.push({ id, lessons: [...failedLessons(r)] });
  }
  const batches: { problemIds: string[]; lessons: string[] }[] = [];
  for (let i = 0; i < failing.length; i += PASTE_BATCH_SIZE) {
    const chunk = failing.slice(i, i + PASTE_BATCH_SIZE);
    const lessons: string[] = [];
    for (const f of chunk) for (const l of f.lessons) if (!lessons.includes(l)) lessons.push(l);
    batches.push({ problemIds: chunk.map((f) => f.id), lessons });
  }
  return batches;
}

export function renderAuditReport(sets: { set: string; rows: AuditRow[] }[]): string {
  const n = (rows: AuditRow[], ...s: AuditStatus[]) => rows.filter((r) => s.includes(r.status)).length;
  const bad = sets.flatMap(({ rows }) => rows.filter((r) => r.status !== "pass"));
  return [
    "# World audits",
    "",
    "Generated by `npm run audit-worlds` (`src/audit/chair.ts`, `src/audit/records.ts`). Every world is judged by the audit chair against every audit line in `data/authoring-lessons.json`; play is refused unless the world on disk has a current passing audit (same world, same ledger, same auditor instructions) or a fail the owner ruled on (`data/audits/<set>/rulings.json`). Lesson ids only -- the quotes are in `data/audits/`.",
    "",
    "| set | worlds | pass | ruled by the owner | fail | error | missing or stale |",
    "|---|---|---|---|---|---|---|",
    ...sets.map(({ set, rows }) => `| ${set} | ${rows.length} | ${n(rows, "pass")} | ${n(rows, "ruled")} | ${n(rows, "fail")} | ${n(rows, "error")} | ${n(rows, "missing", "stale")} |`),
    "",
    "## Worlds not passing",
    "",
    ...(bad.length ? bad.map((r) => `- **${r.set}/${r.world.id}** ${describe(r)}`) : ["Every world passes."]),
    "",
  ].join("\n");
}
