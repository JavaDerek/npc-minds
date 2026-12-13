/**
 * `npm run play -- <tuning|heldout|heldout2> [problemId ...] [--run-dir <dir>]`: the live run. ASK DEREK FIRST:
 * it loads Gemma on the GPU host and evicts another tenant's model (CLAUDE.md).
 *
 *   OWN_NPC_BASE_URL       the Ollama base URL of the GPU host. Required.
 *   OWN_NPC_MAY_DISPLACE   comma-separated models the owner said this run may push off the card.
 *   OWN_NPC_PROVIDER       "openai-compat" for the stronger-player experiment (2026-10-19): the NPC on DeepInfra's
 *                          OpenAI-compatible API (OWN_NPC_MODEL, DEEPINFRA_API_KEY, optional OWN_NPC_API_BASE and
 *                          OWN_NPC_TIMEOUT_MS); no Ollama, no card preflight. Unset = Gemma on Ollama, the chair of record.
 *   DMCP_DB_PATH           defaults to :memory: here; anything but a scratch path is refused.
 *
 * The referee is claude-sonnet-5-5 through the keyless claude CLI, from an empty temp directory, with
 * the metered keys stripped from its environment. Worlds come from data/worlds/<set>/; each must have a
 * current passing audit (npm run audit-worlds) or the run is refused.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
if (!process.env.DMCP_DB_PATH) process.env.DMCP_DB_PATH = ":memory:";
const { initializeSchema } = await import("run-dmcp");
const { assertScratchDatabase } = await import("../world/scratchDb.js");
const { loadStoredWorlds } = await import("../author/store.js");
const { NPC_MODEL_ID, npcBaseUrlFromEnv, ollamaNpcModel, preflightCard, warmNpcModel } = await import("../npc/ollama.js");
const { REFEREE_MODEL_ID, claudeCliModel } = await import("../referee/claudeCli.js");
const { assertSignedOff, parsePlayArgs, playSet } = await import("./play.js");
const { assertAudited } = await import("../audit/records.js");
const { AUTHORING_LESSONS, ledgerHash } = await import("../author/lessons.js");

const args = parsePlayArgs(process.argv.slice(2));
assertScratchDatabase();
assertSignedOff(process.cwd(), args.set);
const worlds = loadStoredWorlds(join(process.cwd(), "data", "worlds", args.set)).filter((w) => !args.ids.length || args.ids.includes(w.source.problemId ?? ""));
// Every world played has a current passing audit (src/audit/chair.ts): same world, same ledger.
assertAudited(process.cwd(), args.set, worlds, ledgerHash(AUTHORING_LESSONS));
const { npcFromEnv, openAiCompatNpcModel } = await import("../npc/openaiCompat.js");
const { REFEREE_TIMEOUT_MS } = await import("../infra/retry.js");
const choice = npcFromEnv();
let card: { displaced: string[] } = { displaced: [] };
let npc;
let npcId: string;
if (choice.provider === "openai-compat") {
  npc = openAiCompatNpcModel({ baseUrl: choice.baseUrl, apiKey: choice.apiKey, model: choice.model, timeoutMs: Number(process.env.OWN_NPC_TIMEOUT_MS ?? 120_000) });
  npcId = choice.model;
  process.stdout.write(`NPC ${npcId} via ${choice.baseUrl} (experiment, not the chair of record)\n`);
} else {
  const baseUrl = npcBaseUrlFromEnv();
  card = await preflightCard({ baseUrl, mayDisplace: (process.env.OWN_NPC_MAY_DISPLACE ?? "").split(",").filter(Boolean) });
  // Load Gemma before the first timed turn: a turn's timeout aborts a cold load (npc-minds#1).
  const warm = await warmNpcModel({ baseUrl });
  process.stdout.write(`NPC ${warm.model} resident (warm-up ${Math.round(warm.ms / 1000)} s)\n`);
  npc = ollamaNpcModel({ baseUrl });
  npcId = NPC_MODEL_ID;
}
initializeSchema();
const { results, stopped } = await playSet({
  worlds,
  runDir: args.runDir,
  npc,
  // One CLI attempt per call: the retry policy (5 tries over ~2 minutes) wraps it in playSet.
  refereeModel: claudeCliModel({ cwd: mkdtempSync(join(tmpdir(), "own-referee-cwd-")), attempts: 1 }),
  chairs: { npc: npcId, referee: REFEREE_MODEL_ID },
  ...(choice.provider === "openai-compat" ? { timeouts: { npc: Number(process.env.OWN_NPC_TIMEOUT_MS ?? 120_000), referee: REFEREE_TIMEOUT_MS } } : {}),
  onProblem: (id) => process.stdout.write(`playing ${id}\n`),
});
for (const r of results) process.stdout.write(`${r.worldId}: ${r.outcome}${r.solvedAtAttempt ? ` at attempt ${r.solvedAtAttempt}` : ""}\n`);
if (stopped) process.stderr.write(`${stopped}\n`);
if (card.displaced.length) process.stdout.write(`DISPLACED from the card: ${card.displaced.join(", ")} -- restore it now (the owner's model).\n`);
if (stopped) process.exit(1);
