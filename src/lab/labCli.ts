/**
 * `npm run lab`: type a situation, be told what is wrong with it until it passes the guardrails, then watch the
 * engine run it. Serves on 127.0.0.1 only. ASK DEREK FIRST on a shared card: the first job loads Gemma on the GPU host.
 *
 *   OWN_NPC_BASE_URL       the Ollama base URL of the GPU host. Required.
 *   OWN_NPC_MAY_DISPLACE   comma-separated models Derek said this may push off the card. Anything else loaded
 *                          (another tenant's model) stops the first job, and the page shows the refusal.
 *   OWN_LAB_PORT           default 8766.
 *   OPENAI_API_KEY         optional: adds the chair-of-record author (gpt-5.5-2026-04-23) to the author picker.
 *   DMCP_DB_PATH           defaults to :memory:; anything but a scratch path is refused.
 *
 * Chairs, each picked on the page: NPC Gemma (fixed). Author: Gemma (default), Fable (the keyless claude CLI pinned to claude-fable-5-1), OpenAI. Auditor and referee: Gemma
 * (default) or the keyless claude CLI pinned to claude-sonnet-5-5, the chairs of record; the auditor also has Codex
 * (the CLI inside the ChatGPT app, gpt-6.1-sol), a different model family. A run here is a look, not a
 * measurement. Nothing loads until the first job.
 * "Join in" (together mode, docs/TOGETHER.md) uses the same chairs, with the owner as a companion: always a look.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
if (!process.env.DMCP_DB_PATH) process.env.DMCP_DB_PATH = ":memory:";
const { initializeSchema } = await import("run-dmcp");
const { assertScratchDatabase } = await import("../world/scratchDb.js");
const { NPC_MODEL_ID, npcBaseUrlFromEnv, ollamaNpcModel, preflightCard, warmNpcModel } = await import("../npc/ollama.js");
const { REFEREE_MODEL_ID, claudeCliModel } = await import("../referee/claudeCli.js");
const { CODEX_MODEL_ID, codexCliModel } = await import("../referee/codexCli.js");
const { AUTHOR_MODEL_ID, openAiAuthorModel } = await import("../author/openai.js");
const { FABLE_AUTHOR_ID, LAB_NUM_CTX, claudeAuthorModel, ollamaAuthorModel, ollamaRefereeModel } = await import("./chairs.js");
const { createLabServer } = await import("./lab.js");

assertScratchDatabase();
initializeSchema();
const baseUrl = npcBaseUrlFromEnv();
const mayDisplace = (process.env.OWN_NPC_MAY_DISPLACE ?? "").split(",").filter(Boolean);
const port = Number(process.env.OWN_LAB_PORT ?? 8766);
const claude = claudeCliModel({ cwd: mkdtempSync(join(tmpdir(), "own-lab-referee-cwd-")) });
const fable = claudeCliModel({ model: FABLE_AUTHOR_ID, cwd: mkdtempSync(join(tmpdir(), "own-lab-author-cwd-")) });
const codex = codexCliModel({ cwd: mkdtempSync(join(tmpdir(), "own-lab-codex-cwd-")) });
const gemmaLabel = `Gemma (${NPC_MODEL_ID})`;
const claudeLabel = `Sonnet (${REFEREE_MODEL_ID})`;

const server = createLabServer({
  // Fable first in the author and auditor lists, so the page opens on Fable and Fable (owner, 2026-11-03); the referee stays Gemma.
  authors: [
    { key: "fable", label: `Fable (${FABLE_AUTHOR_ID})`, id: FABLE_AUTHOR_ID, local: false, model: claudeAuthorModel(fable) },
    { key: "gemma", label: gemmaLabel, id: NPC_MODEL_ID, local: true, model: ollamaAuthorModel({ baseUrl }) },
    // Codex as an author (owner, 2026-11-03): the same one-shot wrapper as Fable's, over the Codex CLI.
    { key: "codex", label: `Codex (${CODEX_MODEL_ID})`, id: CODEX_MODEL_ID, local: false, model: claudeAuthorModel(codex) },
    ...(process.env.OPENAI_API_KEY ? [{ key: "openai", label: `OpenAI (${AUTHOR_MODEL_ID})`, id: AUTHOR_MODEL_ID, local: false, model: openAiAuthorModel({ apiKey: process.env.OPENAI_API_KEY }) }] : []),
  ],
  auditors: [
    { key: "fable", label: `Fable (${FABLE_AUTHOR_ID})`, id: FABLE_AUTHOR_ID, local: false, model: fable },
    { key: "gemma", label: gemmaLabel, id: NPC_MODEL_ID, local: true, model: ollamaRefereeModel({ baseUrl }) },
    { key: "claude", label: claudeLabel, id: REFEREE_MODEL_ID, local: false, model: claude },
    // A different model family from the Claude and Gemma chairs (owner, 2026-11-03): the CLI inside the ChatGPT app.
    { key: "codex", label: `Codex (${CODEX_MODEL_ID})`, id: CODEX_MODEL_ID, local: false, model: codex },
  ],
  referees: [
    { key: "gemma", label: gemmaLabel, id: NPC_MODEL_ID, local: true, model: ollamaRefereeModel({ baseUrl }) },
    { key: "claude", label: claudeLabel, id: REFEREE_MODEL_ID, local: false, model: claude },
  ],
  // One context size for every seat: Ollama reloads a model whose context changes, which would mean a reload at each swap.
  npc: { id: NPC_MODEL_ID, model: ollamaNpcModel({ baseUrl, numCtx: LAB_NUM_CTX }) },
  prepare: async () => {
    await preflightCard({ baseUrl, mayDisplace });
    await warmNpcModel({ baseUrl, numCtx: LAB_NUM_CTX });
  },
});
server.listen(port, "127.0.0.1", () => process.stdout.write(`lab: http://127.0.0.1:${port}/  (NPC ${NPC_MODEL_ID} at ${baseUrl}; loads on the first job)\n`));
