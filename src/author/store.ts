import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseWorld, type World } from "../world/schema.js";
import type { AuthorResult, Provenance } from "./author.js";

/**
 * Authored worlds on disk: `<world id>.json` (the world, exactly as validated) beside
 * `<world id>.provenance.json` (the model id, the prompt, every call's messages and raw reply, usage).
 * A failed problem has only its provenance file. Reading back always re-validates.
 */
const idOf = (p: Provenance) => `${p.problem.dataset.toLowerCase()}-${p.problem.problemId}`;

export function writeAuthored(dir: string, result: AuthorResult): void {
  mkdirSync(dir, { recursive: true });
  const id = idOf(result.provenance);
  writeFileSync(join(dir, `${id}.provenance.json`), JSON.stringify(result.provenance, null, 1) + "\n");
  if (result.world) writeFileSync(join(dir, `${id}.json`), JSON.stringify(result.world, null, 1) + "\n");
}

/** Every stored world in `dir`; none when the set is drawn but not yet authored (no directory). */
export function loadStoredWorlds(dir: string): World[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.endsWith(".provenance.json") && f !== "summary.json")
    .sort()
    .map((f) => parseWorld(JSON.parse(readFileSync(join(dir, f), "utf8"))));
}

export function loadStoredWorld(dir: string, worldId: string): World {
  return parseWorld(JSON.parse(readFileSync(join(dir, `${worldId}.json`), "utf8")));
}

/** Status only -- ids, counts and usage; never a world's content. */
export function summarise(dir: string): { authored: string[]; failed: string[]; calls: number; usage: Record<string, number> } {
  const out = { authored: [] as string[], failed: [] as string[], calls: 0, usage: {} as Record<string, number> };
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".provenance.json")).sort()) {
    const p = JSON.parse(readFileSync(join(dir, f), "utf8")) as Provenance;
    (p.status === "authored" ? out.authored : out.failed).push(p.problem.problemId);
    out.calls += p.calls.length;
    for (const [k, v] of Object.entries(p.usage)) out.usage[k] = (out.usage[k] ?? 0) + v;
  }
  const byNum = (a: string, b: string) => Number(a) - Number(b) || a.localeCompare(b);
  out.authored.sort(byNum);
  out.failed.sort(byNum);
  return out;
}
