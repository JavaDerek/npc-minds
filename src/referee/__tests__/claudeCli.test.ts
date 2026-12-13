import { EventEmitter } from "node:events";
import { describe, expect, it } from "vitest";
import { claudeCliModel, REFEREE_MODEL_ID, type SpawnFn } from "../claudeCli.js";

/** A fake `claude` child: never spawns anything. */
function fakeSpawn(replies: string[]) {
  const calls: { command: string; args: string[]; cwd: string; env: NodeJS.ProcessEnv }[] = [];
  const spawn: SpawnFn = (command, args, options) => {
    calls.push({ command, args, cwd: options.cwd, env: options.env });
    const child = new EventEmitter() as EventEmitter & { stdout: EventEmitter; stderr: EventEmitter; kill: () => boolean };
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = () => true;
    const reply = replies.shift() ?? "";
    setImmediate(() => {
      child.stdout.emit("data", Buffer.from(reply));
      child.emit("close", 0);
    });
    return child;
  };
  return { spawn, calls };
}

const ok = (result: string, models = [REFEREE_MODEL_ID]) => JSON.stringify({ is_error: false, result, modelUsage: Object.fromEntries(models.map((m) => [m, {}])) });

describe("claudeCliModel -- the keyless claude CLI, pinned by id (never exercised live here)", () => {
  it("pins claude-sonnet-5-5", () => {
    expect(REFEREE_MODEL_ID).toBe("claude-sonnet-5-5");
  });

  it("invokes the CLI exactly as the screen did, with metered keys deleted from the child env", async () => {
    const { spawn, calls } = fakeSpawn([ok("[]")]);
    const model = claudeCliModel({ spawn, cwd: "/tmp/empty", env: { PATH: "/bin", ANTHROPIC_API_KEY: "k", ANTHROPIC_AUTH_TOKEN: "t", OPENAI_API_KEY: "o" }, delay: async () => {} });
    const reply = await model({ system: "SYS", prompt: "PROMPT" });
    expect(reply.text).toBe("[]");
    expect(calls[0].command).toBe("claude");
    expect(calls[0].args).toEqual(["-p", "--model", "claude-sonnet-5-5", "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--output-format", "json", "--system-prompt", "SYS", "PROMPT"]);
    expect(calls[0].cwd).toBe("/tmp/empty");
    expect(calls[0].env).toEqual({ PATH: "/bin" });
    expect(reply.meta.cliModels).toEqual(["claude-sonnet-5-5"]);
  });

  it("retries an error reply, then fails loudly", async () => {
    const { spawn, calls } = fakeSpawn([JSON.stringify({ is_error: true }), "not json", ok("[1]")]);
    const reply = await claudeCliModel({ spawn, cwd: "/tmp/e", env: {}, delay: async () => {} })({ system: "s", prompt: "p" });
    expect(reply.text).toBe("[1]");
    expect(calls).toHaveLength(3);
    const failing = fakeSpawn(["x", "x", "x"]);
    await expect(claudeCliModel({ spawn: failing.spawn, cwd: "/tmp/e", env: {}, delay: async () => {}, attempts: 3 })({ system: "s", prompt: "p" })).rejects.toThrow(/claude CLI/);
  });

  it("refuses a reply the CLI says came from a different model than the pin", async () => {
    const { spawn } = fakeSpawn([ok("[]", ["claude-opus-5"])]);
    await expect(claudeCliModel({ spawn, cwd: "/tmp/e", env: {}, delay: async () => {}, attempts: 1 })({ system: "s", prompt: "p" })).rejects.toThrow(/pinned/);
  });
});

describe("claudeCliModel errors are transport errors", () => {
  it("makes a crash or unusable output retryable, and a pin mismatch not", async () => {
    const { TransportError } = await import("../../infra/retry.js");
    const crash = fakeSpawn(["garbage"]);
    const e1 = await claudeCliModel({ spawn: crash.spawn, cwd: "/tmp/e", env: {}, delay: async () => {}, attempts: 1 })({ system: "s", prompt: "p" }).catch((e: unknown) => e);
    expect(e1).toBeInstanceOf(TransportError);
    expect((e1 as InstanceType<typeof TransportError>).retryable).toBe(true);
    const wrong = fakeSpawn([ok("[]", ["claude-opus-5"])]);
    const e2 = await claudeCliModel({ spawn: wrong.spawn, cwd: "/tmp/e", env: {}, delay: async () => {}, attempts: 1 })({ system: "s", prompt: "p" }).catch((e: unknown) => e);
    expect((e2 as InstanceType<typeof TransportError>).retryable).toBe(false);
  });
});
