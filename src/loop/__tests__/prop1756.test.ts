import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest } from "run-dmcp";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { createReferee, RECORDS_SOURCE_ID } from "../../referee/referee.js";
import { scriptedConfirm, scriptedRefereeTransport, scriptedReview, type ScriptedRuling } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { runProblem } from "../run.js";
import { memoryLog, type LogRecord } from "../runLog.js";

beforeAll(() => initializeSchema());

// Attempt 1 verbatim from runs/2026-10-17-heldout-4-1756-rerun/macgyver-1756.jsonl.
const NPC = [
  "STEP: I will use the wooden garden hoe to scrape and shave the edges of the warped plywood piece to flatten the area that will contact the floor and the shelf.",
  "STEP: I will lift the sizeable warped plywood piece and wedge it vertically between the garage floor and the underside of the old rusty garage shelf.",
  "STEP: I will place the old threadbare rug on the floor and slide the bottom of the sizeable warped plywood piece onto it to increase grip and stability.",
  "STEP: I will lift the sizeable warped plywood piece slightly and place it firmly on top of the old threadbare rug, while keeping it wedged under the old rusty garage shelf.",
  "STEP: I will use the insufficiently strong thin rope to tie the top of the sizeable warped plywood piece securely to the frame of the old rusty garage shelf.",
  "STEP: I will use the wooden garden hoe to carefully nudge and slide the greased heavy engine parts toward the center of the shelf, directly above the sizeable warped plywood piece.",
  "DONE: The shelf's collapse risk has been reduced to 0 by creating a reinforced support pillar using the plywood, rug, and rope, and redistributing the weight of the engine parts.",
];
const credit: Partial<ScriptedRuling> = { consequence: "garage_shelf.collapse_risk", consequence_tier: "moderate", consequence_direction: "lower" };
/** The re-run's own rulings for attempt 1. */
const LOGGED: ScriptedRuling[] = [
  { ruling: "improvise", target: "plywood", instrument: "garden_hoe", tier: "minor", direction: "lower" },
  { ruling: "move_to", target: "plywood", destination: "garage_shelf", ...credit },
  { ruling: "move_to", target: "rug", destination: "garage" },
  { ruling: "move_to", target: "plywood", destination: "rug" },
  { ruling: "attach", target: "plywood", instrument: "thin_rope", destination: "garage_shelf" },
  { ruling: "move_to", target: "engine_parts", instrument: "garden_hoe", destination: "plywood", ...credit },
];

async function replay(rulings: ScriptedRuling[]) {
  const seen: ReadRequest[] = [];
  const review = scriptedReview([{ "garage_shelf.collapse_risk": "achieved" }], "the old rusty garage shelf");
  const referee = createReferee({ transports: [scriptedRefereeTransport(rulings)], confirmTransports: [scriptedConfirm(["yes"])], reviewTransports: [async (r) => (seen.push(r), review(r))] });
  const log = memoryLog();
  const result = await runProblem({ world: replayWorld("2026-10-17-heldout-4-1756-rerun", "1756"), npc: scriptedNpc(NPC), referee, log, maxAttempts: 1 });
  const steps = log.records.filter((r) => r.type === "step") as Extract<LogRecord, { type: "step" }>[];
  return { result, steps, records: seen[0]?.sources.find((s) => s.id === RECORDS_SOURCE_ID)?.text ?? "" };
}

describe("REPLAY the 1756 re-run's attempt 1 with the new prop relation", () => {
  it("only the plywood step re-ruled prop: the prop is recorded as described, until step 4's logged 'plywood on the rug' moves it off", async () => {
    const rulings = [...LOGGED];
    rulings[1] = { ruling: "prop", target: "plywood", destination: "garage_shelf", ...credit };
    const { steps } = await replay(rulings);
    expect(steps[1].observation).toContain("The sizeable warped plywood piece stands under the old rusty garage shelf, holding it up.");
    expect(steps[1].stateAfter.items.find((i) => i.id === "garage_shelf")?.joinedTo).toBeNull();
    // step 4 as logged (move_to plywood -> rug) puts the plywood on the rug instead: one join per item
    expect(steps[3].stateAfter.items.find((i) => i.id === "plywood")).toMatchObject({ joinedTo: "rug", join: "on" });
  });

  it("the steps whose words describe propping ruled prop (the plywood under the shelf; the rug slid under the plywood), the tie keeping it a prop: the review reads the prop", async () => {
    const rulings = [...LOGGED];
    rulings[1] = { ruling: "prop", target: "plywood", destination: "garage_shelf", ...credit };
    rulings[2] = { ruling: "prop", target: "rug", destination: "plywood" };
    rulings[3] = { ruling: "prop", target: "plywood", destination: "garage_shelf" };
    rulings[5] = { ruling: "move_to", target: "engine_parts", instrument: "garden_hoe", destination: "garage_shelf", ...credit };
    const { result, records } = await replay(rulings);
    expect(records).toContain("The old threadbare rug stands under the sizeable warped plywood piece, holding it up.");
    expect(records).toContain("The sizeable warped plywood piece stands under the old rusty garage shelf, holding it up.");
    expect(records).toContain("The greased heavy engine parts rests on the old rusty garage shelf.");
    expect(records).not.toMatch(/collapse risk \d/); // a ruling may be named (tuning 652), never a reading
    expect(result).toMatchObject({ outcome: "solved", solvedAtAttempt: 1 });
  });
});
