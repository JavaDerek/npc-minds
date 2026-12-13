/**
 * `npm run score -- <runDir> [--prose <screen runs.jsonl>] [--prose-model <model>]`: the DESIGN §6
 * scoreboard for one run directory, written to `<runDir>/score.json`. The prose baseline (tuning set
 * only) is read-only from $OWN_RAW/2026-10-15-npc-screens/screen/out-local/runs.jsonl, model
 * `ollama:gemma4:31b` -- the local Gemma, thinking off, that scored 18 / 20 / 22.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { compareWithProse, readProseBaseline, scoreRunDir, scoreSet } from "./score.js";

const [dir, ...rest] = process.argv.slice(2);
if (!dir) {
  process.stderr.write("usage: npm run score -- <runDir> [--prose <runs.jsonl>] [--prose-model <model>]\n");
  process.exit(2);
}
const flag = (name: string) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
const problems = scoreRunDir(dir);
const set = scoreSet(problems);
const prosePath = flag("--prose");
const prose = prosePath ? compareWithProse(problems, readProseBaseline(prosePath, flag("--prose-model") ?? "ollama:gemma4:31b")) : null;
writeFileSync(join(dir, "score.json"), JSON.stringify({ set, prose, problems }, null, 1) + "\n");
process.stdout.write(
  `n ${set.n}: solved by 1/2/4 = ${set.solvedBy[1]}/${set.solvedBy[2]}/${set.solvedBy[4]}; IMPOSSIBLE ${set.impossible}; refused steps ${set.refusedSteps} in ${set.problemsWithRefusal} problems\n` +
    `infra-error (excluded from every rate): ${set.infraErrors.join(" ") || "none"}\n` +
    `last-blocker refusals: ${set.lastBlockerRefusals.map((r) => `${r.problemId} ${r.code} (${r.layer})`).join("; ") || "none"}\n` +
    (prose ? `engine refused, prose accepted: ${prose.engineRefusedProseAccepted} (D4 allows at most ${prose.d4Max})\n` + prose.rows.map((r) => `  ${r.problemId}: prose ${r.prose}, engine ${r.engine}${r.engineRefusedProseAccepted ? "  <- engine refused" : ""}`).join("\n") + "\n" : "")
);
