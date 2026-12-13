/**
 * `npm run audit-packet [-- <heldout|heldout2>]` (default heldout): picks 6 of the set's worlds by
 * AUDIT_SEED, writes <auditDir(set)>/README.md, and a page per picked world that has been authored
 * (<auditDir(set)>/<world id>.md). Hand notes live in docs/audit/notes.json, keyed by world id (no
 * world id is in two sets), so a regenerated page keeps them. Reads only the six picked worlds; the
 * other eighteen are never opened here.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadStoredWorld } from "../author/store.js";
import { HELD_OUT_SETS, isHeldOutSet } from "../sets.js";
import { AUDIT_SEED, auditDir, pickAuditIds, renderAuditPage } from "./audit.js";

const set = process.argv[2] ?? "heldout";
if (!isHeldOutSet(set)) {
  process.stderr.write(`usage: npm run audit-packet -- <${HELD_OUT_SETS.join("|")}>\n`);
  process.exit(2);
}
const root = process.cwd();
const ids = (JSON.parse(readFileSync(join(root, "data", "macgyver", `${set}.json`), "utf8")) as { problems: { id: string }[] }).problems.map((p) => p.id);
const picked = pickAuditIds(ids);
const out = join(root, auditDir(set));
mkdirSync(out, { recursive: true });
const notesPath = join(root, "docs", "audit", "notes.json");
const notes = existsSync(notesPath) ? (JSON.parse(readFileSync(notesPath, "utf8")) as Record<string, string[]>) : {};
const worldsDir = join(root, "data", "worlds", set);
const status = picked.map((id) => {
  const worldId = `macgyver-${id}`;
  if (!existsSync(join(worldsDir, `${worldId}.json`))) return `- ${worldId}: not yet authored`;
  const page = renderAuditPage(loadStoredWorld(worldsDir, worldId), { notes: notes[worldId], provenanceFile: `data/worlds/${set}/${worldId}.provenance.json` });
  writeFileSync(join(out, `${worldId}.md`), page);
  return `- [${worldId}](${worldId}.md)`;
});
const gate =
  set === "heldout"
    ? "Held-out play (`npm run play -- heldout`) is refused until `docs/audit/SIGNOFF.md` exists. Write it when you are content with the six -- what you checked, and anything you want changed first."
    : `Play of this set (\`npm run play -- ${set}\`) is refused until \`docs/audit/SIGNOFF.md\` has a section headed \`## ${set} sign-off\`; an earlier set's sign-off does not count. Write it when you are content with the six -- what you checked, and anything you want changed first.`;
writeFileSync(
  join(out, "README.md"),
  [
    `# Held-out world audit (${set})`,
    "",
    `Derek audits **6 of the ${ids.length}** authored worlds of \`${set}\` by hand before any play of it (DESIGN, step-1 follow-ups). The six were picked by seed **${AUDIT_SEED}** (\`src/audit/audit.ts\`, \`pickAuditIds\`: CPython-compatible \`random.sample\` over the id list in \`data/macgyver/${set}.json\`), never by eye.`,
    "",
    "Each page shows the problem text beside the world. Its structural flags come from the world's shape only (a goal that names a join, an improvisable length, a property only one item carries, one ruling that reaches the goal, a top tier needing no second opinion); the reviewer notes are a reading for leaked solutions. A flag asks you to look. It is not a verdict.",
    "",
    "## The six",
    "",
    ...status,
    "",
    "## Signing off",
    "",
    gate,
    "",
  ].join("\n")
);
process.stdout.write(`${set}: audit seed ${AUDIT_SEED}: ${picked.map((id) => `macgyver-${id}`).join(" ")}\n${status.join("\n")}\n`);
