/**
 * `npm run check-worlds`: runs every stored world through the validator's refusals and warnings and
 * writes docs/world-checks.md (src/world/checks.ts). Prints the report's counts; status only.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkWorldSets, renderChecksReport, WORLD_CHECKS_REPORT } from "./checks.js";

const sets = checkWorldSets();
writeFileSync(join(process.cwd(), WORLD_CHECKS_REPORT), renderChecksReport(sets));
for (const { set, rows } of sets)
  process.stdout.write(`${set}: ${rows.length} worlds, ${rows.filter((r) => r.refused).length} refused, ${rows.filter((r) => r.warnings.length).length} warned\n`);
process.stdout.write(`${WORLD_CHECKS_REPORT}\n`);
