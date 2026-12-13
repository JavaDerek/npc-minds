import { spawn as nodeSpawn } from "node:child_process";
import { REFEREE_TIMEOUT_MS, TransportError } from "../infra/retry.js";
import type { ModelReply, RefereeModel } from "./transport.js";

/**
 * The referee's real model: the keyless `claude` CLI in print mode, pinned BY ID (DESIGN §4/§8: the
 * screen used `claude-sonnet-5-5`; an alias is whatever the CLI resolves it to that day). Invoked with
 * the 2026-10-15 screen's own flags, from an empty working directory, with `ANTHROPIC_API_KEY` and
 * `ANTHROPIC_AUTH_TOKEN` deleted from the child's environment so a metered key in the shell can never
 * route a run onto a bill (the same rule the-prisoner's model router and brink's CLI backend enforce),
 * and `OPENAI_API_KEY` too, since the referee has no business with the author's key.
 *
 * Not exercised live in step 1: every test hands in a fake `spawn`.
 */
export const REFEREE_MODEL_ID = "claude-sonnet-5-5";
const STRIPPED_ENV = ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "OPENAI_API_KEY"];

export interface CliChild {
  stdout: { on(event: "data", fn: (chunk: Buffer) => void): unknown };
  stderr: { on(event: "data", fn: (chunk: Buffer) => void): unknown };
  on(event: "close", fn: (code: number | null) => void): unknown;
  on(event: "error", fn: (err: Error) => void): unknown;
  kill(signal?: NodeJS.Signals): boolean;
}
export type SpawnFn = (command: string, args: string[], options: { cwd: string; env: NodeJS.ProcessEnv; stdio: ["ignore", "pipe", "pipe"] }) => CliChild;

export interface ClaudeCliOptions {
  model?: string;
  /** An empty directory, so no project CLAUDE.md or settings reach the referee. */
  cwd: string;
  env?: NodeJS.ProcessEnv;
  spawn?: SpawnFn;
  timeoutMs?: number;
  attempts?: number;
  delay?: (ms: number) => Promise<void>;
}

export function claudeChildEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const child = { ...env };
  for (const key of STRIPPED_ENV) delete child[key];
  return child;
}

export function claudeArgs(model: string, system: string, prompt: string): string[] {
  return ["-p", "--model", model, "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--output-format", "json", "--system-prompt", system, prompt];
}

function run(spawn: SpawnFn, args: string[], cwd: string, env: NodeJS.ProcessEnv, timeoutMs: number): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    let child: CliChild;
    try {
      child = spawn("claude", args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    } catch (e) {
      resolve({ code: -1, stdout: "", stderr: String(e) });
      return;
    }
    const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.stdout.on("data", (b) => out.push(b));
    child.stderr.on("data", (b) => err.push(b));
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout: Buffer.concat(out).toString(), stderr: Buffer.concat(err).toString() });
    });
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ code: -1, stdout: "", stderr: String(e) });
    });
  });
}

export function claudeCliModel(options: ClaudeCliOptions): RefereeModel {
  const model = options.model ?? REFEREE_MODEL_ID;
  const spawn = options.spawn ?? ((c, a, o) => nodeSpawn(c, a, o));
  const env = claudeChildEnv(options.env ?? process.env);
  const attempts = options.attempts ?? 3;
  const delay = options.delay ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  return async ({ system, prompt }): Promise<ModelReply> => {
    let last = "";
    for (let attempt = 1; attempt <= attempts; attempt++) {
      const started = Date.now();
      const r = await run(spawn, claudeArgs(model, system, prompt), options.cwd, env, options.timeoutMs ?? REFEREE_TIMEOUT_MS);
      try {
        const d = JSON.parse(r.stdout) as { is_error?: boolean; result?: unknown; modelUsage?: Record<string, unknown> };
        const cliModels = Object.keys(d.modelUsage ?? {});
        if (d.is_error === false && typeof d.result === "string") {
          if (!cliModels.includes(model)) throw new TransportError(`claude CLI answered from ${cliModels.join(",") || "no model"}, not the pinned ${model}`, false);
          return { text: d.result, meta: { cliModels, attempt, ms: Date.now() - started } };
        }
        last = `is_error ${String(d.is_error)}`;
      } catch (e) {
        if (e instanceof TransportError) throw e;
        last = `unparseable stdout (code ${r.code}): ${r.stderr.slice(0, 300)}`;
      }
      if (attempt < attempts) await delay(10_000 * attempt);
    }
    throw new TransportError(`claude CLI failed after ${attempts} attempts: ${last}`, true);
  };
}
