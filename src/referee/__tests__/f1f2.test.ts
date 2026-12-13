import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest, type TransportAnswer } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld } from "../../world/load.js";
import { parseWorld } from "../../world/schema.js";
import { readState } from "../../world/state.js";
import { REFEREE_SYSTEM, REFEREE_VERSION } from "../prompt.js";
import { buildQuestions, CONSEQUENCE_QUESTION, CONSEQUENCE_QUESTION_V13, createReferee, improvisableValues, STEP_SOURCE_ID, type RefereeInput } from "../referee.js";
import { scriptedRefereeTransport } from "../scripted.js";

beforeAll(() => initializeSchema());

const W = () => parseWorld(fixture("macgyver-1253"));
function input(step: string): RefereeInput {
  const world = W();
  const loaded = loadWorld(world);
  return { problem: world.source.problemText, plan: "", step, state: readState(loaded), improvisableValues: improvisableValues(world) };
}

describe("the referee prompt is versioned for F1/F2, and its system prompt is unchanged", () => {
  it("names the new version and keeps the v2 standard sentence for sentence", () => {
    expect(REFEREE_VERSION).toBe("step-v15 (a consequence may cite the description of the tool or target the step names; step-v14 an improvise may carry a consequence, such as a cost; step-v13 precedent: earlier rulings in this world; step-v12 (actor, together mode only); step-v11 (prop: under, holding up; step-v10 blind review; step-v9 blind confirmation; step-v8 review settles judged goals; step-v7 insert names into; step-v6 length and spans_to; step-v5 extend; G8, G2, F1, F2; from screen v2))");
    expect(REFEREE_SYSTEM).toContain("Use the standard of a sensible, practical person, not a sceptical engineer");
    expect(REFEREE_SYSTEM).toContain("Never suggest another approach, never mention any item the step did not use, and never hint at what would work");
  });
});

describe("the new questions", () => {
  it("offers the world's declared improvisable values, and only those, as a consequence", () => {
    expect(improvisableValues(W())).toEqual(["vase.leak"]);
    const q = buildQuestions(input("x").state, ["vase.leak"]);
    const keys = (id: string) => q.find((x) => x.id === id)?.answerKeys;
    expect(keys("consequence")).toEqual(["vase.leak", "none"]);
    expect(keys("consequence_tier")).toEqual(["minor", "moderate", "major", "none"]);
    expect(keys("consequence_direction")).toEqual(["raise", "lower", "none"]);
    expect(keys("pieces")).toEqual(["2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "none"]);
    expect(keys("scope")).toEqual(["all_pieces", "none"]);
    for (const id of ["target_2", "target_3", "target_4"]) expect(keys(id)).toContain("candle");
    for (const id of ["target_2", "target_3", "target_4"]) expect(keys(id)).not.toContain("you");
  });
});

describe("step-v14: an improvise may carry a consequence", () => {
  it("asks the consequence question of an improvise too, and names a cost to whoever acts as one", () => {
    const q = buildQuestions(input("x").state, ["vase.leak"]).find((x) => x.id === "consequence") as { prompt: string };
    expect(q.prompt.startsWith(CONSEQUENCE_QUESTION)).toBe(true);
    expect(q.prompt.startsWith("For improvise, or for attach,")).toBe(true);
    expect(q.prompt).toContain("what doing it costs whoever does it");
    expect(CONSEQUENCE_QUESTION_V13.startsWith("For attach,")).toBe(true);
  });
});

describe("rule -- a listed effect with its consequence, and quantities, in keys", () => {
  it("reads a listed effect, several targets, and a consequence cited from the step's own words", async () => {
    const step = "I press the clay piece and the tea bag into the leak with the spoon, plugging it.";
    const referee = createReferee({
      transports: [
        scriptedRefereeTransport([
          { ruling: "insert", target: "clay_piece", target_2: "tea_bag", destination: "vase", instrument: "spoon", consequence: "vase.leak", consequence_tier: "moderate", consequence_direction: "lower", cites: { consequence: "plugging it" } },
        ]),
      ],
    });
    const r = await referee.rule(input(step));
    expect(r).toMatchObject({ ruling: "insert", targets: ["clay_piece", "tea_bag"], consequence: { entity: "vase", property: "leak", tier: "moderate", direction: "lower" }, pieces: null, scope: "none" });
    expect(r.citations.consequence).toBe("plugging it");
  });

  it("reads a piece count as a number", async () => {
    const r = await createReferee({ transports: [scriptedRefereeTransport([{ ruling: "cut", target: "newspapers", pieces: "6" }])] }).rule(input("I tear the newspapers into six strips."));
    expect(r.pieces).toBe(6);
  });

  it("drops a consequence cited from anything but the step", async () => {
    const t = async (req: ReadRequest): Promise<TransportAnswer[]> => [
      { questionId: "ruling", answerKey: "insert", citation: { sourceId: STEP_SOURCE_ID, quote: "press" } },
      { questionId: "consequence", answerKey: "vase.leak", citation: { sourceId: "desc:vase", quote: "small leak" } },
      { questionId: "consequence_tier", answerKey: "minor", citation: { sourceId: STEP_SOURCE_ID, quote: "press" } },
      { questionId: "consequence_direction", answerKey: "lower", citation: { sourceId: STEP_SOURCE_ID, quote: "press" } },
      ...(req.questions.length ? [] : []),
    ];
    const r = await createReferee({ transports: [t] }).rule(input("I press clay in."));
    expect(r.consequence).toBeNull();
    expect(r.offSource).toContain("consequence");
  });

  it("has no consequence when any of its three keys is none", async () => {
    const r = await createReferee({ transports: [scriptedRefereeTransport([{ ruling: "insert", target: "clay_piece", destination: "vase", consequence: "vase.leak", consequence_tier: "minor" }])] }).rule(input("I press clay in."));
    expect(r.consequence).toBeNull();
  });
});

describe("step-v5: 'extend' names unrolling", () => {
  it("describes extend as lengthening by unfolding, unrolling, straightening or telescoping", () => {
    const q = buildQuestions(input("x").state, []);
    expect(q.find((x) => x.id === "ruling")?.prompt).toContain("extend: lengthen the target (unfold, unroll, straighten out, telescope)");
  });
});

describe("step-v7: 'into' a hollow item is insert", () => {
  it("says so in the ruling key's own words, and move_to is onto", () => {
    const p = buildQuestions(input("x").state, []).find((x) => x.id === "ruling")?.prompt ?? "";
    expect(p).toContain("insert: put the target into or inside the destination (a hollow item or a place); a step that puts something into a hollow item is insert, not move_to.");
    expect(p).toContain("or onto an item");
  });
});
