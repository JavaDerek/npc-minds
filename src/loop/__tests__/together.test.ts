import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { parseWorld } from "../../world/schema.js";
import { createReferee } from "../../referee/referee.js";
import { modelTransport } from "../../referee/transport.js";
import { scriptedAttemptCheck, scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { NPC_TOGETHER_PROMPT_VERSION, NPC_TOGETHER_SYSTEM } from "../../npc/prompt.js";
import { InfraError } from "../../infra/retry.js";
import { renderState } from "../../observe/observe.js";
import { COMPANION_ID, loadWorld } from "../../world/load.js";
import { readState } from "../../world/state.js";
import { MAX_ROUNDS, runTogether, VETO_STANDS, type HumanPrompt, type HumanSeat, type HumanTurn } from "../together.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());

/**
 * Together mode (owner, 2026-10-31): a human companion joins the NPC in ONE shared world, cooperatively. Nothing
 * resets. The human's words reach the NPC as an observation; the human's acts go through the same referee and the
 * same resolver as the NPC's steps, and their observation is rendered from engine state. A solve still needs the
 * goal to hold in code and the whole-attempt check (and, on the NPC's DONE, the closing review).
 */
const W1890 = () => parseWorld(fixture("macgyver-1890"));

const CHEW = "I chew the stale gum until it is soft and sticky.";
const PRESS = "I press the softened gum onto the tip of the screwdriver.";
const FISH = "I slide the screwdriver down through the gap and press the gum against the object so it sticks.";
const R_CHEW: ScriptedRuling = { ruling: "improvise", target: "chewing_gum", property: "sticky", tier: "moderate", direction: "raise", cite: "chew the stale gum" };
const R_PRESS: ScriptedRuling = { ruling: "attach", target: "chewing_gum", destination: "screwdriver", cite: "press the softened gum onto the tip of the screwdriver" };
const R_FISH: ScriptedRuling = { ruling: "attach", target: "small_object", destination: "chewing_gum", instrument: "screwdriver", cite: "press the gum against the object" };

function scriptedHuman(turns: HumanTurn[]): HumanSeat & { prompts: HumanPrompt[] } {
  const queue = [...turns];
  const prompts: HumanPrompt[] = [];
  const seat = async (p: HumanPrompt) => {
    prompts.push(p);
    return queue.shift() ?? { kind: "end" as const };
  };
  return Object.assign(seat, { prompts });
}

const ofType = <T extends LogRecord["type"]>(log: { records: LogRecord[] }, type: T) => log.records.filter((r): r is Extract<LogRecord, { type: T }> => r.type === type);
const lastUser = (seen: { role: string; content: string }[]) => seen.filter((m) => m.role === "user").at(-1)?.content ?? "";

describe("runTogether -- a human companion in the NPC's world", () => {
  it("logs a together-start with the together prompt and its version, then waits for the human with the world seen from the companion's body", async () => {
    const log = memoryLog();
    const human = scriptedHuman([{ kind: "end" }]);
    const npc = scriptedNpc([]);
    const result = await runTogether({ world: W1890(), npc, referee: createReferee({ transports: [] }), human, log, chairs: { npc: "scripted" } });
    expect(result).toEqual({ worldId: "macgyver-1890", outcome: "ended", rounds: 1, steps: 0 });
    expect(npc.seen).toHaveLength(0);
    const start = ofType(log, "together-start")[0];
    expect(start).toMatchObject({ worldId: "macgyver-1890", npcSystem: NPC_TOGETHER_SYSTEM, versions: { npcPrompt: NPC_TOGETHER_PROMPT_VERSION }, chairs: { npc: "scripted" }, maxRounds: MAX_ROUNDS });
    // B1: the human's view is the shared world from the companion's own body.
    const view = renderState(readState(loadWorld(W1890(), { companion: true })), { viewer: "companion" });
    expect(human.prompts[0]).toEqual({ round: 1, npcSaid: null, view });
    expect(ofType(log, "human-wait")[0]).toMatchObject({ round: 1, npcSaid: null, view });
    expect(ofType(log, "human-turn")[0]).toMatchObject({ round: 1, kind: "end" });
    expect(log.records.at(-1)).toMatchObject({ type: "together-end", outcome: "ended", rounds: 1, steps: 0 });
  });

  it("a seat that rejects ends the session", async () => {
    const human: HumanSeat = async () => {
      throw new Error("client went away");
    };
    const result = await runTogether({ world: W1890(), npc: scriptedNpc([]), referee: createReferee({ transports: [] }), human, log: memoryLog() });
    expect(result.outcome).toBe("ended");
  });

  it("a say reaches the NPC's next observation verbatim, with no referee call", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["IMPOSSIBLE: nothing reaches."]);
    const result = await runTogether({ world: W1890(), npc, referee: createReferee({ transports: [scriptedRefereeTransport([])] }), human: scriptedHuman([{ kind: "say", text: "Try the gum, maybe?" }]), log });
    expect(result).toMatchObject({ outcome: "gave_up", rounds: 1, steps: 0 });
    expect(npc.seen[0][0]).toEqual({ role: "system", content: NPC_TOGETHER_SYSTEM });
    const first = lastUser(npc.seen[0]);
    expect(first).toContain(W1890().source.problemText);
    expect(first).toContain('Your companion says: "Try the gum, maybe?"');
    expect(ofType(log, "human-turn")[0]).toMatchObject({ round: 1, kind: "say", text: "Try the gum, maybe?" });
    expect(ofType(log, "step")).toHaveLength(0);
  });

  it("an act goes through the referee and the resolver, and the NPC sees it rendered from state", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["IMPOSSIBLE: no."]);
    const result = await runTogether({ world: W1890(), npc, referee: createReferee({ transports: [scriptedRefereeTransport([R_CHEW])] }), human: scriptedHuman([{ kind: "act", text: CHEW }]), log });
    expect(result).toMatchObject({ outcome: "gave_up", steps: 1 });
    const turn = ofType(log, "human-turn")[0];
    expect(turn).toMatchObject({ round: 1, kind: "act", text: CHEW, outcome: { kind: "improvised", entity: "chewing_gum", property: "sticky" }, resolution: { mechanic: "improvised_ruling", error: null }, goal: { holds: false } });
    expect(turn.observation).toContain("What happened: The piece of chewing gum is sticky.");
    expect(lastUser(npc.seen[0])).toContain(`Your companion did: ${CHEW}\n${turn.observation}`);
  });

  it("a goal reached by the human's act, confirmed by the whole-attempt check, is solved -- the check reads both people's acts", async () => {
    const log = memoryLog();
    const npc = scriptedNpc([`SAY: Now fish it out.\nPLAN: Gum on the screwdriver.\nSTEP: ${PRESS}`]);
    const human = scriptedHuman([
      { kind: "act", text: CHEW },
      { kind: "act", text: FISH },
    ]);
    const referee = createReferee({ transports: [scriptedRefereeTransport([R_CHEW, R_PRESS, R_FISH])], attemptCheckTransports: [scriptedAttemptCheck(["works", "works"])] });
    const result = await runTogether({ world: W1890(), npc, referee, human, log });
    expect(result).toEqual({ worldId: "macgyver-1890", outcome: "solved", rounds: 2, steps: 3 });
    expect(human.prompts[1].npcSaid).toBe("Now fish it out.");
    const check = ofType(log, "attempt-check")[0];
    expect(check).toMatchObject({ trigger: "step", works: true });
    expect(check.acts.map((a) => a.text)).toEqual([`Your companion: ${CHEW}`, PRESS, `Your companion: ${FISH}`]);
    expect(ofType(log, "step")[0]).toMatchObject({ intent: PRESS, plan: "Gum on the screwdriver.", resolution: { mechanic: "attach" } });
    expect(ofType(log, "npc-turn")[0]).toMatchObject({ say: "Now fish it out.", parsed: { kind: "step", step: PRESS } });
    expect(log.records.at(-1)).toMatchObject({ type: "together-end", outcome: "solved" });
  });

  it("a goal that holds but fails the whole-attempt check is not solved, and play goes on in the same world", async () => {
    const log = memoryLog();
    const npc = scriptedNpc([`STEP: ${PRESS}`, "IMPOSSIBLE: stop."]);
    const human = scriptedHuman([
      { kind: "act", text: CHEW },
      { kind: "act", text: FISH },
    ]);
    const referee = createReferee({ transports: [scriptedRefereeTransport([R_CHEW, R_PRESS, R_FISH])], attemptCheckTransports: [scriptedAttemptCheck(["fails", "fails"])] });
    const result = await runTogether({ world: W1890(), npc, referee, human, log });
    expect(result).toMatchObject({ outcome: "gave_up", rounds: 2, steps: 3 });
    expect(ofType(log, "attempt-check")[0]).toMatchObject({ works: false });
    expect(ofType(log, "human-turn")[1]).toMatchObject({ goal: { holds: true } });
  });

  it("the NPC's DONE gets the same closing review, and a review that settles the goal, then the check, solves", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["STEP: I will use the butter knife to slide the window open.", "DONE: open."]);
    const human = scriptedHuman([
      { kind: "say", text: "Go on." },
      { kind: "say", text: "Is it open?" },
    ]);
    const referee = createReferee({
      transports: [scriptedRefereeTransport([{ ruling: "improvise", target: "window", instrument: "butter_knife", property: "opening", tier: "major", direction: "raise", cite: "slide the window open." }])],
      confirmTransports: [scriptedConfirm(["yes", "yes"])],
      reviewTransports: [scriptedReview([{ "window.opening": "achieved" }], "window")],
      attemptCheckTransports: [scriptedAttemptCheck(["works", "works"])],
    });
    const result = await runTogether({ world: replayWorld("2026-10-18-tuning-10", "652"), npc, referee, human, log });
    expect(result).toMatchObject({ outcome: "solved", rounds: 2, steps: 1 });
    expect(ofType(log, "review")[0]).toMatchObject({ trigger: "done", account: "open." });
    expect(ofType(log, "attempt-check")[0]).toMatchObject({ trigger: "review", works: true });
  });

  it("an unsettled DONE is told so and play goes on", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["DONE: open.", "IMPOSSIBLE: no."]);
    const referee = createReferee({
      transports: [],
      confirmTransports: [scriptedConfirm(["no"])],
      reviewTransports: [scriptedReview([{ "window.opening": "not_achieved" }], "window")],
    });
    const result = await runTogether({ world: replayWorld("2026-10-18-tuning-10", "652"), npc, referee, human: scriptedHuman([{ kind: "say", text: "a" }, { kind: "say", text: "b" }]), log });
    expect(result).toMatchObject({ outcome: "gave_up", rounds: 2 });
    expect(ofType(log, "review")).toHaveLength(1);
    expect(lastUser(npc.seen[1])).toContain("You declared it done; the problem remains unsolved.");
  });

  it("a SAY-only reply takes no step; the rounds run out as out-of-rounds", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["SAY: What do you see?", "SAY: Hmm."]);
    const human = scriptedHuman([
      { kind: "say", text: "Hello." },
      { kind: "say", text: "A bed." },
    ]);
    const result = await runTogether({ world: W1890(), npc, referee: createReferee({ transports: [scriptedRefereeTransport([])] }), human, log, maxRounds: 2 });
    expect(result).toEqual({ worldId: "macgyver-1890", outcome: "out-of-rounds", rounds: 2, steps: 0 });
    expect(ofType(log, "step")).toHaveLength(0);
    expect(human.prompts[1].npcSaid).toBe("What do you see?");
    // the NPC's own reply stays in its history, and the next user message carries only what happened since
    expect(npc.seen[1].map((m) => m.role)).toEqual(["system", "user", "assistant", "user"]);
    expect(lastUser(npc.seen[1])).toBe('Your companion says: "A bed."');
  });

  it("a malformed reply draws a reminder in the NPC's next observation", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["I am thinking about it.", "IMPOSSIBLE: no."]);
    const result = await runTogether({ world: W1890(), npc, referee: createReferee({ transports: [] }), human: scriptedHuman([{ kind: "say", text: "a" }, { kind: "say", text: "b" }]), log });
    expect(result.outcome).toBe("gave_up");
    expect(ofType(log, "npc-turn")[0].parsed.kind).toBe("malformed");
    const next = lastUser(npc.seen[1]);
    expect(next.startsWith("Your reply did not begin with SAY:, PLAN:, STEP:, DONE: or IMPOSSIBLE:")).toBe(true);
    expect(next).toContain('Your companion says: "b"');
  });

  it("the NPC's step observation comes before the companion's turn in its next message", async () => {
    const log = memoryLog();
    const npc = scriptedNpc([`STEP: ${CHEW}`, "IMPOSSIBLE: no."]);
    await runTogether({ world: W1890(), npc, referee: createReferee({ transports: [scriptedRefereeTransport([R_CHEW])] }), human: scriptedHuman([{ kind: "say", text: "a" }, { kind: "say", text: "b" }]), log });
    const step = ofType(log, "step")[0];
    expect(lastUser(npc.seen[1])).toBe(`${step.observation}\n\nYour companion says: "b"`);
  });

  // A veto with the goal still holding (review findings, 2026-10-31): nothing resets in a shared world, so the same
  // vetoed record must not be voted on again. The whole-attempt check re-runs only when the acts have grown.
  const WAVE = "I wave the gum around.";
  const R_NONE: ScriptedRuling = { ruling: "improvise", target: "chewing_gum", property: "sticky", tier: "minor", cite: "wave the gum" }; // no direction: refused as missing-slot, adds no act
  const vetoedSetup = () => ({
    human: [
      { kind: "act", text: CHEW },
      { kind: "act", text: FISH },
    ] as HumanTurn[],
    rulings: [R_CHEW, R_PRESS, R_FISH],
  });

  it("after a veto with the goal holding, a refused act adds no act and draws no second check", async () => {
    const log = memoryLog();
    const { human, rulings } = vetoedSetup();
    const npc = scriptedNpc([`STEP: ${PRESS}`, "SAY: Hmm.", "IMPOSSIBLE: stop."]);
    const referee = createReferee({ transports: [scriptedRefereeTransport([...rulings, R_NONE])], attemptCheckTransports: [scriptedAttemptCheck(["fails", "fails", "works", "works", "works"])] });
    const result = await runTogether({ world: W1890(), npc, referee, human: scriptedHuman([...human, { kind: "act", text: WAVE }]), log });
    expect(ofType(log, "human-turn")[2]).toMatchObject({ outcome: { kind: "refused" }, goal: { holds: true } });
    expect(ofType(log, "attempt-check")).toHaveLength(1);
    expect(result).toMatchObject({ outcome: "gave_up", rounds: 3 });
  });

  it("after a veto, a new act with the goal holding is checked again, and must now win three of three", async () => {
    const log = memoryLog();
    const { human, rulings } = vetoedSetup();
    const npc = scriptedNpc([`STEP: ${PRESS}`, `STEP: ${CHEW}`, "IMPOSSIBLE: stop."]);
    const referee = createReferee({ transports: [scriptedRefereeTransport([...rulings, R_CHEW])], attemptCheckTransports: [scriptedAttemptCheck(["fails", "fails", "works", "works", "fails"])] });
    const result = await runTogether({ world: W1890(), npc, referee, human: scriptedHuman([...human, { kind: "say", text: "Again?" }, { kind: "say", text: "c" }]), log });
    const checks = ofType(log, "attempt-check");
    expect(checks).toHaveLength(2);
    expect(checks[1]).toMatchObject({ works: false, votes: ["works", "works", "fails"] });
    expect(checks[1].acts.at(-1)?.text).toBe(CHEW);
    expect(result).toMatchObject({ outcome: "gave_up" });
  });

  it("after a veto with the goal holding and no new act, DONE and the end of the rounds re-judge nothing; the NPC is told the judgement stands", async () => {
    const log = memoryLog();
    const { human, rulings } = vetoedSetup();
    const npc = scriptedNpc([`STEP: ${PRESS}`, "DONE: it is out.", "SAY: well?"]);
    const referee = createReferee({ transports: [scriptedRefereeTransport(rulings)], attemptCheckTransports: [scriptedAttemptCheck(["fails", "fails", "works", "works", "works"])] });
    const result = await runTogether({ world: W1890(), npc, referee, human: scriptedHuman([...human, { kind: "say", text: "c" }]), log, maxRounds: 3 });
    expect(result).toMatchObject({ outcome: "out-of-rounds", rounds: 3 });
    expect(ofType(log, "attempt-check")).toHaveLength(1);
    expect(lastUser(npc.seen[2])).toContain(VETO_STANDS);
  });

  it("G7b: a STEP closed by DONE in one reply is resolved, then gets the closing review", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["STEP: I will use the butter knife to slide the window open.\nDONE: open."]);
    const referee = createReferee({
      transports: [scriptedRefereeTransport([{ ruling: "improvise", target: "window", instrument: "butter_knife", property: "opening", tier: "major", direction: "raise", cite: "slide the window open." }])],
      confirmTransports: [scriptedConfirm(["yes", "yes"])],
      reviewTransports: [scriptedReview([{ "window.opening": "achieved" }], "window")],
      attemptCheckTransports: [scriptedAttemptCheck(["works", "works"])],
    });
    const result = await runTogether({ world: replayWorld("2026-10-18-tuning-10", "652"), npc, referee, human: scriptedHuman([{ kind: "say", text: "Go on." }]), log });
    expect(result).toMatchObject({ outcome: "solved", rounds: 1, steps: 1 });
    expect(ofType(log, "step")).toHaveLength(1);
    expect(ofType(log, "review")[0]).toMatchObject({ trigger: "done", account: "open." });
  });

  it("G9: a judged clause finished on the last round is still reviewed before the session ends", async () => {
    const log = memoryLog();
    const npc = scriptedNpc(["STEP: I will use the butter knife to slide the window open."]);
    const referee = createReferee({
      transports: [scriptedRefereeTransport([{ ruling: "improvise", target: "window", instrument: "butter_knife", property: "opening", tier: "major", direction: "raise", cite: "slide the window open." }])],
      confirmTransports: [scriptedConfirm(["yes", "yes"])],
      reviewTransports: [scriptedReview([{ "window.opening": "achieved" }], "window")],
      attemptCheckTransports: [scriptedAttemptCheck(["works", "works"])],
    });
    const result = await runTogether({ world: replayWorld("2026-10-18-tuning-10", "652"), npc, referee, human: scriptedHuman([{ kind: "say", text: "Go on." }]), log, maxRounds: 1 });
    expect(result).toMatchObject({ outcome: "solved", rounds: 1 });
    expect(ofType(log, "review")[0]).toMatchObject({ trigger: "step-budget" });
    expect(ofType(log, "attempt-check")[0]).toMatchObject({ trigger: "review", works: true });
  });

  it("every turn's referee exchanges can be joined to its step record: npc-turn and human-wait carry the step the act will take", async () => {
    const log = memoryLog();
    const npc = scriptedNpc([`STEP: ${PRESS}`, "IMPOSSIBLE: stop."]);
    const human = scriptedHuman([{ kind: "act", text: CHEW }, { kind: "say", text: "b" }]);
    await runTogether({ world: W1890(), npc, referee: createReferee({ transports: [scriptedRefereeTransport([R_CHEW, R_PRESS])] }), human, log });
    expect(ofType(log, "human-wait").map((r) => r.step)).toEqual([1, 3]);
    expect(ofType(log, "human-turn")[0]).toMatchObject({ kind: "act", step: 1 });
    expect(ofType(log, "npc-turn")[0]).toMatchObject({ step: 2 });
    expect(ofType(log, "step")[0]).toMatchObject({ step: 2, intent: PRESS });
  });

  it("an NPC call that fails is infra-error, never the NPC's move", async () => {
    const log = memoryLog();
    const npc = async () => {
      throw new InfraError("npc", 5, "TypeError: fetch failed");
    };
    const result = await runTogether({ world: W1890(), npc, referee: createReferee({ transports: [] }), human: scriptedHuman([{ kind: "say", text: "a" }]), log });
    expect(result.outcome).toBe("infra-error");
    expect(ofType(log, "infra-error")[0]).toMatchObject({ chair: "npc", tries: 5 });
    expect(log.records.at(-1)).toMatchObject({ type: "together-end", outcome: "infra-error" });
  });

  // B1, who acted (plan 2026-10-31): the companion has its own body, every resolution names who acted, and the
  // referee is told who takes each step.
  it("B1: the companion's act is ruled as the companion's and resolved with the companion as actor; the NPC's as the NPC's", async () => {
    const log = memoryLog();
    const TAKE = "I pick up the screwdriver.";
    const npc = scriptedNpc([`STEP: ${PRESS}`, "IMPOSSIBLE: stop."]);
    const human = scriptedHuman([{ kind: "act", text: TAKE }, { kind: "say", text: "b" }]);
    const seen: ReadRequest[] = [];
    const referee = createReferee({ transports: [scriptedRefereeTransport([{ ruling: "move_to", target: "screwdriver", destination: COMPANION_ID, cite: "pick up the screwdriver" }, R_PRESS], seen)] });
    await runTogether({ world: W1890(), npc, referee, human, log });
    const actorLine = (r: ReadRequest) => r.sources.find((s) => s.id === "context:actor")?.text ?? "";
    expect(actorLine(seen[0])).toContain(`companion ("${COMPANION_ID}")`);
    expect(actorLine(seen[0]).startsWith("The step below is taken by the person's companion")).toBe(true);
    expect(actorLine(seen[1]).startsWith('The step below is taken by the person ("you")')).toBe(true);
    const turn = ofType(log, "human-turn")[0];
    expect(turn.stateAfter?.items.find((i: { id: string }) => i.id === "screwdriver")?.at).toBe(COMPANION_ID);
    expect(turn.observation).toContain("Your companion is holding: the screwdriver.");
    expect(turn.resolution?.parameters).toMatchObject({ actor: COMPANION_ID });
    expect(ofType(log, "step")[0].resolution?.parameters).not.toHaveProperty("actor");
  });

  it("a referee that never delivers on the human's act is infra-error too", async () => {
    const dead = async () => {
      throw new InfraError("referee", 5, "boom");
    };
    const log = memoryLog();
    const result = await runTogether({ world: W1890(), npc: scriptedNpc([]), referee: createReferee({ transports: [modelTransport(dead)] }), human: scriptedHuman([{ kind: "act", text: CHEW }]), log });
    expect(result).toMatchObject({ outcome: "infra-error", steps: 0 });
    expect(ofType(log, "infra-error")[0]).toMatchObject({ chair: "referee" });
  });
});
