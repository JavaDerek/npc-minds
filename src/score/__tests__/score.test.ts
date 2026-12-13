import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { parseWorld } from "../../world/schema.js";
import { createReferee } from "../../referee/referee.js";
import { scriptedRefereeTransport, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../../loop/run.js";
import { memoryLog, type LogRecord } from "../../loop/runLog.js";
import { compareWithProse, layerOf, readProseBaseline, scoreProblem, scoreSet } from "../score.js";

beforeAll(() => initializeSchema());

const WRONG = "STEP: I use the pop stick to flick the object up out of the springs.";
const R_WRONG: ScriptedRuling = { ruling: "move_to", target: "small_object", destination: "you", instrument: "pop_stick", cite: "flick the object up" };
const R_PRESS: ScriptedRuling = { ruling: "attach", target: "chewing_gum", destination: "screwdriver" };
const R_FISH: ScriptedRuling = { ruling: "attach", target: "small_object", destination: "chewing_gum", instrument: "screwdriver" };

async function play(npcReplies: string[], rulings: ScriptedRuling[], maxAttempts = 4, world: "macgyver-1890" | "macgyver-1253" = "macgyver-1890"): Promise<LogRecord[]> {
  const log = memoryLog();
  await runProblem({ world: parseWorld(fixture(world)), npc: scriptedNpc(npcReplies), referee: createReferee({ transports: [scriptedRefereeTransport(rulings)] }), log, maxAttempts });
  return log.records;
}

describe("layerOf -- a refusal code's suggested layer (DESIGN §6), for a person to confirm", () => {
  it("files the world's own numbers and flags under world authoring, a thin ruling under the referee, a repeat under the NPC", () => {
    expect(layerOf("out-of-reach")).toBe("world-authoring");
    expect(layerOf("not-bendable")).toBe("world-authoring");
    expect(layerOf("engine-refused")).toBe("world-authoring");
    expect(layerOf("missing-slot")).toBe("referee");
    expect(layerOf("already-joined")).toBe("npc");
    expect(layerOf("too-many-pieces")).toBe("effect-vocabulary");
  });
});

describe("scoreProblem", () => {
  it("scores a solve at attempt 2 with the refused step that came before it", async () => {
    const s = scoreProblem(await play([WRONG, "ABANDON: short.", "STEP: I press the gum onto the screwdriver.", "STEP: I fish the object out with it."], [R_WRONG, R_PRESS, R_FISH]));
    expect(s).toMatchObject({ problemId: "1890", outcome: "solved", solvedAtAttempt: 2, impossibleDeclared: false, refusedSteps: 1, lastBlocker: null });
    expect(s.refusals[0]).toMatchObject({ attempt: 1, step: 1, code: "out-of-reach", layer: "world-authoring" });
  });

  it("names the engine refusal that was the last blocker of an unsolved problem", async () => {
    const s = scoreProblem(await play([WRONG, "ABANDON: short."], [R_WRONG], 1));
    expect(s).toMatchObject({ outcome: "exhausted", solvedAtAttempt: null, lastBlocker: { code: "out-of-reach", layer: "world-authoring" } });
  });

  it("records an IMPOSSIBLE declaration", async () => {
    expect(scoreProblem(await play(["IMPOSSIBLE: no."], []))).toMatchObject({ outcome: "gave_up", impossibleDeclared: true, lastBlocker: null });
  });
});

describe("scoreSet and the prose comparison (D4)", () => {
  it("counts solved by 1 / 2 / 4, IMPOSSIBLE, refused steps, and problems the engine refused that prose solved", async () => {
    const solved2 = scoreProblem(await play([WRONG, "ABANDON: x", "STEP: a", "STEP: b"], [R_WRONG, R_PRESS, R_FISH]));
    const blocked = scoreProblem(await play([WRONG, "ABANDON: x"], [R_WRONG], 1));
    const vase = scoreProblem(await play(["IMPOSSIBLE: no."], [], 4, "macgyver-1253"));
    const set = scoreSet([solved2, blocked, vase]);
    expect(set).toMatchObject({ n: 3, solvedBy: { 1: 0, 2: 1, 4: 1 }, impossible: 1, refusedSteps: 2, problemsWithRefusal: 2, lastBlockerRefusals: [{ problemId: "1890", code: "out-of-reach", layer: "world-authoring" }] });

    const dir = mkdtempSync(join(tmpdir(), "own-prose-"));
    const path = join(dir, "runs.jsonl");
    writeFileSync(
      path,
      [
        { model: "ollama:gemma4:31b", id: "1890", outcome: "solved", attempts: 1 },
        { model: "ollama:gemma4:31b", id: "1253", outcome: "solved", attempts: 2 },
        { model: "claude-opus-5", id: "1890", outcome: "solved", attempts: 1 },
      ]
        .map((r) => JSON.stringify(r))
        .join("\n") + "\n"
    );
    const baseline = readProseBaseline(path, "ollama:gemma4:31b");
    expect(baseline.get("1890")).toEqual({ outcome: "solved", attempts: 1 });
    const cmp = compareWithProse([blocked, vase], baseline);
    expect(cmp.rows).toEqual([
      { problemId: "1890", prose: "solved@1", engine: "exhausted", engineRefusedProseAccepted: true, lastBlocker: { attempt: 1, step: 1, code: "out-of-reach", layer: "world-authoring" } },
      { problemId: "1253", prose: "solved@2", engine: "gave_up", engineRefusedProseAccepted: false, lastBlocker: null },
    ]);
    expect(cmp.engineRefusedProseAccepted).toBe(1);
    expect(cmp.d4Max).toBe(2);
  });
});

describe("scoreRunDir", () => {
  it("scores every problem log in a run directory, ignoring results.json", async () => {
    const { scoreRunDir } = await import("../score.js");
    const dir = mkdtempSync(join(tmpdir(), "own-score-"));
    const recs = await play(["IMPOSSIBLE: no."], []);
    writeFileSync(join(dir, "macgyver-1890.jsonl"), recs.map((r) => JSON.stringify(r)).join("\n") + "\n");
    writeFileSync(join(dir, "results.json"), "{}");
    expect(scoreRunDir(dir).map((p) => p.problemId)).toEqual(["1890"]);
  });
});

describe("infra-error problems are excluded from every rate and reported apart", () => {
  it("leaves them out of n, the solve rates and the prose comparison", async () => {
    const solved = scoreProblem(await play([WRONG, "ABANDON: x", "STEP: a", "STEP: b"], [R_WRONG, R_PRESS, R_FISH]));
    const log = memoryLog();
    await runProblem({ world: parseWorld(fixture("macgyver-1253")), npc: scriptedNpc([]), referee: createReferee({ transports: [] }), log });
    const infra = scoreProblem(log.records);
    expect(infra.outcome).toBe("infra-error");
    const set = scoreSet([solved, infra]);
    expect(set).toMatchObject({ n: 1, solvedBy: { 4: 1 }, infraErrors: ["1253"] });
    const cmp = compareWithProse([solved, infra], new Map([["1253", { outcome: "solved", attempts: 1 }]]));
    expect(cmp.rows.map((r) => r.problemId)).toEqual(["1890"]);
    expect(cmp.infraErrors).toEqual(["1253"]);
  });
});
