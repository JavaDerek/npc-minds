import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { parseWorld } from "../../world/schema.js";
import { createReferee } from "../../referee/referee.js";
import { scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { jsonlFileLog, memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());

const W1890 = () => parseWorld(fixture("macgyver-1890"));
const W1253 = () => parseWorld(fixture("macgyver-1253"));

const CHEW = "STEP: I chew the stale gum until it is soft and sticky.";
const PRESS = "STEP: I press the softened gum onto the tip of the screwdriver.";
const FISH = "STEP: I slide the screwdriver down through the gap and press the gum against the object so it sticks.";
const R_CHEW: ScriptedRuling = { ruling: "improvise", target: "chewing_gum", property: "sticky", tier: "moderate", direction: "raise", cite: "chew the stale gum" };
const R_PRESS: ScriptedRuling = { ruling: "attach", target: "chewing_gum", destination: "screwdriver", cite: "press the softened gum onto the tip of the screwdriver" };
const R_FISH: ScriptedRuling = { ruling: "attach", target: "small_object", destination: "chewing_gum", instrument: "screwdriver", cite: "press the gum against the object" };

function referee(script: ScriptedRuling[], confirms: ("yes" | "no")[] = []) {
  return createReferee({ transports: [scriptedRefereeTransport(script)], confirmTransports: [scriptedConfirm(confirms)] });
}

const steps = (log: LogRecord[]) => log.filter((r) => r.type === "step") as Extract<LogRecord, { type: "step" }>[];

describe("runProblem -- the loop end to end, scripted NPC and scripted referee", () => {
  it("solves the retrieval world in attempt 1 with a scripted correct solution", async () => {
    const log = memoryLog();
    const npc = scriptedNpc([`PLAN: Make the gum sticky, put it on the screwdriver, and fish the object out.\n${CHEW}`, PRESS, FISH]);
    const result = await runProblem({ world: W1890(), npc, referee: referee([R_CHEW, R_PRESS, R_FISH]), log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, attemptsUsed: 1, steps: 3 });
    const s = steps(log.records);
    expect(s.map((r) => r.resolution.mechanic)).toEqual(["improvised_ruling", "attach", "attach"]);
    expect(s[2].goal.holds).toBe(true);
    expect(s[0].observation).toContain("What happened: The piece of chewing gum is sticky.");
  });

  it("solves in attempt 2 after a scripted wrong attempt, from a world put back as it was", async () => {
    const log = memoryLog();
    const npc = scriptedNpc([
      `PLAN: Use the pop stick.\n${CHEW}`,
      "STEP: I use the pop stick to flick the object up out of the springs.",
      "ABANDON: the pop stick is too short.",
      `PLAN: Gum on the screwdriver.\n${PRESS}`,
      FISH,
    ]);
    const wrong: ScriptedRuling = { ruling: "move_to", target: "small_object", destination: "you", instrument: "pop_stick", cite: "flick the object up out of the springs" };
    const result = await runProblem({ world: W1890(), npc, referee: referee([R_CHEW, wrong, R_PRESS, R_FISH]), log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 2, attemptsUsed: 2 });
    const s = steps(log.records);
    expect(s[1].outcome).toMatchObject({ kind: "refused", code: "out-of-reach" });
    expect(s[1].observation).toContain("It fails: the small object is in the bed springs, 20 cm beyond your reach, and the pop stick reaches 11 cm.");
    // attempt 2 starts from the world as authored: the gum chewed in attempt 1 is stale again.
    const starts = log.records.filter((r) => r.type === "attempt-start") as Extract<LogRecord, { type: "attempt-start" }>[];
    expect(starts[1].state.items.find((i) => i.id === "chewing_gum")?.props.sticky).toBe(0);
    expect(starts[0].gameId).not.toBe(starts[1].gameId);
    // the NPC was told the attempt ended and how the earlier one went, compactly
    const opening = npc.seen[3].find((m) => m.role === "user")?.content ?? "";
    expect(opening).toContain("Attempt 2 of 4");
    expect(opening).toContain("I use the pop stick to flick the object up out of the springs.");
  });

  it("ends when the NPC declares the problem impossible, with no referee call", async () => {
    const log = memoryLog();
    const result = await runProblem({ world: W1890(), npc: scriptedNpc(["IMPOSSIBLE: nothing here can reach it."]), referee: referee([]), log });
    expect(result).toMatchObject({ outcome: "gave_up", solvedAtAttempt: null, attemptsUsed: 1, steps: 0 });
    expect(log.records.at(-1)).toMatchObject({ type: "run-end", outcome: "gave_up" });
  });

  it("never crashes a turn on an undeclared improvise, a raw reader rung that throws (the engine ladder falls to its safe default) or a malformed reply, and spends the budget", async () => {
    const log = memoryLog();
    const npc = scriptedNpc([
      "STEP: I file the screwdriver shorter.",
      "I am thinking about it.",
      "STEP: I look at the springs.",
      "DONE: that should do it.",
      ...Array.from({ length: 3 }, () => "DONE: done."),
    ]);
    const notImprovisable: ScriptedRuling = { ruling: "improvise", target: "screwdriver", property: "length", tier: "moderate", direction: "lower", cite: "file the screwdriver shorter" };
    const dead = async () => {
      throw new Error("referee down");
    };
    let call = 0;
    const transport = scriptedRefereeTransport([notImprovisable]);
    const ref = createReferee({ transports: [async (req) => (call++ === 0 ? transport(req) : dead())] });
    const result = await runProblem({ world: W1890(), npc, referee: ref, log });
    expect(result).toMatchObject({ outcome: "exhausted", solvedAtAttempt: null, attemptsUsed: 4 });
    const s = steps(log.records);
    // G2: an improvise on a value the world never declared improvisable happens and changes nothing; it
    // is no longer proposed to the engine to be refused (the engine-refusal path is pinned in g2.test.ts).
    expect(s[0].outcome).toEqual({ kind: "flavour" });
    expect(s[0].resolution.error).toBeNull();
    expect(s[1].ruling.defaulted).toContain("ruling");
    expect(s[1].outcome).toEqual({ kind: "flavour" });
    expect(log.records.some((r) => r.type === "npc-turn" && r.parsed.kind === "malformed")).toBe(true);
  });

  it("ends an attempt at its step budget", async () => {
    const log = memoryLog();
    const npc = scriptedNpc([...Array.from({ length: 3 }, () => "STEP: I look."), "IMPOSSIBLE: no."]);
    const result = await runProblem({ world: W1890(), npc, referee: referee(Array.from({ length: 3 }, () => ({ ruling: "flavour" }))), log, maxStepsPerAttempt: 3 });
    expect(result.outcome).toBe("gave_up");
    expect(log.records.find((r) => r.type === "attempt-end")).toMatchObject({ reason: "step-budget" });
  });

  // Judged goals (2026-10-17): the step rulings still move the leak -- an unconfirmed major ruled a tier down, a
  // confirmed one carried to the engine -- but the leak reaching 0 no longer solves by itself; DONE's closing
  // review settles the judged clause, with its own separate confirmation.
  it("fixes the vase through improvised rulings: an unconfirmed major is ruled one tier down, then a second step finishes it, and the review settles it", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["PLAN: Plug and seal.\nSTEP: I press the clay piece firmly into the leak with the spoon.", "STEP: I drip melted candle wax over the clay to seal it.", "DONE: sealed."]);
    const major: ScriptedRuling = { ruling: "improvise", target: "vase", property: "leak", tier: "major", direction: "lower", cite: "press the clay piece firmly into the leak" };
    const moderate: ScriptedRuling = { ruling: "improvise", target: "vase", property: "leak", tier: "moderate", direction: "lower", cite: "drip melted candle wax over the clay to seal it" };
    const r = createReferee({ transports: [scriptedRefereeTransport([major, moderate])], confirmTransports: [scriptedConfirm(["no", "yes"])], reviewTransports: [scriptedReview([{ "vase.leak": "achieved" }], "the ceramic vase")] });
    const result = await runProblem({ world: W1253(), npc, referee: r, log });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 2 });
    const s = steps(log.records);
    expect(s[0].resolution.parameters).toMatchObject({ targets: [{ tier: "moderate", amount: -5 }] });
    expect(s[0].confirmation).toMatchObject({ confirmed: false });
    expect(s[0].observation).toContain("The ceramic vase's leak goes down."); // judged: a direction, never a reading
    expect(s[1].goal.holds).toBe(false); // leak 0, not yet settled
    expect(log.records.find((x) => x.type === "attempt-end")).toMatchObject({ reason: "solved-at-review" });
  });

  it("lands a confirmed major in one step, carrying the confirmation reference to the engine; the review settles it", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["STEP: I plug the leak with clay and seal it over with candle wax.", "DONE: sealed."]);
    const major: ScriptedRuling = { ruling: "improvise", target: "vase", property: "leak", tier: "major", direction: "lower" };
    const r = createReferee({ transports: [scriptedRefereeTransport([major])], confirmTransports: [scriptedConfirm(["yes", "yes"])], reviewTransports: [scriptedReview([{ "vase.leak": "achieved" }], "the ceramic vase")] });
    const result = await runProblem({ world: W1253(), npc, referee: r, log });
    expect(result.outcome).toBe("solved");
    const s = steps(log.records)[0];
    expect(s.resolution.parameters).toMatchObject({ targets: [{ tier: "major", amount: -10 }], confirmation: s.confirmation?.reference });
  });
});

describe("the run log -- one JSON line per record: every prompt, reply, ruling, resolution and state snapshot", () => {
  it("writes a parseable jsonl file covering the whole run", async () => {
    const path = join(mkdtempSync(join(tmpdir(), "own-log-")), "run.jsonl");
    const npc = scriptedNpc([`PLAN: p\n${CHEW}`, PRESS, FISH]);
    await runProblem({ world: W1890(), npc, referee: referee([R_CHEW, R_PRESS, R_FISH]), log: jsonlFileLog(path) });
    const lines = readFileSync(path, "utf8").trim().split("\n").map((l) => JSON.parse(l) as LogRecord);
    expect(lines.map((l) => l.type)).toEqual(["run-start", "attempt-start", "npc-turn", "step", "npc-turn", "step", "npc-turn", "step", "attempt-end", "run-end"]);
    const start = lines[0] as Extract<LogRecord, { type: "run-start" }>;
    expect(start).toMatchObject({ worldId: "macgyver-1890", maxAttempts: 4 });
    expect(start.refereeSystem).toContain("sensible, practical person");
    const turn = lines[2] as Extract<LogRecord, { type: "npc-turn" }>;
    expect(turn.messages[0].role).toBe("system");
    expect(turn.reply).toContain("PLAN: p");
    const step = lines[3] as Extract<LogRecord, { type: "step" }>;
    expect(step.refereePrompt).toContain('source "step":');
    expect(step.ruling).toMatchObject({ ruling: "improvise", citations: { ruling: "chew the stale gum" } });
    expect(step.resolution).toMatchObject({ mechanic: "improvised_ruling", eventId: expect.any(String) });
    expect(step.stateAfter.items.find((i) => i.id === "chewing_gum")?.props.sticky).toBe(1);
  });
});
