/**
 * `npm run author -- <tuning|heldout|heldout2> [problemId ...]`: authors worlds with the pinned OpenAI model into
 * `data/worlds/<set>/`, serially, from each problem's text alone. Prints status only -- never a world's
 * content, so held-out worlds are not read while building.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { authorWithRetries, type AuthorResult } from "./author.js";
import { AUTHOR_MODEL_ID, openAiAuthorModel, openAiKeyFromEnv } from "./openai.js";
import { summarise, writeAuthored } from "./store.js";
import { isProblemSet, SET_USAGE } from "../sets.js";

const [set, ...only] = process.argv.slice(2);
if (!isProblemSet(set)) {
  process.stderr.write(`usage: npm run author -- <${SET_USAGE}> [problemId ...]\n`);
  process.exit(2);
}
const list = JSON.parse(readFileSync(join(process.cwd(), "data", "macgyver", `${set}.json`), "utf8")) as { problems: { id: string; problem: string }[] };
const model = openAiAuthorModel({ apiKey: openAiKeyFromEnv() });
const dir = join(process.cwd(), "data", "worlds", set);
for (const p of list.problems) {
  if (only.length && !only.includes(p.id)) continue;
  let result: AuthorResult;
  try {
    result = await authorWithRetries({ model, modelId: AUTHOR_MODEL_ID, problem: { dataset: "MacGyver", problemId: p.id, problemText: p.problem } });
  } catch (e) {
    // A fatal transport error (no credit, bad key): stop, and record nothing for this or any later problem.
    process.stderr.write(`${set} ${p.id}: stopped, nothing recorded -- ${e instanceof Error ? e.message : String(e)}\n`);
    process.exit(1);
  }
  writeAuthored(dir, result);
  process.stdout.write(`${set} ${p.id}: ${result.status} in ${result.provenance.calls.length} call(s)\n`);
}
const summary = summarise(dir);
writeFileSync(join(dir, "summary.json"), JSON.stringify({ set, modelId: AUTHOR_MODEL_ID, ...summary }, null, 1) + "\n");
process.stdout.write(`${set}: ${summary.authored.length} authored, ${summary.failed.length} failed, ${summary.calls} calls, usage ${JSON.stringify(summary.usage)}\n`);
