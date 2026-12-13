/**
 * `npm run draw-set -- <macgyver.json> <set> <seed>`: draws SET_SIZES[set] solvable unconventional problems
 * (drawHeldOut, CPython-compatible sampling) from those never used -- not the screen's, and not in any
 * existing set -- and writes data/macgyver/<set>.json. Refuses to overwrite a set that exists. Prints ids
 * and counts only, never problem text (a held-out set is not read while building).
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isProblemSet, PROBLEM_SETS, SET_SIZES } from "../sets.js";
import { drawHeldOut, loadProblems } from "./macgyver.js";

const [datasetPath, set, seedArg] = process.argv.slice(2);
if (!datasetPath || !isProblemSet(set) || !seedArg) {
  process.stderr.write("usage: npm run draw-set -- <macgyver.json> <set> <seed>\n");
  process.exit(2);
}
const dir = join(process.cwd(), "data", "macgyver");
const target = join(dir, `${set}.json`);
if (existsSync(target)) {
  process.stderr.write(`refusing: ${target} exists (a set is drawn once)\n`);
  process.exit(1);
}
const raw = readFileSync(datasetPath);
const sha = "sha256:" + createHash("sha256").update(raw).digest("hex");
const problems = loadProblems(JSON.parse(raw.toString("utf8")));
const used = new Set<string>((JSON.parse(readFileSync(join(dir, "screen-used.json"), "utf8")) as { ids: string[] }).ids);
for (const s of PROBLEM_SETS)
  if (existsSync(join(dir, `${s}.json`))) for (const p of (JSON.parse(readFileSync(join(dir, `${s}.json`), "utf8")) as { problems: { id: string }[] }).problems) used.add(p.id);
const seed = Number(seedArg);
const drawn = drawHeldOut(problems, used, seed, SET_SIZES[set]);
const heldOut = set.startsWith("heldout");
writeFileSync(
  target,
  JSON.stringify(
    {
      description: `${set.toUpperCase()} (${new Date().toISOString().slice(0, 10)}): ${drawn.length} solvable unconventional problems drawn with seed ${seed} from those never used (not the screen's, not any earlier set).${heldOut ? " Not read while building; played once for the report." : " A tuning set: build and tune against it."}`,
      seed,
      sourceSha256: sha,
      excluded: used.size,
      problems: drawn.map((p) => ({ id: p.id, problem: p.problem })),
    },
    null,
    1
  ) + "\n"
);
process.stdout.write(`${set}: seed ${seed}, ${drawn.length} drawn, ${used.size} excluded: ${drawn.map((p) => p.id).join(" ")}\n`);
