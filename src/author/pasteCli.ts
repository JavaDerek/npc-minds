/**
 * The paste route (src/author/paste.ts), by hand through the ChatGPT app:
 *
 *   npm run paste -- packet <tuning|heldout|heldout2> <batch>
 *       writes data/paste/<set>/batch-<n>.prompt.txt: paste it into ChatGPT as one message.
 *   npm run paste -- import <tuning|heldout|heldout2> <batch> <reply file> --model "<what the app calls the model>"
 *       validates each world in the saved reply; authored worlds go to data/worlds/<set>/ beside their
 *       provenance. Anything pending gets data/paste/<set>/batch-<n>.retry-<k>.prompt.txt to paste into
 *       the SAME chat; import that reply the same way (the command knows it answers the retry).
 *   npm run paste -- reauthor <tuning|heldout|heldout2> <problemId...> --lessons L2,L5
 *       writes data/paste/<set>/reauthor-<n>.prompt.txt (the next free n) and its request record: the
 *       author prompt, the problems, and the cited lessons from data/authoring-lessons.json. It takes
 *       lesson ids ONLY -- no free text. A correction that is not yet a lesson goes into the ledger first.
 *   npm run paste -- reauthor-failed <tuning|heldout|heldout2>
 *       the same requests, written from the audit chair's records (data/audits/<set>/): every world whose
 *       current audit fails, in batches of six, each citing every lesson any of its worlds failed.
 *   npm run paste -- import-reauthor <tuning|heldout|heldout2> <n> <reply file> --model "<label>"
 *       validates each re-authored world. A valid one replaces the stored world, whose earlier version is
 *       kept under data/paste/<set>/superseded-reauthor-<n>/; an invalid one changes nothing.
 *
 * Every import ends by regenerating docs/world-checks.md (npm run check-worlds).
 * Prints status only -- ids, validator messages and rule names, never a world's content.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkWorldSets, renderChecksReport, WORLD_CHECKS_REPORT } from "../world/checks.js";
import { worldWarnings } from "../world/schema.js";
import type { AuthorCall, Provenance } from "./author.js";
import { batchOf, buildPastePacket, buildReauthorPacket, buildRetryPacket, importPasteReply, parseReauthorArgs, type PasteProblem, type PasteResult } from "./paste.js";
import { loadStoredWorlds, summarise, writeAuthored } from "./store.js";
import { AUTHORING_LESSONS, ledgerHash } from "./lessons.js";
import { auditRows, failedForReauthor } from "../audit/records.js";
import { isProblemSet, SET_USAGE } from "../sets.js";

const argv = process.argv.slice(2);
const [cmd] = argv;
const usage = (why?: string): never => {
  if (why) process.stderr.write(`${why}\n`);
  process.stderr.write(
    `usage: npm run paste -- packet <${SET_USAGE}> <batch>\n       npm run paste -- import <${SET_USAGE}> <batch> <reply file> --model "<label>"\n       npm run paste -- reauthor <${SET_USAGE}> <problemId...> --lessons L2,L5\n       npm run paste -- reauthor-failed <${SET_USAGE}>\n       npm run paste -- import-reauthor <${SET_USAGE}> <n> <reply file> --model "<label>"\n`
  );
  process.exit(2);
};
const root = process.cwd();
const problemsOf = (set: string): PasteProblem[] => (JSON.parse(readFileSync(join(root, "data", "macgyver", `${set}.json`), "utf8")) as { problems: PasteProblem[] }).problems;
const modelOf = (rest: string[]): string => {
  const mi = rest.indexOf("--model");
  const label = mi >= 0 ? rest[mi + 1] : undefined;
  return label ?? usage("--model is required");
};
const report = (set: string, r: PasteResult) => {
  const err = r.provenance.calls[r.provenance.calls.length - 1].error;
  process.stdout.write(`${set} ${r.problemId}: ${r.status}${err ? ` -- ${err}` : ""}\n`);
  if (r.world) for (const w of worldWarnings(r.world)) process.stdout.write(`  warning ${w.rule} ${w.where}\n`);
};
const regenerateChecks = () => {
  writeFileSync(join(root, WORLD_CHECKS_REPORT), renderChecksReport(checkWorldSets()));
  process.stdout.write(`${WORLD_CHECKS_REPORT} regenerated\n`);
};

const writeReauthorRequest = (set: string, problems: PasteProblem[], problemIds: string[], lessons: string[], source: string) => {
  const pasteDir = join(root, "data", "paste", set);
  mkdirSync(pasteDir, { recursive: true });
  let n = 1;
  while (existsSync(join(pasteDir, `reauthor-${n}.prompt.txt`))) n++;
  const out = join(pasteDir, `reauthor-${n}.prompt.txt`);
  writeFileSync(out, buildReauthorPacket(problems, lessons) + "\n");
  writeFileSync(join(pasteDir, `reauthor-${n}.request.json`), JSON.stringify({ set, problemIds, lessons, source }, null, 1) + "\n");
  process.stdout.write(`${out}\nreauthor ${n}: ${problemIds.join(" ")} citing ${lessons.join(", ")}\npaste it into a NEW chat, save the reply, then: npm run paste -- import-reauthor ${set} ${n} <reply file> --model "<label>"\n`);
};

if (cmd === "reauthor-failed") {
  // The re-author request the audit chair implies: every world whose current audit fails, citing every
  // lesson any of them failed. Lesson ids come from the audit records, never from free text.
  const set = argv[1];
  if (!isProblemSet(set)) usage(`reauthor-failed needs a set, not '${set ?? ""}'`);
  const worlds = loadStoredWorlds(join(root, "data", "worlds", set));
  const batches = failedForReauthor(auditRows(root, set, worlds, ledgerHash(AUTHORING_LESSONS)));
  if (!batches.length) {
    process.stdout.write(`${set}: no world fails its current audit; nothing to re-author\n`);
    process.exit(0);
  }
  const all = problemsOf(set);
  for (const { problemIds, lessons } of batches) writeReauthorRequest(set, problemIds.map((id) => all.find((p) => p.id === id) as PasteProblem), problemIds, lessons, "audit");
  process.exit(0);
}

if (cmd === "reauthor") {
  const set = argv[1];
  if (!isProblemSet(set)) usage(`reauthor needs a set, not '${set ?? ""}'`);
  const all = problemsOf(set);
  const args = (() => {
    try {
      return parseReauthorArgs(argv.slice(1), all.map((p) => p.id));
    } catch (e) {
      return usage(e instanceof Error ? e.message : String(e));
    }
  })();
  const problems = all.filter((p) => args.problemIds.includes(p.id)).sort((a, b) => args.problemIds.indexOf(a.id) - args.problemIds.indexOf(b.id));
  writeReauthorRequest(set, problems, args.problemIds, args.lessons, "cli");
  process.exit(0);
}

if (cmd === "import-reauthor") {
  const [, set, nArg, replyFile, ...rest] = argv;
  if (!isProblemSet(set) || !replyFile) usage();
  const pasteDir = join(root, "data", "paste", set);
  const requestFile = join(pasteDir, `reauthor-${nArg}.request.json`);
  if (!existsSync(requestFile)) usage(`no ${requestFile}: write the request with npm run paste -- reauthor first`);
  const request = JSON.parse(readFileSync(requestFile, "utf8")) as { problemIds: string[]; lessons: string[] };
  const all = problemsOf(set);
  const problems = all.filter((p) => request.problemIds.includes(p.id));
  const worldsDir = join(root, "data", "worlds", set);
  const priorCalls: Record<string, AuthorCall[]> = {};
  for (const id of request.problemIds) {
    const prov = join(worldsDir, `macgyver-${id}.provenance.json`);
    if (existsSync(prov)) priorCalls[id] = (JSON.parse(readFileSync(prov, "utf8")) as Provenance).calls;
  }
  const results = importPasteReply({
    reply: readFileSync(replyFile, "utf8"),
    packet: readFileSync(join(pasteDir, `reauthor-${nArg}.prompt.txt`), "utf8").trimEnd(),
    problems,
    modelLabel: `chatgpt-ui:${modelOf(rest)}`,
    at: new Date().toISOString(),
    priorCalls,
    callMeta: { reauthor: Number(nArg), lessons: request.lessons },
  });
  const superseded = join(pasteDir, `superseded-reauthor-${nArg}`);
  for (const r of results) {
    if (r.world) {
      mkdirSync(superseded, { recursive: true });
      for (const f of [`${r.world.id}.json`, `${r.world.id}.provenance.json`]) if (existsSync(join(worldsDir, f))) renameSync(join(worldsDir, f), join(superseded, f));
      writeAuthored(worldsDir, { status: "authored", world: r.world, provenance: r.provenance });
      report(set, r);
    } else {
      const err = r.provenance.calls[r.provenance.calls.length - 1].error;
      process.stdout.write(`${set} ${r.problemId}: not re-authored, stored world unchanged -- ${err}\n`);
    }
  }
  const s = summarise(worldsDir);
  writeFileSync(join(worldsDir, "summary.json"), JSON.stringify({ set, route: "chatgpt-paste", ...s }, null, 1) + "\n");
  regenerateChecks();
  process.exit(0);
}

const [, set, batchArg, replyFile, ...rest] = argv;
if ((cmd !== "packet" && cmd !== "import") || !isProblemSet(set)) usage();
const n = Number(batchArg);
const batch = batchOf(problemsOf(set), n);
const pasteDir = join(root, "data", "paste", set);
mkdirSync(pasteDir, { recursive: true });
const pendingFile = join(pasteDir, `batch-${n}.pending.json`);

if (cmd === "packet") {
  const out = join(pasteDir, `batch-${n}.prompt.txt`);
  writeFileSync(out, buildPastePacket(batch) + "\n");
  process.stdout.write(`${out}\n${batch.length} problems: ${batch.map((p) => p.id).join(" ")}\n`);
  process.exit(0);
}

if (!replyFile) usage();
const modelLabel = modelOf(rest);
const pending: { round: number; calls: Record<string, AuthorCall[]>; packet: string } = existsSync(pendingFile)
  ? JSON.parse(readFileSync(pendingFile, "utf8"))
  : { round: 0, calls: {}, packet: readFileSync(join(pasteDir, `batch-${n}.prompt.txt`), "utf8").trimEnd() };
const asked = pending.round === 0 ? batch : batch.filter((p) => p.id in pending.calls);
const results = importPasteReply({
  reply: readFileSync(replyFile, "utf8"),
  packet: pending.packet,
  problems: asked,
  modelLabel: `chatgpt-ui:${modelLabel}`,
  at: new Date().toISOString(),
  priorCalls: pending.calls,
});
const worldsDir = join(root, "data", "worlds", set);
mkdirSync(worldsDir, { recursive: true });
const still: Record<string, AuthorCall[]> = {};
for (const r of results) {
  if (r.status === "pending") still[r.problemId] = r.provenance.calls;
  else writeAuthored(worldsDir, { status: r.status === "authored" ? "authored" : "failed", world: r.world, provenance: r.provenance });
  report(set, r);
}
if (Object.keys(still).length) {
  const round = pending.round + 1;
  const retry = buildRetryPacket(Object.entries(still).map(([problemId, calls]) => ({ problemId, error: calls[calls.length - 1].error ?? "" })));
  const out = join(pasteDir, `batch-${n}.retry-${round}.prompt.txt`);
  writeFileSync(out, retry + "\n");
  writeFileSync(pendingFile, JSON.stringify({ round, calls: still, packet: retry }, null, 1) + "\n");
  process.stdout.write(`retry: paste ${out} into the same chat\n`);
} else if (existsSync(pendingFile)) {
  writeFileSync(pendingFile, JSON.stringify({ round: pending.round + 1, calls: {}, packet: "" }, null, 1) + "\n");
}
const s = summarise(worldsDir);
writeFileSync(join(worldsDir, "summary.json"), JSON.stringify({ set, route: "chatgpt-paste", ...s }, null, 1) + "\n");
process.stdout.write(`${set}: ${s.authored.length} authored, ${s.failed.length} failed so far\n`);
regenerateChecks();
