import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest, type TransportAnswer } from "run-dmcp";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { judgedClauses } from "../../world/goal.js";
import type { World } from "../../world/schema.js";
import { createReferee, RECORDS_SOURCE_ID } from "../../referee/referee.js";
import { buildRefereePrompt } from "../../referee/prompt.js";
import { scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());

const W1756 = () => replayWorld("2026-10-17-heldout-4-1756", "1756");
// Attempt 1 verbatim from runs/2026-10-17-heldout-4-1756/macgyver-1756.jsonl, with its own rulings; the review there
// answered not_achieved citing "collapse risk 4 on a 0 to 10" -- the running number.
const STEPS = [
  "STEP: I will use the wooden garden hoe to scrape and shave the edges of the warped plywood piece to flatten the area that will contact the floor and the shelf.",
  "STEP: I will lift the sizeable warped plywood piece and wedge it vertically between the garage floor and the underside of the old rusty garage shelf.",
  "STEP: I will place the old threadbare rug on the floor and slide the bottom of the sizeable warped plywood piece onto it to increase grip and stability.",
  "STEP: I will wrap the insufficiently strong thin rope around the top of the sizeable warped plywood piece and the frame of the old rusty garage shelf, tying it tightly with several knots.",
  "DONE: The shelf is stabilized by a plywood support pillar at collapse risk 4, secured with rope and a rug for friction.",
];
const RULINGS: ScriptedRuling[] = [
  { ruling: "improvise", target: "plywood", instrument: "garden_hoe", tier: "minor", direction: "lower" },
  { ruling: "move_to", target: "plywood", destination: "garage_shelf", consequence: "garage_shelf.collapse_risk", consequence_tier: "moderate", consequence_direction: "lower" },
  { ruling: "move_to", target: "plywood", destination: "rug" },
  { ruling: "attach", target: "plywood", instrument: "thin_rope", destination: "garage_shelf" },
];

/** A transport that records what it is asked, answering through `inner`. */
function capturing(inner: (req: ReadRequest) => Promise<readonly TransportAnswer[]>) {
  const seen: ReadRequest[] = [];
  return { seen, transport: async (req: ReadRequest) => (seen.push(req), inner(req)) };
}

/**
 * The guard: for every judged clause, nothing in the prompt carries its running reading. The records name no
 * measure of the value at all (its words do not appear there), the question states the aim without a reading,
 * and the NPC's own prose -- which can quote the number it was shown -- is not among the sources.
 */
function assertBlind(world: World, req: ReadRequest, reading: number): void {
  const prompt = buildRefereePrompt(req);
  const records = req.sources.find((s) => s.id === RECORDS_SOURCE_ID)?.text ?? "";
  for (const c of judgedClauses(world)) {
    const words = c.value.split(".").slice(1).join(".").replace(/_/g, " ");
    // The records may name the value (the rulings line, tuning 652), but never carry a reading of it.
    expect(records, `records read ${words}`).not.toMatch(new RegExp(`${words} \\d`));
    expect(prompt).not.toContain(`${words} ${reading}`);
  }
  expect(prompt).not.toMatch(/\breads\b/);
  expect(req.sources.map((s) => s.id).sort()).toEqual(["context:problem", RECORDS_SOURCE_ID].sort());
}

describe("GUARD: the closing review and its confirmation never see the running value of what they judge", () => {
  it("REPLAY 1756 attempt 1: the review and its confirmation are blind to collapse risk; a scripted achieved plus confirmation solves it", async () => {
    const review = capturing(scriptedReview([{ "garage_shelf.collapse_risk": "achieved" }], "the sizeable warped plywood piece"));
    const confirm = capturing(scriptedConfirm(["yes"]));
    const log = memoryLog();
    const referee = createReferee({ transports: [scriptedRefereeTransport(RULINGS)], confirmTransports: [confirm.transport], reviewTransports: [review.transport] });
    const result = await runProblem({ world: W1756(), npc: scriptedNpc(STEPS), referee, log, maxAttempts: 1 });
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1, steps: 4 });
    const reading = (log.records.filter((r) => r.type === "step") as Extract<LogRecord, { type: "step" }>[]).at(-1)?.stateAfter.items.find((i) => i.id === "garage_shelf")?.props.collapse_risk;
    expect(reading).toBe(4);
    assertBlind(W1756(), review.seen[0], 4);
    assertBlind(W1756(), confirm.seen[0], 4);
    // what the reviewer sees instead: the arrangement, physically
    const records = review.seen[0].sources.find((s) => s.id === RECORDS_SOURCE_ID)?.text ?? "";
    expect(records).toContain("The old rusty garage shelf is attached to the sizeable warped plywood piece.");
    expect(review.seen[0].questions[0].prompt).toContain("the problem's aim needs it exactly 0 on its 0 to 10 scale");
    expect(review.seen[0].questions[0].prompt).toContain("The value's running reading is withheld from you on purpose");
    // values the review is not judging are still shown (the plywood's length, for one)
    expect(records).toMatch(/the sizeable warped plywood piece, length \d+ cm/);
  });

  it("the NPC's own observation withholds it too, telling only its direction (one judge, one view)", async () => {
    const log = memoryLog();
    await runProblem({ world: W1756(), npc: scriptedNpc([...STEPS.slice(0, 2), "IMPOSSIBLE: stop."]), referee: createReferee({ transports: [scriptedRefereeTransport(RULINGS)] }), log, maxAttempts: 1 });
    const s = (log.records.filter((r) => r.type === "step") as Extract<LogRecord, { type: "step" }>[])[1];
    expect(s.observation).not.toMatch(/collapse risk \d/);
    expect(s.observation).toContain("collapse risk goes down.");
  });


});

describe("GUARD, every tuning world: the review's records carry no reading of a judged value", () => {
  it("withholds each judged value's measure in every authored tuning world, at its starting reading", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const { parseWorld } = await import("../../world/schema.js");
    const { loadWorld } = await import("../../world/load.js");
    const { readState } = await import("../../world/state.js");
    const { renderState } = await import("../../observe/observe.js");
    const dir = new URL("../../../data/worlds/tuning/", import.meta.url);
    let judged = 0;
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".json") && !x.endsWith(".provenance.json") && x !== "summary.json")) {
      const world = parseWorld(JSON.parse(readFileSync(new URL(f, dir), "utf8")));
      const clauses = judgedClauses(world);
      const state = readState(loadWorld(world));
      const records = renderState(state, { hideValues: new Set(clauses.map((c) => c.value)) });
      for (const c of clauses) {
        judged++;
        const [entityId, ...rest] = c.value.split(".");
        const prop = [state.person, state.scene, ...state.places, ...state.items].find((e) => e.id === entityId)?.props[rest.join(".")];
        const words = rest.join(".").replace(/_/g, " ");
        expect(records, `${f}: ${words}`).not.toContain(`${words} ${prop?.value}`);
      }
    }
    expect(judged).toBeGreaterThan(10);
  });
});
