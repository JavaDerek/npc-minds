import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { memoryLog, type LogRecord } from "../../loop/runLog.js";
import { runProblem } from "../../loop/run.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { fixture } from "../../world/__fixtures__/index.js";
import { parseWorld } from "../../world/schema.js";
import { destructibleItems, procedureDecider } from "../procedureEffects.js";
import { createReferee } from "../referee.js";
import { scriptedAttemptCheck } from "../scripted.js";
import type { RefereeModel } from "../transport.js";

beforeAll(() => initializeSchema());

/** Build step 4: the procedure in the loop, behind an option. The old referee stays the default, and never rules when this is on. */
const W = () => parseWorld(fixture("macgyver-1890"));
const LIST = JSON.stringify(["It works", "It snaps", "Nothing comes of it"]);
function model(replies: string[]): RefereeModel {
  let i = 0;
  return async () => {
    if (i >= replies.length) throw new Error(`no scripted reply for call ${i + 1}`);
    return { text: replies[i++], meta: {} };
  };
}
const mapped = (a: string, b: string, c: string) => JSON.stringify([{ id: "o1", change: a }, { id: "o2", change: b }, { id: "o3", change: c }]);
const steps = (log: { records: LogRecord[] }) => log.records.filter((r): r is Extract<LogRecord, { type: "step" }> => r.type === "step");
const unusedReferee = () => createReferee({ transports: [async () => { throw new Error("the old referee must not rule"); }] });

describe("what can be destroyed", () => {
  it("is every item but those the goal names", () => {
    const ids = destructibleItems(W());
    expect(ids).toContain("pop_stick");
    expect(ids).not.toContain("small_object");
  });
});

describe("the procedure in the loop", () => {
  it("a rolled loss destroys the tool, tells the NPC only that, and records the table", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["STEP: I lever the stick against the frame.", "IMPOSSIBLE: no."]);
    const decideStep = procedureDecider({ model: model(["a list", LIST, mapped("nothing", "gone:pop_stick", "nothing"), JSON.stringify([{ id: "b1", percent: 0 }, { id: "b2", percent: 100 }])]), seed: "s" });
    await runProblem({ world: W(), npc, referee: unusedReferee(), log, decideStep });
    const [s] = steps(log);
    expect(s.outcome).toMatchObject({ kind: "gone", item: "pop_stick" });
    expect(s.observation.split("How things stand:")[0]).toMatch(/is gone\.\s*$/);
    expect(s.observation.split("How things stand:")[1]).not.toContain("pop stick");
    expect(s.procedure).toMatchObject({ chosen: "b2", seed: expect.stringContaining("s") });
    expect(npc.seen[1].at(-1)?.content).toContain("is gone.");
  });

  it("a rolled nothing tells the NPC it came to nothing, in fixed words, never the outcome's own", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["STEP: I lever the stick against the frame.", "IMPOSSIBLE: no."]);
    const decideStep = procedureDecider({ model: model(["a list", LIST, mapped("nothing", "nothing", "nothing")]), seed: "s" });
    await runProblem({ world: W(), npc, referee: unusedReferee(), log, decideStep });
    const [s] = steps(log);
    expect(s.outcome.kind).toBe("no-result");
    expect(s.observation).toContain("You try it, and nothing comes of it.");
    expect(s.observation).not.toContain("snaps");
  });

  it("a reply it can't read comes to nothing, never to a guess, and is recorded", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["STEP: I lever the stick against the frame.", "IMPOSSIBLE: no."]);
    const decideStep = procedureDecider({ model: model(["a list", "not a list at all"]), seed: "s" });
    await runProblem({ world: W(), npc, referee: unusedReferee(), log, decideStep });
    const [s] = steps(log);
    expect(s.outcome.kind).toBe("no-result");
    expect(s.procedure).toMatchObject({ refused: expect.stringContaining("unreadable") });
  });

  it("a win goes through the same goal check and whole-attempt check as ever", async () => {
    const log = memoryLog();
    const cited = (prompt: string, answers: Record<string, [string, number, number]>) =>
      JSON.stringify(prompt.split("QUESTIONS:")[1].split("\n").flatMap((l) => (l.startsWith('- id "') ? [l.slice(6, l.indexOf('"', 6))] : [])).map((id) => {
        const [key, from, to] = answers[id] ?? ["none", 1, 1];
        return { questionId: id, answerKey: key, citation: { sourceId: "step", from, to } };
      }));
    const fixed = ["a list", LIST, mapped("intended", "intended", "intended")];
    let i = 0;
    const m: RefereeModel = async ({ prompt }) => {
      if (i < fixed.length) return { text: fixed[i++], meta: {} };
      if (prompt.includes('id "ruling"')) return { text: cited(prompt, { ruling: ["move_to", 2, 2] }), meta: {} };
      return { text: cited(prompt, { target: ["torch", 4, 4], destination: ["you", 2, 2] }), meta: {} };
    };
    const npc = scriptedNpc(["STEP: I take the torch in my hand."]);
    const referee = createReferee({ transports: [async () => []], attemptCheckTransports: [scriptedAttemptCheck(["works", "works"])] });
    const raw = JSON.parse(JSON.stringify(fixture("macgyver-1890"))) as { scene: { id: string }; goal: unknown; items: { id: string; at: string }[] };
    (raw.items.find((i) => i.id === "torch") as { at: string }).at = raw.scene.id;
    raw.goal = { all: [{ item: "torch", at: "you" }] };
    const result = await runProblem({ world: parseWorld(raw), npc, referee, log, decideStep: procedureDecider({ model: m, seed: "s" }) });
    expect(steps(log)[0].outcome).toMatchObject({ kind: "listed", effect: "move_to" });
    expect(log.records.filter((r) => r.type === "infra-error")).toEqual([]);
    expect(result.outcome).toBe("solved");
  });

  it("uses different dice on each step and attempt, the same on a rerun of one seed", async () => {
    const run = async (seed: string) => {
      const log = memoryLog();
      const round = ["a list", LIST, mapped("nothing", "gone:pop_stick", "nothing"), JSON.stringify([{ id: "b1", percent: 50 }, { id: "b2", percent: 50 }])];
      const decideStep = procedureDecider({ model: model([...round, ...round]), seed });
      await runProblem({ world: W(), npc: scriptedNpc(["STEP: I press on.", "ABANDON: no.", "STEP: I press on.", "IMPOSSIBLE: no."]), referee: unusedReferee(), log, decideStep });
      return steps(log).map((s) => (s.procedure as { roll: number }).roll);
    };
    const [a1, a2] = await run("one");
    expect(a1).not.toBe(a2);
    expect(await run("one")).toEqual([a1, a2]);
    expect((await run("two"))[0]).not.toBe(a1);
  });
});

/** Derek, 2026-11-01: with the procedure as referee, code reads the number. A value past its goal counts, no blind review. */
describe("code reads a judged goal's number", () => {
  const gumWorld = () => {
    const raw = JSON.parse(JSON.stringify(fixture("macgyver-1890"))) as { goal: unknown; items: { id: string; properties: Record<string, unknown> }[] };
    (raw.items.find((i) => i.id === "chewing_gum") as { properties: Record<string, unknown> }).properties.sticky = { value: 2, min: 0, max: 10, unit: "points", improvisable: { tiers: [{ key: "minor", cap: 3 }, { key: "moderate", cap: 6 }] } };
    raw.goal = { all: [{ entity: "chewing_gum", property: "sticky", op: ">=", value: 8 }] };
    return parseWorld(raw);
  };
  const noReview = () => {
    throw new Error("the blind review must not run");
  };
  const raise = (tier: string) => model(["a list", LIST, mapped("raise:chewing_gum.sticky", "raise:chewing_gum.sticky", "raise:chewing_gum.sticky"), JSON.stringify({ tier })]);

  it("solves on the number, through the whole-attempt check, with no review", async () => {
    const log = memoryLog();
    const referee = createReferee({ transports: [async () => []], reviewTransports: [noReview], attemptCheckTransports: [scriptedAttemptCheck(["works", "works"])] });
    const result = await runProblem({ world: gumWorld(), npc: scriptedNpc(["STEP: I chew the gum."]), referee, log, decideStep: procedureDecider({ model: raise("moderate"), seed: "s" }) });
    expect(steps(log)[0].goal.holds).toBe(true);
    expect(result.outcome).toBe("solved");
    expect(log.records.some((r) => r.type === "review")).toBe(false);
  });

  it("lets the whole-attempt check still veto an absurd solve", async () => {
    const log = memoryLog();
    const referee = createReferee({ transports: [async () => []], reviewTransports: [noReview], attemptCheckTransports: [scriptedAttemptCheck(["fails", "fails"])] });
    const result = await runProblem({ world: gumWorld(), npc: scriptedNpc(["STEP: I chew the gum.", "IMPOSSIBLE: no."]), referee, log, decideStep: procedureDecider({ model: raise("moderate"), seed: "s" }) });
    expect(result.outcome).not.toBe("solved");
  });

  it("a DONE short of the number ends the attempt with no review", async () => {
    const log = memoryLog();
    const referee = createReferee({ transports: [async () => []], reviewTransports: [noReview] });
    await runProblem({ world: gumWorld(), npc: scriptedNpc(["STEP: I chew the gum.", "DONE: it is sticky.", "IMPOSSIBLE: no."]), referee, log, decideStep: procedureDecider({ model: raise("minor"), seed: "s" }) });
    expect(log.records.some((r) => r.type === "review")).toBe(false);
    expect(log.records.find((r) => r.type === "attempt-end")).toMatchObject({ reason: "declared-done" });
  });
});

/** Design D5: the same act with nothing changed since keeps its result, with no new roll. Code checks the records; a small cited query names the act. */
describe("retries", () => {
  const STEP = "STEP: I press on the frame.";
  const answerRepeat = (prompt: string, key: string) => JSON.stringify([{ questionId: "repeat", answerKey: key, citation: { sourceId: "step", from: 1, to: 1 } }]);
  /** A model that answers the repeat query as told, and otherwise the procedure's fixed round; counts how often the list is asked. */
  function roundModel(round: string[], repeat: string) {
    const counts = { lists: 0, repeats: 0 };
    let i = 0;
    const m: RefereeModel = async ({ prompt }) => {
      if (prompt.includes('id "repeat"')) {
        counts.repeats++;
        return { text: answerRepeat(prompt, repeat), meta: {} };
      }
      const text = round[i++ % round.length];
      if (text === "a list") counts.lists++;
      return { text, meta: {} };
    };
    return { m, counts };
  }
  const NOTHING = ["a list", LIST, mapped("nothing", "nothing", "nothing")];

  it("the same act on unchanged records keeps its result: no new list, no roll, and the NPC is told", async () => {
    const log = memoryLog();
    const { m, counts } = roundModel(NOTHING, "e1");
    const npc = scriptedNpc([STEP, STEP, "IMPOSSIBLE: no."]);
    await runProblem({ world: W(), npc, referee: unusedReferee(), log, decideStep: procedureDecider({ model: m, seed: "s" }) });
    const [, second] = steps(log);
    expect(counts.lists).toBe(1);
    expect(counts.repeats).toBe(1);
    expect(second.procedure).toEqual({ repeatOf: "I press on the frame." });
    expect(second.observation).toContain("You try it again, and it comes to nothing again.");
  });

  it("a different act on unchanged records goes through the procedure as normal", async () => {
    const log = memoryLog();
    const { m, counts } = roundModel(NOTHING, "different");
    await runProblem({ world: W(), npc: scriptedNpc([STEP, "STEP: I try the spoon instead.", "IMPOSSIBLE: no."]), referee: unusedReferee(), log, decideStep: procedureDecider({ model: m, seed: "s" }) });
    expect(counts.lists).toBe(2);
  });

  it("once the records have changed there is nothing to ask: the act rolls again", async () => {
    const log = memoryLog();
    const round = ["a list", LIST, mapped("gone:pop_stick", "gone:pop_stick", "gone:pop_stick")];
    const { m, counts } = roundModel([...round, ...NOTHING], "e1");
    await runProblem({ world: W(), npc: scriptedNpc([STEP, STEP, "IMPOSSIBLE: no."]), referee: unusedReferee(), log, decideStep: procedureDecider({ model: m, seed: "s" }) });
    expect(counts.repeats).toBe(0);
    expect(counts.lists).toBe(2);
  });

  it("forgets at a new attempt, which restores the world", async () => {
    const log = memoryLog();
    const { m, counts } = roundModel(NOTHING, "e1");
    await runProblem({ world: W(), npc: scriptedNpc([STEP, "ABANDON: no.", STEP, "IMPOSSIBLE: no."]), referee: unusedReferee(), log, decideStep: procedureDecider({ model: m, seed: "s" }) });
    expect(counts.repeats).toBe(0);
    expect(counts.lists).toBe(2);
  });

  it("an unreadable answer lets the act through rather than blocking it", async () => {
    const log = memoryLog();
    const { m, counts } = roundModel(NOTHING, "not-a-key");
    await runProblem({ world: W(), npc: scriptedNpc([STEP, STEP, "IMPOSSIBLE: no."]), referee: unusedReferee(), log, decideStep: procedureDecider({ model: m, seed: "s" }) });
    expect(counts.lists).toBe(2);
  });
});

/** Step 5 arm F: the procedure with the blind closing review kept, so a number alone doesn't meet a judged goal. Off unless asked for. */
describe("the procedure with the blind review kept", () => {
  const gumWorld = () => {
    const raw = JSON.parse(JSON.stringify(fixture("macgyver-1890"))) as { goal: unknown; items: { id: string; properties: Record<string, unknown> }[] };
    (raw.items.find((i) => i.id === "chewing_gum") as { properties: Record<string, unknown> }).properties.sticky = { value: 2, min: 0, max: 10, unit: "points", improvisable: { tiers: [{ key: "minor", cap: 3 }, { key: "moderate", cap: 6 }] } };
    raw.goal = { all: [{ entity: "chewing_gum", property: "sticky", op: ">=", value: 8 }] };
    return parseWorld(raw);
  };
  const raise = () => model(["a list", LIST, mapped("raise:chewing_gum.sticky", "raise:chewing_gum.sticky", "raise:chewing_gum.sticky"), JSON.stringify({ tier: "moderate" })]);

  it("a number past the goal doesn't solve it, and DONE goes to the review", async () => {
    const log = memoryLog();
    let reviewed = 0;
    const reviewTransport = async () => {
      reviewed++;
      return [];
    };
    const referee = createReferee({ transports: [async () => []], reviewTransports: [reviewTransport], reviewConfirmTransports: [async () => []] });
    await runProblem({ world: gumWorld(), npc: scriptedNpc(["STEP: I chew the gum.", "DONE: it is sticky.", "IMPOSSIBLE: no."]), referee, log, decideStep: procedureDecider({ model: raise(), seed: "s" }), keepBlindReview: true });
    expect(steps(log)[0].goal.holds).toBe(false);
    expect(reviewed).toBeGreaterThan(0);
    expect(log.records.some((r) => r.type === "review")).toBe(true);
  });
});
