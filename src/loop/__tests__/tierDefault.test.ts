import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { createReferee } from "../../referee/referee.js";
import { scriptedRefereeTransport } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());

/**
 * An improvised ruling with no tier is the smallest change, not a refusal (tuning 1627, run 15: the referee ruled
 * the battery-and-foil step 'improvise' on the fire but left the tier unanswered; the engine refused it as a
 * missing slot, the NPC was told it failed, and it abandoned the plan that solves the problem). The referee decided
 * the step does something; not saying how much is read as the least the world allows: the smallest declared tier.
 */
describe("an improvised ruling with no tier takes the smallest declared tier", () => {
  it("REPLAY 652: 'slide the window open' ruled improvise with no tier raises the opening by the minor tier", async () => {
    const log = memoryLog();
    const referee = createReferee({ transports: [scriptedRefereeTransport([{ ruling: "improvise", target: "window", instrument: "butter_knife", property: "opening", direction: "raise", cite: "slide the window open." }])] });
    await runProblem({ world: replayWorld("2026-10-18-tuning-10", "652"), npc: scriptedNpc(["STEP: I will use the butter knife to slide the window open.", "IMPOSSIBLE: stop."]), referee, log, maxAttempts: 1 });
    const step = log.records.find((r): r is Extract<LogRecord, { type: "step" }> => r.type === "step");
    expect(step?.outcome).toMatchObject({ kind: "improvised", entity: "window", property: "opening", tier: "minor" });
  });

  it("a missing direction is still refused (there is no safe direction)", async () => {
    const log = memoryLog();
    const referee = createReferee({ transports: [scriptedRefereeTransport([{ ruling: "improvise", target: "window", instrument: "butter_knife", property: "opening", tier: "minor", cite: "slide the window open." }])] });
    await runProblem({ world: replayWorld("2026-10-18-tuning-10", "652"), npc: scriptedNpc(["STEP: I will use the butter knife to slide the window open.", "IMPOSSIBLE: stop."]), referee, log, maxAttempts: 1 });
    const step = log.records.find((r): r is Extract<LogRecord, { type: "step" }> => r.type === "step");
    expect(step?.outcome).toMatchObject({ kind: "refused", code: "missing-slot", detail: { slot: "direction" } });
  });
});
