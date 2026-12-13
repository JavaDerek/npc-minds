import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { codexArgs, codexChildEnv, codexCliModel, CODEX_BINARY, CODEX_MODEL_ID } from "../codexCli.js";
import type { CliChild, SpawnFn } from "../claudeCli.js";

/** A fake `codex exec`: records the call, writes the last message where -o says, and closes with a code. */
function fakeSpawn(reply: string | null, code = 0, seen: { command: string; args: string[]; env: NodeJS.ProcessEnv; cwd: string }[] = []): SpawnFn {
  return (command, args, options) => {
    seen.push({ command, args, env: options.env, cwd: options.cwd });
    const handlers: Record<string, (x: never) => void> = {};
    const child = {
      stdout: { on: () => undefined },
      stderr: { on: () => undefined },
      on: (event: string, fn: (x: never) => void) => (handlers[event] = fn),
      kill: () => true,
    } as unknown as CliChild;
    setTimeout(() => {
      if (reply !== null) writeFileSync(args[args.indexOf("-o") + 1], reply);
      handlers.close?.(code as never);
    }, 0);
    return child;
  };
}

describe("the Codex CLI chair (a different model family in the audit seat, owner 2026-11-03)", () => {
  it("is pinned by id and uses the CLI bundled in the ChatGPT app", () => {
    expect(CODEX_MODEL_ID).toBe("gpt-6.1-sol");
    expect(CODEX_BINARY).toBe("/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex");
  });

  it("runs non-interactively, read-only, ephemeral, and with the model named on the command line", () => {
    const args = codexArgs("gpt-6.1-sol", "/tmp/x/last.txt", "PROMPT");
    expect(args.slice(0, 1)).toEqual(["exec"]);
    expect(args).toEqual(expect.arrayContaining(["-m", "gpt-6.1-sol", "-s", "read-only", "--ephemeral", "--skip-git-repo-check", "-o", "/tmp/x/last.txt"]));
    expect(args[args.length - 1]).toBe("PROMPT");
  });

  it("strips every metered key from the child environment", () => {
    const env = codexChildEnv({ PATH: "/bin", OPENAI_API_KEY: "k", ANTHROPIC_API_KEY: "k", ANTHROPIC_AUTH_TOKEN: "k", DEEPINFRA_API_KEY: "k" });
    expect(env).toEqual({ PATH: "/bin" });
  });

  it("folds the system text into the prompt (the CLI has no system flag) and returns the last message", async () => {
    const seen: { command: string; args: string[]; env: NodeJS.ProcessEnv; cwd: string }[] = [];
    const model = codexCliModel({ cwd: "/tmp", spawn: fakeSpawn('{"ok":true}', 0, seen), attempts: 1, delay: async () => undefined });
    const reply = await model({ system: "SYS TEXT", prompt: "USER TEXT" });
    expect(reply.text).toBe('{"ok":true}');
    const prompt = seen[0].args[seen[0].args.length - 1];
    expect(prompt.indexOf("SYS TEXT")).toBeLessThan(prompt.indexOf("USER TEXT"));
    expect(seen[0].command).toBe(CODEX_BINARY);
    expect(seen[0].cwd).toBe("/tmp");
    expect(reply.meta).toMatchObject({ model: "gpt-6.1-sol" });
  });

  it("a failed or empty run is a retryable transport error after the attempts, never an empty reply", async () => {
    const sleeps: number[] = [];
    const model = codexCliModel({ cwd: "/tmp", spawn: fakeSpawn(null, 1), attempts: 2, delay: async (ms) => void sleeps.push(ms) });
    await expect(model({ system: "s", prompt: "p" })).rejects.toThrow(/codex.*2 attempts/i);
    expect(sleeps.length).toBe(1);
    const empty = codexCliModel({ cwd: "/tmp", spawn: fakeSpawn("   ", 0), attempts: 1, delay: async () => undefined });
    await expect(empty({ system: "s", prompt: "p" })).rejects.toThrow(/codex/i);
  });
});
