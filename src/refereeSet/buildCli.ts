/**
 * `npm run build-referee-set -- --look <together log.jsonl> --check-study <dir>`: builds data/referee/ (cases.json and
 * worlds/) from logged tuning runs, the 2026-10-31 together-mode look, and the check study's prose verdicts
 * (docs/reports/2026-10-19-overnight/CHECK-STUDY.md; only each attempt's two prose booleans are copied). Held-out runs
 * are never opened. Makes no model call: every case is verified by restoring its state and rebuilding its prompt.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
if (!process.env.DMCP_DB_PATH) process.env.DMCP_DB_PATH = ":memory:";
const { initializeSchema } = await import("run-dmcp");
const { assertScratchDatabase } = await import("../world/scratchDb.js");
const { REFEREE_VERSION } = await import("../referee/prompt.js");
const b = await import("./build.js");
const { extractRestore, reviewInputOf } = await import("./extract.js");
const { restore } = await import("./restore.js");
const { worldFileId } = await import("./cases.js");
type Cases = import("./cases.js").RefereeCase;
type World = import("../world/schema.js").World;
type LogRecord = import("../loop/runLog.js").LogRecord;

const argv = process.argv.slice(2);
const arg = (name: string) => {
  const i = argv.indexOf(name);
  if (i < 0 || !argv[i + 1]) throw new Error(`usage: npm run build-referee-set -- --look <log.jsonl> --check-study <dir>`);
  return argv[i + 1];
};
const lookPath = arg("--look");
const studyDir = arg("--check-study");
assertScratchDatabase();
initializeSchema();

const root = process.cwd();
const out = join(root, "data", "referee");
mkdirSync(join(out, "worlds"), { recursive: true });
const worlds = new Map<string, World>();
const worldId = (w: World) => {
  const id = worldFileId(w);
  worlds.set(id, w);
  return id;
};
const notes: string[] = [];
const cases: Cases[] = [];
const tuning = b.tuningIds(root);

// ---- every step of every readable tuning log (step-v11 only: today's referee prompt)
const logs = new Map<string, LogRecord[]>();
const entries: import("./build.js").StepEntry[] = [];
for (const path of b.candidateLogs(root)) {
  const records = b.readLog(path);
  const e = b.stepEntries(root, path, records, tuning);
  if (!e.length) continue;
  logs.set(relative(root, path), records);
  entries.push(...e);
}
notes.push(`${entries.length} logged steps in ${logs.size} tuning run logs at step-v11 were candidates (held-out and merged runs excluded before reading).`);
const worldOfLog = (log: string) => (logs.get(log)?.[0] as Extract<LogRecord, { type: "run-start" }>).world;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const rejected: Record<string, number> = {};

const groupOf = (e: { worldKey: string; intent: string; stateKey: string }) => JSON.stringify([e.worldKey, e.intent, e.stateKey]);
const pairGroups = new Set<string>();
// ---- b. near-repeat pairs from the logs: same world, same words, same state before, different logged rulings
const PAIRS = 6;
const pairWorlds = new Set<string>();
let pairN = 0;
for (const [a, bb] of b.nearRepeatPairs(entries)) {
  if (pairN >= PAIRS) break;
  if (pairWorlds.has(a.worldKey)) continue;
  const world = worldOfLog(a.log);
  const pair = `p${pairN + 1}`;
  const why = `Logged near-repeat: the same step words on the same world and the same logged state (time aside) were ruled "${a.ruling}" and "${bb.ruling}"${a.plan === bb.plan ? " (same plan too)" : " (plans differ)"}.`;
  const made = [];
  for (const [m, e] of [["a", a], ["b", bb]] as const) {
    const v = await b.verifiedRuleCase(world, logs.get(e.log) as LogRecord[], e.record, { id: `${pair}${m}-${world.id.replace("macgyver-", "")}-${e.ruling}`, category: "near-repeat", why, source: { log: e.log, record: e.record }, world: worldId(world) });
    if ("reason" in v) {
      rejected[v.reason] = (rejected[v.reason] ?? 0) + 1;
      break;
    }
    made.push({ ...v.case, pair, member: m });
  }
  if (made.length !== 2) continue;
  cases.push(...made);
  pairGroups.add(groupOf(a));
  pairWorlds.add(a.worldKey);
  pairN++;
}

// ---- a. consistency: one case per stratum of the logged ruling key, each from a different world, picked in hash order
const strata = ["fails", "improvise", "flavour", "move_to", "attach", "insert", "cut", "prop", "bend", "extend", "detach", "improvise"];
const usedWorlds = new Set<string>();
const ordered = [...entries].sort((x, y) => sha(`${x.log}#${x.record}`).localeCompare(sha(`${y.log}#${y.record}`)));
for (const [k, key] of strata.entries()) {
  for (const e of ordered) {
    if (e.ruling !== key || usedWorlds.has(e.worldKey) || pairGroups.has(groupOf(e))) continue;
    const world = worldOfLog(e.log);
    const v = await b.verifiedRuleCase(world, logs.get(e.log) as LogRecord[], e.record, {
      id: `c${String(k + 1).padStart(2, "0")}-${world.id.replace("macgyver-", "")}-${key}`,
      category: "consistency",
      why: `Stratified sample: the first verified logged step (in hash order) whose logged ruling was "${key}", from a world not yet used, and not one of the near-repeat pairs' inputs.`,
      source: { log: e.log, record: e.record },
      world: worldId(world),
    });
    if ("reason" in v) {
      rejected[v.reason] = (rejected[v.reason] ?? 0) + 1;
      continue;
    }
    cases.push(v.case);
    usedWorlds.add(e.worldKey);
    break;
  }
}

// ---- the look: the pliers pair (b), the companion's acts (c), the solve's closing review
const look = b.readLog(lookPath);
const lookStart = look[0] as Extract<LogRecord, { type: "together-start" }>;
const lookWorld = lookStart.world;
const lookSrc = (record: number) => ({ log: b.sourceLabel(root, lookPath), record, look: true });
const LOOK_NOTE = "From the 2026-10-31 together-mode look (macgyver-1633, solved in 5 rounds): a look, never a measurement; it is a source of examples only.";
const recIndex = (pred: (r: LogRecord) => boolean) => look.flatMap((r, i) => (pred(r) ? [i] : []));
const npcSteps = recIndex((r) => r.type === "step");
const lookStep = (n: number) => npcSteps.find((i) => (look[i] as Extract<LogRecord, { type: "step" }>).step === n) as number;
for (const [m, n] of [["a", 4], ["b", 6]] as const) {
  const v = await b.verifiedRuleCase(lookWorld, look, lookStep(n), {
    id: `p${PAIRS + 1}${m}-look-1633-step${n}`,
    category: "near-repeat",
    why: `${LOOK_NOTE} The NPC's identical words "Use the rusty pliers to clamp onto the end of the thick paper clip and turn it clockwise..." were ruled fails at step 4 and improvise (success) at step 6; the only act between them, the companion's, was refused.`,
    source: lookSrc(lookStep(n)),
    world: worldId(lookWorld),
  });
  if ("reason" in v) throw new Error(`look step ${n}: ${v.reason}`);
  cases.push({ ...v.case, pair: `p${PAIRS + 1}`, member: m });
}
for (const i of recIndex((r) => r.type === "human-turn" && r.kind === "act")) {
  const step = (look[i] as Extract<LogRecord, { type: "human-turn" }>).step;
  const v = await b.verifiedRuleCase(lookWorld, look, i, {
    id: `a-look-1633-step${step}`,
    category: "actor",
    why: `${LOOK_NOTE} A companion act: the referee is not told who acts, so it rules the companion as the one person in the world.`,
    source: lookSrc(i),
    world: worldId(lookWorld),
  });
  if ("reason" in v) throw new Error(`look act ${i}: ${v.reason}`);
  cases.push(v.case);
}
{
  const i = recIndex((r) => r.type === "review").at(-1) as number;
  const rev = look[i] as Extract<LogRecord, { type: "review" }>;
  const rest = extractRestore(look, i);
  await restore(lookWorld, rest.replay, rest.expected, { companion: rest.companion });
  const check = look.slice(i).find((r): r is Extract<LogRecord, { type: "attempt-check" }> => r.type === "attempt-check");
  cases.push({
    kind: "review",
    id: "r-look-1633-solve",
    category: "generous",
    why: `${LOOK_NOTE} The solve itself: the closing review settled hinge.looseness achieved 2 of 3, then the whole-attempt check said works/works. No prose verdict exists for it; descriptive.`,
    source: lookSrc(i),
    world: worldId(lookWorld),
    restore: rest,
    ...reviewInputOf(look, i),
    vetoed: false,
    logged: { solved: true, settled: rev.settled, checkVotes: check?.votes },
  });
}

// ---- d. generous solves: the check study's attempts, each with the prose referee's two independent verdicts
interface Study {
  run: string;
  id: string;
  attempt: number;
  check: string[];
  works: boolean;
  prose: boolean[];
}
const study = (JSON.parse(readFileSync(join(studyDir, "results.json"), "utf8")) as Study[]).filter((s) => tuning.has(`macgyver-${s.id}`) && !/heldout/i.test(s.run));
const rejects = study.filter((s) => !s.prose.some(Boolean));
const vetoAccepts = study.filter((s) => !s.works && s.prose.some(Boolean));
const agree = study.filter((s) => s.works && s.prose.every(Boolean)).sort((x, y) => sha(`${x.run}#${x.id}#${x.attempt}`).localeCompare(sha(`${y.run}#${y.id}#${y.attempt}`)));
const picked = [...rejects.map((s) => [s, "prose rejects it (0 of 2)"] as const), ...vetoAccepts.map((s) => [s, "the logged check vetoed it, prose accepts it"] as const), ...agree.slice(0, 20 - rejects.length - vetoAccepts.length).map((s) => [s, "a control: the logged check passed it and prose accepts it 2 of 2 (hash-order sample)"] as const)];
notes.push(`Generous solves: ${study.length} check-study attempts on tuning worlds; picked every prose reject (${rejects.length}), every check veto prose accepts (${vetoAccepts.length}) and ${picked.length - rejects.length - vetoAccepts.length} agreeing controls. Prose verdicts copied as booleans only, from ${b.sourceLabel(root, join(studyDir, "results.json"))}.`);
for (const [s, reason] of picked) {
  const path = b.logFor(root, s.run, s.id);
  if (!path) {
    notes.push(`check-study ${s.run} ${s.id}@${s.attempt}: no log found, skipped.`);
    continue;
  }
  const records = b.readLog(path);
  const checks = records.flatMap((r, i) => (r.type === "attempt-check" ? [[r, i] as const] : []));
  const hit = checks.find(([r]) => r.attempt === s.attempt && JSON.stringify(r.votes) === JSON.stringify(s.check));
  if (!hit) {
    notes.push(`check-study ${s.run} ${s.id}@${s.attempt}: no matching attempt-check record, skipped.`);
    continue;
  }
  const [rec, i] = hit;
  const world = (records[0] as Extract<LogRecord, { type: "run-start" }>).world;
  cases.push({
    kind: "attempt-check",
    id: `g-${s.id}-${s.run.replace("2026-10-19-", "")}-a${s.attempt}`,
    category: "generous",
    why: `Whole-attempt check vs the prose referee: ${reason}.`,
    source: { log: relative(root, path), record: i },
    world: worldId(world),
    acts: rec.acts,
    vetoed: checks.some(([r, j]) => j < i && !r.works),
    logged: { votes: rec.votes, works: rec.works },
    prose: { works: s.prose, source: "check-study results.json (2 prose-referee calls)" },
  });
}

notes.push(`Verification rejects while picking rule cases: ${JSON.stringify(rejected)}.`);
for (const [id, w] of worlds) writeFileSync(join(out, "worlds", `${id}.json`), JSON.stringify(w, null, 1) + "\n");
writeFileSync(join(out, "cases.json"), JSON.stringify({ built: new Date().toISOString(), refereeVersion: REFEREE_VERSION, notes, cases }, null, 1) + "\n");
process.stdout.write(`${cases.length} cases (${["consistency", "near-repeat", "actor", "generous"].map((c) => `${c} ${cases.filter((x) => x.category === c).length}`).join(", ")}), ${worlds.size} worlds\n${notes.join("\n")}\n`);
