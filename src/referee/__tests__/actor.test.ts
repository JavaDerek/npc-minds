import { createHash } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { COMPANION_ID, loadWorld } from "../../world/load.js";
import { parseWorld } from "../../world/schema.js";
import { readState } from "../../world/state.js";
import { buildQuestions, createReferee, type RefereeInput, CONSEQUENCE_QUESTION, CONSEQUENCE_QUESTION_V13, CITE_CONSEQUENCE, CITE_V14 } from "../referee.js";
import { REFEREE_VERSION } from "../prompt.js";
import { scriptedConfirm, scriptedRefereeTransport } from "../scripted.js";

beforeAll(() => initializeSchema());

/**
 * B1, who acted (plan 2026-10-31): the referee's step input says who takes the step. The together-mode look on 1633
 * ruled the companion's acts as if the NPC took them; the prompt spoke of one person only. Solo, nothing changes: no
 * companion in the world means no actor line and the same questions, byte for byte, so B0's baseline still describes
 * every measured run's instrument.
 */
const STEP = "I press the softened gum onto the tip of the screwdriver.";
const R_PRESS = { ruling: "attach", target: "chewing_gum", destination: "screwdriver", cite: "press the softened gum onto the tip of the screwdriver" };

function input(companion: boolean, actor?: string): RefereeInput {
  const loaded = loadWorld(parseWorld(fixture("macgyver-1890")), { companion });
  return { problem: loaded.world.source.problemText, plan: companion ? "" : "Stick the gum on the screwdriver and fish it out.", step: STEP, state: readState(loaded), ...(actor ? { actor } : {}) };
}
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

describe("B1: solo, the referee's input is unchanged", () => {
  it("the solo step prompt is byte-identical to step-v11's", async () => {
    const r = await createReferee({ transports: [scriptedRefereeTransport([R_PRESS])] }).rule(input(false));
    // step-v14 changed only the consequence question and step-v15 only the consequence questions' citation sentence: put both back
    // and the prompt is byte for byte what it was.
    expect(sha(r.prompt.replaceAll(CITE_CONSEQUENCE, CITE_V14).replace(CONSEQUENCE_QUESTION, CONSEQUENCE_QUESTION_V13))).toBe("eca6f2d16404275ae4621df83594ed8a1feb152ed902a3c00c15c434e9f47611");
  });

  it("the solo confirmation's sources carry no actor", async () => {
    const seen: ReadRequest[] = [];
    const referee = createReferee({ transports: [], confirmTransports: [async (req) => (seen.push(req), scriptedConfirm(["yes"])(req))] });
    await referee.confirm({ ...input(false), proposal: "x" });
    expect(seen[0].sources.map((s) => s.id)).not.toContain("context:actor");
  });
});

describe("B1: with a companion, the referee is told who acts", () => {
  it("the companion's act: an ACTOR line names the companion, and the companion is a key wherever a person is", async () => {
    const r = await createReferee({ transports: [scriptedRefereeTransport([R_PRESS])] }).rule(input(true, COMPANION_ID));
    expect(r.prompt).toMatch(/ACTOR:\nThe step below is taken by the person's companion \("companion"\)/);
    expect(r.prompt).not.toContain("source \"context:actor\"");
    const q = buildQuestions(input(true).state);
    const keys = (id: string) => q.find((x) => x.id === id)?.answerKeys ?? [];
    expect(keys("target")).toContain(COMPANION_ID);
    expect(keys("destination")).toContain(COMPANION_ID);
    expect(keys("instrument")).not.toContain(COMPANION_ID);
    expect(q.find((x) => x.id === "ruling")?.prompt).toContain(`their companion ("${COMPANION_ID}")`);
  });

  it("the NPC's own step in a shared world says the person acts, not the companion", async () => {
    const r = await createReferee({ transports: [scriptedRefereeTransport([R_PRESS])] }).rule(input(true));
    expect(r.prompt).toMatch(/ACTOR:\nThe step below is taken by the person \("you"\)/);
  });

  it("a confirmation sees the same actor line", async () => {
    const seen: ReadRequest[] = [];
    const referee = createReferee({ transports: [], confirmTransports: [async (req) => (seen.push(req), scriptedConfirm(["yes"])(req))] });
    await referee.confirm({ ...input(true, COMPANION_ID), proposal: "x" });
    expect(seen[0].sources.find((s) => s.id === "context:actor")?.text).toContain("companion");
  });

  it("is a new referee version", () => {
    expect(REFEREE_VERSION).toContain("step-v12 (actor");
  });
});
