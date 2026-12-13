/**
 * `npm run score-referee [-- --dry] [--out <dir>] [--exchanges <dir>]`: scores the referee set (data/referee/) on the
 * referee chair of record -- claude-sonnet-5-5 through the keyless claude CLI, wired by play.ts's wireReferee exactly
 * as the loop wires it (one CLI attempt per call; the loop's retry policy around it). Serial, one driver. The first
 * infra failure (a usage limit, a CLI that keeps failing) stops the run; nothing is retried around it.
 *
 * Writes <out>/results.json after every case and <out>/REPORT.md at the end (default
 * docs/reports/2026-10-31-referee-b0/), and every exchange to <exchanges>/exchanges.jsonl (default
 * runs/2026-10-31-referee-b0/, not committed). The pre-committed ranges are read from <out>/prediction.json; a range
 * that becomes unreachable mid-run is announced at that case and recorded in the report.
 *
 * --dry: a scripted referee that answers nothing (every question takes its safe default) -- no model call; it checks
 * that every case restores and is asked, and counts the calls a live run would start with.
 */
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
if (!process.env.DMCP_DB_PATH) process.env.DMCP_DB_PATH = ":memory:";
const { initializeSchema } = await import("run-dmcp");
const { assertScratchDatabase } = await import("../world/scratchDb.js");
const { REFEREE_VERSION } = await import("../referee/prompt.js");
const { REFEREE_MODEL_ID, claudeCliModel } = await import("../referee/claudeCli.js");
const { wireReferee } = await import("../cli/play.js");
const { loadSet } = await import("./cases.js");
const { runSet } = await import("./score.js");
const { summarise, progressOf, predictionStatus } = await import("./summary.js");
const { renderReport } = await import("./report.js");
type Prediction = import("./summary.js").Prediction;
type RefereeCase = import("./cases.js").RefereeCase;
type CaseResult = import("./score.js").CaseResult;

const argv = process.argv.slice(2);
const opt = (name: string, dflt: string) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : dflt;
};
const dry = argv.includes("--dry");
const root = process.cwd();
const outDir = opt("--out", join(root, "docs", "reports", "2026-10-31-referee-b0"));
const exDir = opt("--exchanges", join(root, "runs", dry ? "2026-10-31-referee-b0-dry" : "2026-10-31-referee-b0"));
mkdirSync(outDir, { recursive: true });
mkdirSync(exDir, { recursive: true });
assertScratchDatabase();
initializeSchema();

const predictionFile = opt("--prediction", join(root, "docs", "reports", "2026-10-31-referee-b0", "prediction.json"));
if (!existsSync(predictionFile)) throw new Error(`no ${predictionFile}: commit the prediction before scoring`);
const prediction = JSON.parse(readFileSync(predictionFile, "utf8")) as Prediction;

const { set, worldOf } = loadSet(join(root, "data", "referee"));
const repeats = (c: RefereeCase) => (c.kind === "rule" ? 5 : c.kind === "review" ? 3 : 1);
const model = dry ? async () => ({ text: "[]", meta: { dry: true } }) : claudeCliModel({ cwd: mkdtempSync(join(tmpdir(), "own-referee-cwd-")), attempts: 1 });

let calls = 0;
let current = "";
const exFile = join(exDir, "exchanges.jsonl");
writeFileSync(exFile, "");
const referee = wireReferee({
  refereeModel: model,
  retry: { onRetry: (e) => (appendFileSync(exFile, JSON.stringify({ type: "transport-retry", case: current, ...e }) + "\n"), process.stdout.write(`  retry ${e.attempt}: ${e.error}\n`)) },
  onExchange: (exchange) => {
    calls++;
    appendFileSync(exFile, JSON.stringify({ type: "referee-exchange", case: current, at: new Date().toISOString(), exchange }) + "\n");
  },
});

const done: CaseResult[] = [];
const deaths: { metric: keyof Prediction; afterCase: string; casesDone: number }[] = [];
const write = (stopped: string | null) =>
  writeFileSync(join(outDir, dry ? "results.dry.json" : "results.json"), JSON.stringify({ model: dry ? "dry (no model)" : REFEREE_MODEL_ID, refereeVersion: REFEREE_VERSION, calls, stopped, deaths, results: done }, null, 1) + "\n");
const pct = (x: number) => `${Math.round(x * 100)}%`;

const cases = set.cases;
let i0 = 0;
const t0 = Date.now();
const { stopped } = await runSet(cases, {
  referee,
  worldOf,
  repeats,
  onCase: (r, i) => {
    done.push(r);
    write(null);
    const s = summarise(cases, done);
    const st = predictionStatus(prediction, progressOf(cases, done, repeats));
    for (const [metric, v] of Object.entries(st) as [keyof Prediction, string][])
      if (v === "dead" && !deaths.some((d) => d.metric === metric)) {
        deaths.push({ metric, afterCase: r.id, casesDone: done.length });
        process.stdout.write(`  PREDICTION DEAD: ${metric} can no longer land in its range (after ${r.id}).\n`);
      }
    const projected = done.length ? Math.round((calls / done.length) * cases.length) : 0;
    process.stdout.write(
      `[${i + 1}/${cases.length}] ${r.id}: calls ${calls} (projected ${projected}), ${Math.round((Date.now() - t0) / 1000)} s | consistency ${pct(s.consistency.rulingShare)} (${s.consistency.trials}) | flip ${pct(s.nearRepeat.flipRate)} (${s.nearRepeat.pairs.length} pairs) | generous ${pct(s.generous.agreement)} (${s.generous.trials}) | status ${JSON.stringify(st)}\n`
    );
    i0 = i + 1;
  },
  beforeCase: (c) => {
    current = c.id;
  },
});
write(stopped);
if (stopped) process.stderr.write(`${stopped}\n`);
const md = renderReport({ cases, results: done, summary: summarise(cases, done), prediction, calls, stopped, deaths, refereeVersion: REFEREE_VERSION, model: dry ? "dry (no model)" : REFEREE_MODEL_ID });
writeFileSync(join(outDir, dry ? "REPORT.dry.md" : "REPORT.md"), md);
process.stdout.write(`done: ${i0} of ${cases.length} cases, ${calls} calls${stopped ? " (stopped)" : ""}\n`);
if (stopped) process.exit(1);
