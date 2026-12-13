import { spawn as nodeSpawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { REFEREE_TIMEOUT_MS, TransportError } from "../infra/retry.js";
import type { CliChild, SpawnFn } from "./claudeCli.js";
import type { ModelReply, RefereeModel } from "./transport.js";

/**
 * A chair over the Codex CLI that ships inside the ChatGPT desktop app: a different model family from the Claude
 * chairs and from Gemma, for the lab's audit seat (owner, 2026-11-03). Pinned BY ID on the command line, run
 * read-only and ephemeral from an empty working directory, with every metered key deleted from the child's
 * environment (it signs in through the app's own login). The CLI has no system-prompt flag, so the system text
 * leads the prompt. The answer is the file `-o` writes, which is only the model's last message.
 *
 * Not exercised live by tests: every test hands in a fake `spawn`.
 */
export const CODEX_BINARY = "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex";
export const CODEX_MODEL_ID = "gpt-6.1-sol";
const STRIPPED_ENV = ["OPENAI_API_KEY", "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "DEEPINFRA_API_KEY"];

export function codexChildEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const child = { ...env };
  for (const key of STRIPPED_ENV) delete child[key];
  return child;
}

export function codexArgs(model: string, outFile: string, prompt: string): string[] {
  return ["exec", "-m", model, "-s", "read-only", "--ephemeral", "--skip-git-repo-check", "-o", outFile, prompt];
}

export interface CodexCliOptions {
  model?: string;
  binary?: string;
  /** An empty directory, so no project files reach the model. */
  cwd: string;
  env?: NodeJS.ProcessEnv;
  spawn?: SpawnFn;
  timeoutMs?: number;
  attempts?: number;
  delay?: (ms: number) => Promise<void>;
}

function run(spawn: SpawnFn, binary: string, args: string[], cwd: string, env: NodeJS.ProcessEnv, timeoutMs: number): Promise<number | null> {
  return new Promise((resolve) => {
    let child: CliChild;
    try {
      child = spawn(binary, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    } catch {
      resolve(-1);
      return;
    }
    child.stdout.on("data", () => undefined);
    child.stderr.on("data", () => undefined);
    const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve(code);
    });
    child.on("error", () => {
      clearTimeout(timer);
      resolve(-1);
    });
  });
}

export function codexCliModel(options: CodexCliOptions): RefereeModel {
  const model = options.model ?? CODEX_MODEL_ID;
  const binary = options.binary ?? CODEX_BINARY;
  const spawn = options.spawn ?? ((c, a, o) => nodeSpawn(c, a, o));
  const env = codexChildEnv(options.env ?? process.env);
  const attempts = options.attempts ?? 3;
  const delay = options.delay ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  return async ({ system, prompt }): Promise<ModelReply> => {
    let last = "";
    for (let attempt = 1; attempt <= attempts; attempt++) {
      const started = Date.now();
      const dir = mkdtempSync(join(tmpdir(), "own-codex-"));
      const outFile = join(dir, "last.txt");
      try {
        const code = await run(spawn, binary, codexArgs(model, outFile, `${system}\n\n${prompt}`), options.cwd, env, options.timeoutMs ?? REFEREE_TIMEOUT_MS * 3);
        let text = "";
        try {
          text = readFileSync(outFile, "utf8");
        } catch {
          /* no file: handled below */
        }
        if (code === 0 && text.trim()) return { text: text.trim(), meta: { model, attempt, ms: Date.now() - started } };
        last = `exit ${String(code)}${text.trim() ? "" : ", no answer"}`;
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
      if (attempt < attempts) await delay(10_000 * attempt);
    }
    throw new TransportError(`codex CLI failed after ${attempts} attempts: ${last}`, true);
  };
}
