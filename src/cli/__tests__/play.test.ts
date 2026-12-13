import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { parseWorld } from "../../world/schema.js";
import { scriptedNpc } from "../../npc/scripted.js";
import type { RefereeModel } from "../../referee/transport.js";
import { assertSignedOff, parsePlayArgs, playSet } from "../play.js";
import { isHeldOutSet, PROBLEM_SETS } from "../../sets.js";

beforeAll(() => initializeSchema());

/** A referee model that answers every step "flavour", citing the step's first word by range. */
const flavourModel: RefereeModel = async () => ({ text: '[{"questionId":"ruling","answerKey":"flavour","citation":{"sourceId":"step","from":1,"to":1}}]', meta: { cliModels: ["claude-sonnet-5-5"] } });

describe("parsePlayArgs", () => {
  it("reads a set, optional ids and a run directory", () => {
    expect(parsePlayArgs(["tuning", "1890", "1253", "--run-dir", "/tmp/r"], () => "STAMP")).toEqual({ set: "tuning", ids: ["1890", "1253"], runDir: "/tmp/r" });
    expect(parsePlayArgs(["heldout"], () => "STAMP")).toEqual({ set: "heldout", ids: [], runDir: join("runs", "STAMP-heldout") });
    expect(parsePlayArgs(["heldout2", "1001"], () => "STAMP")).toEqual({ set: "heldout2", ids: ["1001"], runDir: join("runs", "STAMP-heldout2") });
    expect(() => parsePlayArgs(["both"], () => "S")).toThrow(/tuning\|heldout\|heldout2/);
  });
});

describe("assertSignedOff -- no held-out play before the owner's audit", () => {
  const rootWith = (signoff?: string) => {
    const root = mkdtempSync(join(tmpdir(), "own-root-"));
    if (signoff !== undefined) {
      mkdirSync(join(root, "docs", "audit"), { recursive: true });
      writeFileSync(join(root, "docs", "audit", "SIGNOFF.md"), signoff);
    }
    return root;
  };

  it("tuning needs no sign-off", () => {
    expect(() => assertSignedOff(rootWith(), "tuning")).not.toThrow();
  });

  it("CLASS: only held-out sets need a sign-off -- every tuning set (tuning2 too) plays without one", () => {
    for (const set of PROBLEM_SETS) {
      if (isHeldOutSet(set)) expect(() => assertSignedOff(rootWith(), set), set).toThrow(/SIGNOFF/);
      else expect(() => assertSignedOff(rootWith(), set), set).not.toThrow();
    }
  });

  it("held-out 1 is refused until docs/audit/SIGNOFF.md exists", () => {
    expect(() => assertSignedOff(rootWith(), "heldout")).toThrow(/SIGNOFF/);
    expect(() => assertSignedOff(rootWith("signed"), "heldout")).not.toThrow();
  });

  it("held-out 2 needs its own section: held-out 1's sign-off does not carry over", () => {
    expect(() => assertSignedOff(rootWith(), "heldout2")).toThrow(/SIGNOFF/);
    expect(() => assertSignedOff(rootWith("# Held-out sign-off\n\nall 24 authorised; heldout2 is mentioned in passing\n"), "heldout2")).toThrow(/## heldout2 sign-off/);
    expect(() => assertSignedOff(rootWith("# Held-out sign-off\n\nold text\n\n## heldout2 sign-off\n\nsix audited\n"), "heldout2")).not.toThrow();
  });
});

describe("playSet -- serial, one jsonl log per problem plus referee exchanges, results in the run directory", () => {
  it("plays each world in turn with the injected NPC and referee model", async () => {
    const runDir = mkdtempSync(join(tmpdir(), "own-run-"));
    const order: string[] = [];
    const npc = scriptedNpc(["IMPOSSIBLE: no.", "STEP: I look.", "IMPOSSIBLE: still no."]);
    const { results } = await playSet({
      worlds: [parseWorld(fixture("macgyver-1890")), parseWorld(fixture("macgyver-1253"))],
      runDir,
      npc,
      refereeModel: async (req) => (order.push("referee"), flavourModel(req)),
      chairs: { npc: "scripted", referee: "scripted" },
      onProblem: (id) => order.push(id),
    });
    expect(results.map((r) => [r.worldId, r.outcome])).toEqual([["macgyver-1890", "gave_up"], ["macgyver-1253", "gave_up"]]);
    expect(order).toEqual(["macgyver-1890", "macgyver-1253", "referee"]);
    expect(readdirSync(runDir).sort()).toEqual(["macgyver-1253.jsonl", "macgyver-1890.jsonl", "results.json"]);
    const lines = readFileSync(join(runDir, "macgyver-1253.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    const exchange = lines.find((l) => l.type === "referee-exchange");
    expect(exchange).toMatchObject({ attempt: 1, step: 1, exchange: { reply: expect.stringContaining("flavour"), error: null } });
    expect(exchange.exchange.system).toContain("sensible, practical person");
    expect(JSON.parse(readFileSync(join(runDir, "results.json"), "utf8")).results).toHaveLength(2);
  });
});

describe("playSet -- retries, logged with their time, and a stop after three infra errors in a row", () => {
  it("retries a failing NPC call, logs each retry, and plays the problem normally once it answers", async () => {
    const runDir = mkdtempSync(join(tmpdir(), "own-run-"));
    let n = 0;
    const npc = async () => {
      if (n++ < 2) throw new TypeError("fetch failed");
      return { text: "IMPOSSIBLE: no.", meta: {} };
    };
    const { results, stopped } = await playSet({ worlds: [parseWorld(fixture("macgyver-1890"))], runDir, npc, refereeModel: flavourModel, chairs: {}, sleep: async () => {} });
    expect(stopped).toBeNull();
    expect(results[0]).toMatchObject({ outcome: "gave_up", steps: 0 });
    const lines = readFileSync(join(runDir, "macgyver-1890.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    const retries = lines.filter((l) => l.type === "transport-retry");
    expect(retries.map((r) => [r.chair, r.attempt, r.error, r.waitMs])).toEqual([["npc", 1, "TypeError: fetch failed", 10000], ["npc", 2, "TypeError: fetch failed", 20000]]);
    expect(retries[0].at).toMatch(/Z$/);
  });

  it("stops the whole run after three problems in a row hit infra-error, before playing a fourth", async () => {
    const runDir = mkdtempSync(join(tmpdir(), "own-run-"));
    const played: string[] = [];
    const npc = async () => {
      throw new TypeError("fetch failed");
    };
    const worlds = ["macgyver-1890", "macgyver-1253", "macgyver-1890", "macgyver-1253"].map((n, i) => ({ ...parseWorld(fixture(n as "macgyver-1890")), id: `w${i}` }));
    const { results, stopped } = await playSet({ worlds, runDir, npc, refereeModel: flavourModel, chairs: {}, sleep: async () => {}, onProblem: (id) => played.push(id) });
    expect(played).toEqual(["w0", "w1", "w2"]);
    expect(results.map((r) => r.outcome)).toEqual(["infra-error", "infra-error", "infra-error"]);
    expect(stopped).toMatch(/3 problems in a row/);
    expect(JSON.parse(readFileSync(join(runDir, "results.json"), "utf8")).stopped).toBe(stopped);
  });
});

describe("H: a hung chair call in a live run", () => {
  it("times out, retries, and the problem plays on", async () => {
    const runDir = mkdtempSync(join(tmpdir(), "own-run-"));
    let n = 0;
    const npc = () => (n++ === 0 ? new Promise<{ text: string; meta: Record<string, unknown> }>(() => {}) : Promise.resolve({ text: "IMPOSSIBLE: no.", meta: {} }));
    const { results } = await playSet({ worlds: [parseWorld(fixture("macgyver-1890"))], runDir, npc, refereeModel: flavourModel, chairs: {}, sleep: async () => {}, timeouts: { npc: 20, referee: 20 } });
    expect(results[0].outcome).toBe("gave_up");
    const lines = readFileSync(join(runDir, "macgyver-1890.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    expect(lines.find((l) => l.type === "transport-retry")).toMatchObject({ chair: "npc", error: "TransportError: npc call timed out after 20 ms" });
  });
});

describe("GUARD: playSet wires the whole-attempt check chair (a solve is vetoed when the attempt would not work)", () => {
  it("the goal holds in state, the check answers fails twice: not solved, and the check is in the log", async () => {
    const runDir = mkdtempSync(join(tmpdir(), "own-run-"));
    const r = (q: string, k: string, src = "step") => `{"questionId":"${q}","answerKey":"${k}","citation":{"sourceId":"${src}","from":1,"to":1}}`;
    const model: RefereeModel = async ({ prompt }) =>
      prompt.includes('id "attempt"')
        ? { text: `[${r("attempt", "fails", "attempt")}]`, meta: { cliModels: ["claude-sonnet-5-5"] } }
        : { text: `[${[r("ruling", "move_to"), r("target", "small_object"), r("destination", "you"), r("instrument", "screwdriver")].join(",")}]`, meta: { cliModels: ["claude-sonnet-5-5"] } };
    const npc = scriptedNpc(["STEP: I lift the small object out with the screwdriver.", "IMPOSSIBLE: stop."]);
    const { results } = await playSet({ worlds: [parseWorld(fixture("macgyver-1890"))], runDir, npc, refereeModel: model, chairs: {}, sleep: async () => {} });
    const lines = readFileSync(join(runDir, "macgyver-1890.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    expect(lines.find((l) => l.type === "step")?.goal.holds).toBe(true);
    expect(lines.find((l) => l.type === "attempt-check")).toMatchObject({ votes: ["fails", "fails"], works: false });
    expect(results[0].outcome).not.toBe("solved");
  });
});

describe("GUARD: whole-attempt judgements run under the whole-attempt system prompt, steps under the step one", () => {
  it("the step's exchange carries REFEREE_SYSTEM; the closing review's and the check's carry WHOLE_ATTEMPT_SYSTEM", async () => {
    const { REFEREE_SYSTEM, WHOLE_ATTEMPT_SYSTEM } = await import("../../referee/prompt.js");
    const runDir = mkdtempSync(join(tmpdir(), "own-run-"));
    const r = (q: string, k: string, src = "step") => `{"questionId":"${q}","answerKey":"${k}","citation":{"sourceId":"${src}","from":1,"to":1}}`;
    const model: RefereeModel = async ({ prompt }) =>
      prompt.includes('id "attempt"')
        ? { text: `[${r("attempt", "works", "attempt")}]`, meta: { cliModels: ["claude-sonnet-5-5"] } }
        : { text: `[${[r("ruling", "move_to"), r("target", "small_object"), r("destination", "you"), r("instrument", "screwdriver")].join(",")}]`, meta: { cliModels: ["claude-sonnet-5-5"] } };
    const npc = scriptedNpc(["STEP: I lift the small object out with the screwdriver.", "IMPOSSIBLE: stop."]);
    await playSet({ worlds: [parseWorld(fixture("macgyver-1890"))], runDir, npc, refereeModel: model, chairs: {}, sleep: async () => {} });
    const ex = readFileSync(join(runDir, "macgyver-1890.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((l) => l.type === "referee-exchange");
    const step = ex.find((e) => !e.exchange.prompt.includes("This attempt is over."));
    const whole = ex.filter((e) => e.exchange.prompt.includes("This attempt is over."));
    expect(step.exchange.system).toBe(REFEREE_SYSTEM);
    expect(whole.length).toBeGreaterThan(0);
    for (const w of whole) expect(w.exchange.system).toBe(WHOLE_ATTEMPT_SYSTEM);
  });
});
