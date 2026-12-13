/**
 * `npm run draw-heldout -- <macgyver.json> <screen manifest-screen.json>`: writes the tuning list, the
 * held-out list and the screen's used ids under `data/macgyver/`. It refuses to write unless its
 * reproduction of the screen's draw matches the screen's own manifest id for id. It prints ids and
 * counts only -- never held-out problem text (CLAUDE.md: the held-out set is not read while building).
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildDrawArtifacts } from "./draw.js";
import { loadProblems, screenSample } from "./macgyver.js";

const [datasetPath, manifestPath] = process.argv.slice(2);
if (!datasetPath || !manifestPath) {
  process.stderr.write("usage: npm run draw-heldout -- <macgyver.json> <manifest-screen.json>\n");
  process.exit(2);
}
const raw = readFileSync(datasetPath);
const sha = "sha256:" + createHash("sha256").update(raw).digest("hex");
const problems = loadProblems(JSON.parse(raw.toString("utf8")));
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { seed: number; problems: string[]; calibration: string[] };
const sample = screenSample(problems);
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
if (!same(sample.chosen.map((p) => p.id), manifest.problems) || !same(sample.calibrationA.map((p) => p.id), manifest.calibration)) {
  process.stderr.write("refusing to write: this reproduction of the screen's sample() does not match its manifest\n");
  process.exit(1);
}
const artifacts = buildDrawArtifacts(problems, sha);
const out = join(process.cwd(), "data", "macgyver");
mkdirSync(out, { recursive: true });
const write = (name: string, value: unknown) => writeFileSync(join(out, name), JSON.stringify(value, null, 1) + "\n");
write("tuning.json", artifacts.tuning);
write("heldout.json", artifacts.heldout);
write("screen-used.json", artifacts.screenUsed);
process.stdout.write(
  `source ${sha}\nscreen reproduction matches manifest (seed ${manifest.seed})\n` +
    `screen used ${artifacts.screenUsed.ids.length} ids\n` +
    `tuning ${artifacts.tuning.problems.length}: ${artifacts.tuning.problems.map((p) => p.id).join(" ")}\n` +
    `held-out seed ${artifacts.heldout.seed}, ${artifacts.heldout.problems.length}: ${artifacts.heldout.problems.map((p) => p.id).join(" ")}\n`
);
