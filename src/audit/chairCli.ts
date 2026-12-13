/**
 * `npm run audit-worlds -- <set> [problemId ...] [--all]`: the audit chair (src/audit/chair.ts) on the
 * set's stored worlds. By default it audits every world without a current pass that is not a plain fail
 * (missing, stale or error); `--all` re-audits every world named. Each audit is AUDIT_VOTES independent
 * calls, a line failing only on a majority (auditByMajority). Four worlds at a time through the keyless
 * claude CLI, from an empty temp directory. Writes data/audits/<set>/<world id>.json and regenerates
 * docs/world-audits.md. Prints ids and lesson ids only -- never a quote or any of a world's content.
 */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadStoredWorlds } from "../author/store.js";
import { AUTHORING_LESSONS, ledgerHash } from "../author/lessons.js";
import { claudeCliModel } from "../referee/claudeCli.js";
import { isProblemSet, PROBLEM_SETS, SET_USAGE } from "../sets.js";
import { AUDIT_CHECKLIST } from "./audit.js";
import { AUDIT_VOTES, AUDITOR_MODEL_ID, AUDITOR_VERSION, auditByMajority, worldHash } from "./chair.js";
import { auditRows, renderAuditReport, WORLD_AUDITS_REPORT, writeAuditRecord } from "./records.js";

const [set, ...rest] = process.argv.slice(2);
if (!isProblemSet(set)) {
  process.stderr.write(`usage: npm run audit-worlds -- <${SET_USAGE}> [problemId ...] [--all]\n`);
  process.exit(2);
}
const all = rest.includes("--all");
const ids = rest.filter((a) => a !== "--all");
const root = process.cwd();
const ledger = ledgerHash(AUTHORING_LESSONS);
const worldsOf = (s: string) => loadStoredWorlds(join(root, "data", "worlds", s));
const rows = auditRows(root, set, worldsOf(set), ledger).filter((r) => !ids.length || ids.includes(r.world.source.problemId ?? ""));
const todo = rows.filter((r) => all || ["missing", "stale", "error"].includes(r.status));
process.stdout.write(`${set}: auditing ${todo.length} of ${rows.length} (${AUDIT_CHECKLIST.length} checklist lines, auditor ${AUDITOR_MODEL_ID}, majority of ${AUDIT_VOTES})\n`);
const model = claudeCliModel({ cwd: mkdtempSync(join(tmpdir(), "own-auditor-cwd-")), timeoutMs: 300_000 });
let next = 0;
const worker = async () => {
  while (next < todo.length) {
    const { world } = todo[next++];
    const r = await auditByMajority({ model, world, checklist: AUDIT_CHECKLIST });
    writeAuditRecord(root, { worldId: world.id, set, worldHash: worldHash(world), ledgerHash: ledger, auditorVersion: AUDITOR_VERSION, auditor: AUDITOR_MODEL_ID, at: new Date().toISOString(), ...r });
    const failed = r.results.filter((x) => x.verdict === "fail").map((x) => x.lesson);
    const err = r.verdict === "error" ? ` -- ${r.calls[r.calls.length - 1]?.error ?? ""}` : "";
    process.stdout.write(`${set} ${world.id}: ${r.verdict}${failed.length ? ` ${failed.join(",")}` : ""}${err}\n`);
  }
};
await Promise.all([worker(), worker(), worker(), worker()]);
writeFileSync(join(root, WORLD_AUDITS_REPORT), renderAuditReport(PROBLEM_SETS.map((s) => ({ set: s, rows: auditRows(root, s, worldsOf(s), ledger) }))));
const now = auditRows(root, set, worldsOf(set), ledger);
process.stdout.write(`${set}: ${now.filter((r) => r.status === "pass").length} pass, ${now.filter((r) => r.status === "fail").length} fail, ${now.filter((r) => !["pass", "fail"].includes(r.status)).length} other\n${WORLD_AUDITS_REPORT} regenerated\n`);
