import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest } from "run-dmcp";
import { readPrecedents } from "../../referee/precedent.js";
import { fixture } from "../../world/__fixtures__/index.js";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { parseWorld, type World } from "../../world/schema.js";
import { COMPANION_ID } from "../../world/load.js";
import { createReferee, type Referee } from "../../referee/referee.js";
import { scriptedAttemptCheck, scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../../loop/run.js";
import { runTogether, type HumanTurn } from "../../loop/together.js";
import { memoryLog, snapshot, type LogRecord } from "../../loop/runLog.js";
import { wireReferee } from "../../cli/play.js";
import { InfraError } from "../../infra/retry.js";
import { extractRestore, ruleInputOf, reviewInputOf } from "../extract.js";
import { restore, RestoreMismatch } from "../restore.js";
import { promptSha256, type AttemptCheckCase, type RefereeCase, type ReviewCase, type RuleCase } from "../cases.js";
import { runCase, runSet, type CaseResult } from "../score.js";
import { summarise, pairAgreement, modalShare, predictionStatus, type Prediction } from "../summary.js";
import { renderReport } from "../report.js";

beforeAll(() => initializeSchema());

/**
 * B0 (docs/PLAN-2026-10-31-REFEREE-AND-ARCHIVE.md): a referee set built from LOGGED rulings, scored by calling the
 * referee exactly as the loop does. These tests hold the instrument to that: a case restored from a log must give the
 * referee byte-for-byte the prompt the logged ruling saw, and the scorer must go through referee.rule + applyRuling,
 * judgeWholeAttempt and reviewFinished -- the loop's own functions -- never a copy.
 */
const W1890 = () => parseWorld(fixture("macgyver-1890"));
const CHEW = "I chew the stale gum until it is soft and sticky.";
const PRESS = "I press the softened gum onto the tip of the screwdriver.";
const FISH = "I slide the screwdriver down through the gap and press the gum against the object so it sticks.";
const FLICK = "I use the pop stick to flick the object up out of the springs.";
const R_CHEW: ScriptedRuling = { ruling: "improvise", target: "chewing_gum", property: "sticky", tier: "moderate", direction: "raise", cite: "chew the stale gum" };
const R_PRESS: ScriptedRuling = { ruling: "attach", target: "chewing_gum", destination: "screwdriver", cite: "press the softened gum onto the tip of the screwdriver" };
const R_FISH: ScriptedRuling = { ruling: "attach", target: "small_object", destination: "chewing_gum", instrument: "screwdriver", cite: "press the gum against the object" };
const R_FLICK: ScriptedRuling = { ruling: "move_to", target: "small_object", destination: "you", instrument: "pop_stick", cite: "flick the object up out of the springs" };

/** A referee whose rule() only records the prompt it would send (every question takes its safe default). */
function promptOnly(): { referee: Referee; seen: ReadRequest[] } {
  const seen: ReadRequest[] = [];
  return { referee: createReferee({ transports: [async (req) => (seen.push(req), [])] }), seen };
}

async function playedLog() {
  const log = memoryLog();
  const npc = scriptedNpc([`PLAN: Gum first.\nSTEP: ${CHEW}`, `STEP: ${FLICK}`, "ABANDON: too short.", `PLAN: Gum on the screwdriver.\nSTEP: ${CHEW}`, `STEP: ${PRESS}`, `STEP: ${FISH}`]);
  const referee = createReferee({ transports: [scriptedRefereeTransport([R_CHEW, R_FLICK, R_CHEW, R_PRESS, R_FISH])], confirmTransports: [scriptedConfirm(["yes", "yes", "yes", "yes"])] });
  const result = await runProblem({ world: W1890(), npc, referee, log });
  expect(result.outcome).toBe("solved");
  return log.records;
}

const indexesOf = (records: LogRecord[], type: LogRecord["type"]) => records.flatMap((r, i) => (r.type === type ? [i] : []));

describe("extract + restore: a logged ruling's exact input, rebuilt from the log", () => {
  it("restores the state before every step of a run (across attempts, after a refused step) and gives the referee the logged prompt byte for byte", async () => {
    const records = await playedLog();
    const world = W1890();
    const steps = indexesOf(records, "step");
    expect(steps.length).toBe(5);
    for (const i of steps) {
      const rec = records[i] as Extract<LogRecord, { type: "step" }>;
      const { replay, expected } = extractRestore(records, i);
      const restored = await restore(world, replay, expected);
      expect(snapshot(restored.state)).toEqual(expected);
      const { plan, step } = ruleInputOf(records, i);
      expect(step).toBe(rec.intent);
      const { referee } = promptOnly();
      const ruling = await referee.rule({ problem: world.source.problemText, plan, step, state: restored.state, improvisableValues: [] });
      // improvisableValues is part of the input: the loop passes the world's own list.
      const { improvisableValues } = await import("../../referee/referee.js");
      // B2: so are the earlier rulings, read back from the replayed timeline.
      const ruled = await referee.rule({ problem: world.source.problemText, plan, step, state: restored.state, precedents: readPrecedents(restored.loaded), improvisableValues: improvisableValues(world) });
      expect(ruled.prompt).toBe(rec.refereePrompt);
      expect(promptSha256(ruled.prompt)).toBe(promptSha256(rec.refereePrompt));
      expect(ruling.prompt.length).toBeGreaterThan(0);
    }
  });

  it("refuses a restore whose replayed state does not match the logged one", async () => {
    const records = await playedLog();
    const i = indexesOf(records, "step")[1];
    const { replay, expected } = extractRestore(records, i);
    const wrong = { ...expected, t: expected.t + 99 };
    await expect(restore(W1890(), replay, wrong)).rejects.toBeInstanceOf(RestoreMismatch);
  });

  it("restores a together-mode companion act (plan empty, as the loop rules it) and the NPC step after it", async () => {
    const log = memoryLog();
    const turns: HumanTurn[] = [{ kind: "act", text: CHEW }, { kind: "end" }];
    const human = async () => turns.shift() ?? ({ kind: "end" } as const);
    const npc = scriptedNpc([`PLAN: Gum on the screwdriver.\nSTEP: ${PRESS}`]);
    const referee = createReferee({ transports: [scriptedRefereeTransport([R_CHEW, R_PRESS])], confirmTransports: [scriptedConfirm(["yes", "yes"])] });
    await runTogether({ world: W1890(), npc, referee, human, log });
    const records = log.records;
    const acts = records.flatMap((r, i) => (r.type === "human-turn" && r.kind === "act" ? [i] : []));
    const npcSteps = indexesOf(records, "step");
    expect(acts.length).toBe(1);
    expect(npcSteps.length).toBe(1);
    for (const i of [...acts, ...npcSteps]) {
      const rec = records[i] as { refereePrompt?: string };
      // B1: a together log since 2026-10-31 records the companion's body, and the restore rebuilds it.
      const rest = extractRestore(records, i);
      expect(rest.companion).toBe(true);
      const restored = await restore(W1890(), rest.replay, rest.expected, { companion: rest.companion });
      const { plan, step, actor } = ruleInputOf(records, i);
      if (i === acts[0]) {
        expect(plan).toBe("");
        expect(step).toBe(CHEW);
        expect(actor).toBe(COMPANION_ID);
      } else {
        expect(actor).toBeUndefined();
      }
      const { improvisableValues } = await import("../../referee/referee.js");
      const ruled = await promptOnly().referee.rule({ problem: W1890().source.problemText, plan, step, state: restored.state, actor, precedents: readPrecedents(restored.loaded), improvisableValues: improvisableValues(W1890()) });
      expect(ruled.prompt).toBe(rec.refereePrompt);
    }
  });

  it("restores the state a closing review saw, with the plan, account and acts it was given", async () => {
    const world = replayWorld("2026-10-18-tuning-10", "652");
    const RULE: ScriptedRuling = { ruling: "improvise", target: "window", instrument: "butter_knife", property: "opening", tier: "major", direction: "raise", cite: "slide the window open." };
    const referee = createReferee({
      transports: [scriptedRefereeTransport([RULE])],
      confirmTransports: [scriptedConfirm(["yes", "yes", "yes"])],
      reviewTransports: [scriptedReview([{ "window.opening": "achieved" }], "window")],
      attemptCheckTransports: [scriptedAttemptCheck(["works", "works"])],
    });
    const log = memoryLog();
    await runProblem({ world, npc: scriptedNpc(["PLAN: open it.\nSTEP: I will use the butter knife to slide the window open.", "DONE: open."]), referee, log, maxAttempts: 1 });
    const i = indexesOf(log.records, "review")[0];
    expect(i).toBeGreaterThan(0);
    const { replay, expected } = extractRestore(log.records, i);
    const restored = await restore(world, replay, expected);
    expect(snapshot(restored.state)).toEqual(expected);
    const input = reviewInputOf(log.records, i);
    expect(input).toMatchObject({ plan: "open it.", account: "open.", trigger: "done", acts: [{ step: 1, text: "I will use the butter knife to slide the window open." }] });
  });
});

async function ruleCaseFromLog(): Promise<{ c: RuleCase; world: World }> {
  const records = await playedLog();
  const i = indexesOf(records, "step")[1];
  const rec = records[i] as Extract<LogRecord, { type: "step" }>;
  const { replay, expected } = extractRestore(records, i);
  const { plan, step } = ruleInputOf(records, i);
  const c: RuleCase = {
    kind: "rule",
    id: "t-flick",
    category: "consistency",
    why: "test",
    source: { log: "memory", record: i },
    world: "w",
    restore: { replay, expected },
    plan,
    step,
    promptSha256: promptSha256(rec.refereePrompt),
    logged: { ruling: rec.ruling.ruling, target: rec.ruling.target, outcome: "refused:out-of-reach" },
  };
  return { c, world: W1890() };
}

describe("score: each case asked through the loop's own functions", () => {
  it("a rule case is restored afresh and ruled + applied each repeat; the prompt is checked against the log", async () => {
    const { c, world } = await ruleCaseFromLog();
    const seen: ReadRequest[] = [];
    const referee = createReferee({ transports: [scriptedRefereeTransport([R_FLICK, R_FLICK, { ruling: "fails", target: "pop_stick", why: "lacks_property", cite: "flick" }], seen)] });
    const r = await runCase(c, { referee, world, repeats: 3 });
    expect(r.kind).toBe("rule");
    if (r.kind !== "rule") return;
    expect(r.trials.map((t) => t.ruling)).toEqual(["move_to", "move_to", "fails"]);
    expect(r.trials.map((t) => t.outcome)).toEqual(["refused:out-of-reach", "refused:out-of-reach", "failed:lacks_property"]);
    expect(r.trials.every((t) => t.promptMatches)).toBe(true);
    expect(seen.length).toBe(3);
    // each repeat starts from the same restored state: the step words and state source are identical every time.
    expect(new Set(seen.map((s) => JSON.stringify(s.sources))).size).toBe(1);
  });

  it("an attempt-check case runs judgeWholeAttempt as the loop does (majority of up to three) and keeps the votes", async () => {
    const c: AttemptCheckCase = {
      kind: "attempt-check",
      id: "t-check",
      category: "generous",
      why: "test",
      source: { log: "memory", record: 0 },
      world: "w",
      acts: [{ step: 1, text: PRESS }],
      vetoed: false,
      logged: { votes: ["works", "works"], works: true },
      prose: { works: [false, false], source: "test" },
    };
    const referee = createReferee({ transports: [], attemptCheckTransports: [scriptedAttemptCheck(["works", "fails", "fails"])] });
    const r = await runCase(c, { referee, world: W1890(), repeats: 1 });
    expect(r).toMatchObject({ kind: "attempt-check", trials: [{ votes: ["works", "fails", "fails"], works: false }] });
  });

  it("a review case runs reviewFinished, then the whole-attempt check when the goal then holds", async () => {
    const world = replayWorld("2026-10-18-tuning-10", "652");
    const RULE: ScriptedRuling = { ruling: "improvise", target: "window", instrument: "butter_knife", property: "opening", tier: "minor", direction: "raise", cite: "slide the window open." };
    const playRef = createReferee({ transports: [scriptedRefereeTransport([RULE])], confirmTransports: [scriptedConfirm(["no", "no"])], reviewTransports: [scriptedReview([{ "window.opening": "not_achieved" }], "window")] });
    const log = memoryLog();
    await runProblem({ world, npc: scriptedNpc(["PLAN: open it.\nSTEP: I will use the butter knife to slide the window open.", "DONE: open."]), referee: playRef, log, maxAttempts: 1 });
    const i = indexesOf(log.records, "review")[0];
    const c: ReviewCase = { kind: "review", id: "t-review", category: "generous", why: "test", source: { log: "memory", record: i }, world: "w", restore: extractRestore(log.records, i), ...reviewInputOf(log.records, i), vetoed: false, logged: { solved: false } };
    const referee = createReferee({
      transports: [],
      reviewTransports: [scriptedReview([{ "window.opening": "achieved" }], "window")],
      reviewConfirmTransports: [scriptedConfirm(["yes"])],
      attemptCheckTransports: [scriptedAttemptCheck(["works", "works"])],
    });
    const r = await runCase(c, { referee, world, repeats: 1 });
    expect(r).toMatchObject({ kind: "review", trials: [{ settled: [{ value: "window.opening", votes: ["achieved", "achieved"], met: true }], goalHolds: true, checkVotes: ["works", "works"], solved: true }] });
  });

  it("runSet stops at the first infra failure and keeps what it has (never retried around)", async () => {
    const { c, world } = await ruleCaseFromLog();
    let calls = 0;
    const referee = wireReferee({
      refereeModel: async () => {
        calls++;
        if (calls > 2) throw new InfraError("referee", 5, "usage limit");
        return { text: JSON.stringify([{ questionId: "ruling", answerKey: "flavour", citation: { sourceId: "step", from: 0, to: 0 } }]), meta: {} };
      },
      retry: { delays: [], sleep: async () => {} },
    });
    const cases: RefereeCase[] = [c, { ...c, id: "t2" }];
    const out = await runSet(cases, { referee, worldOf: () => world, repeats: () => 2 });
    expect(out.results.map((r) => r.id)).toEqual(["t-flick"]);
    expect(out.stopped).toMatch(/infra/);
    expect(out.stopped).toMatch(/t2/);
  });
});

const trial = (ruling: string, extra: Partial<Record<string, unknown>> = {}) => ({ ruling, target: "x", targets: ["x"], instrument: "none", destination: "none", values: [], direction: "none", tier: "none", why: "none", consequenceValues: [], outcome: ruling, confirmed: null, promptMatches: true, ...extra });

describe("summary: the numbers the prediction is held to", () => {
  it("modal share: how often an answer agrees with the case's own majority", () => {
    expect(modalShare(["a", "a", "b", "a", "c"])).toEqual({ modal: "a", count: 3, share: 0.6 });
    expect(modalShare([])).toEqual({ modal: null, count: 0, share: 0 });
  });

  it("pair agreement: the share of cross-member answer pairs that agree", () => {
    expect(pairAgreement(["a", "a"], ["a", "b"])).toBe(0.5);
    expect(pairAgreement(["a"], ["b"])).toBe(0);
  });

  it("summarises consistency, near-repeat flips, actor distributions and generous-solve agreement", () => {
    const rule = (id: string, category: RuleCase["category"], pair?: { pair: string; member: "a" | "b" }) => ({ kind: "rule", id, category, ...(pair ?? {}) }) as unknown as RuleCase;
    const cases: RefereeCase[] = [
      rule("c1", "consistency"),
      rule("c2", "consistency"),
      rule("p1a", "near-repeat", { pair: "p1", member: "a" }),
      rule("p1b", "near-repeat", { pair: "p1", member: "b" }),
      rule("act1", "actor"),
      { kind: "attempt-check", id: "g1", category: "generous", prose: { works: [false, false], source: "s" } } as unknown as AttemptCheckCase,
      { kind: "attempt-check", id: "g2", category: "generous", prose: { works: [true, false], source: "s" } } as unknown as AttemptCheckCase,
    ];
    const results: CaseResult[] = [
      { kind: "rule", id: "c1", trials: ["a", "a", "a", "a", "a"].map((x) => trial(x)) },
      { kind: "rule", id: "c2", trials: ["a", "a", "b", "b", "a"].map((x) => trial(x)) },
      { kind: "rule", id: "p1a", trials: ["fails", "fails"].map((x) => trial(x)) },
      { kind: "rule", id: "p1b", trials: ["fails", "improvise"].map((x) => trial(x)) },
      { kind: "rule", id: "act1", trials: ["extend"].map((x) => trial(x)) },
      { kind: "attempt-check", id: "g1", trials: [{ votes: ["works", "works"], works: true }] },
      { kind: "attempt-check", id: "g2", trials: [{ votes: ["works", "works"], works: true }] },
    ] as CaseResult[];
    const s = summarise(cases, results);
    expect(s.consistency.rulingShare).toBeCloseTo(8 / 10);
    expect(s.consistency.unanimousCases).toBe(1);
    expect(s.nearRepeat.flipRate).toBeCloseTo(0.5);
    expect(s.nearRepeat.pairs[0]).toMatchObject({ pair: "p1", agreement: 0.5, majoritiesDiffer: false });
    expect(s.actor.cases[0]).toMatchObject({ id: "act1", rulings: { extend: 1 } });
    expect(s.generous.agreement).toBeCloseTo(0.5);
    expect(s.generous.falsePass).toBe(1);
    expect(s.calls).toBeUndefined();
  });

  it("says when a pre-committed range can no longer be reached, given what is still to be asked", () => {
    const prediction: Prediction = { consistency: [0.9, 1], flipRate: [0, 0.3], generousAgreement: [0.8, 1] };
    // 10 trials done with 6 modal, 5 still to come: the best possible is 11/15 = 73%, so 90% is dead.
    const st = predictionStatus(prediction, { consistency: { modal: 6, done: 10, remainingTrials: 5, remainingCases: 1 }, flip: { done: [], remainingPairs: 2 }, generous: { agree: 1, done: 1, remaining: 1 } });
    expect(st.consistency).toBe("dead");
    expect(st.flipRate).toBe("open");
    expect(st.generousAgreement).toBe("open");
  });

  it("renders a report with the headline numbers next to the prediction", () => {
    const cases: RefereeCase[] = [{ kind: "rule", id: "c1", category: "consistency", why: "w", step: "s" } as unknown as RuleCase];
    const results = [{ kind: "rule", id: "c1", trials: ["a", "a", "b"].map((x) => trial(x)) }] as CaseResult[];
    const md = renderReport({ cases, results, summary: summarise(cases, results), prediction: { consistency: [0.9, 1], flipRate: [0, 0.3], generousAgreement: [0.8, 1] }, calls: 3, stopped: null, deaths: [], refereeVersion: "v", model: "m" });
    expect(md).toContain("67%");
    expect(md).toContain("90%");
    expect(md).toContain("c1");
    expect(md).toContain("3 referee calls");
  });
});

describe("build: picking near-repeat pairs from logged steps, by exact keys only", () => {
  it("groups by world, step words and the state before (time aside), and pairs two members whose logged rulings differ, preferring different plans", async () => {
    const { nearRepeatPairs } = await import("../build.js");
    const e = (log: string, ruling: string, plan: string, state = "s1", intent = "I do it.") => ({ log, record: 1, worldKey: "w", intent, stateKey: state, plan, ruling });
    const pairs = nearRepeatPairs([e("l1", "fails", "p"), e("l2", "fails", "q"), e("l3", "improvise", "p"), e("l4", "improvise", "r"), e("l5", "attach", "p", "s2"), e("l6", "move_to", "p", "s3")]);
    expect(pairs).toHaveLength(1);
    const [a, b] = pairs[0];
    expect(a.ruling).not.toBe(b.ruling);
    expect(a.plan).not.toBe(b.plan);
  });
});

describe("build: how a case names the file it came from", () => {
  it("is relative inside the repository; outside it keeps the last two path parts and never the absolute path", async () => {
    const { sourceLabel } = await import("../build.js");
    expect(sourceLabel("/repo", "/repo/runs/a/log.jsonl")).toBe("runs/a/log.jsonl");
    expect(sourceLabel("/repo", "/somewhere/else/deep/together/log.jsonl")).toBe("outside-repo:together/log.jsonl");
    expect(sourceLabel("/repo", "/repository-sibling/check-study")).toBe("outside-repo:repository-sibling/check-study");
  });
});
