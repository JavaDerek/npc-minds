import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema, type ReadRequest, type TransportAnswer } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld } from "../../world/load.js";
import { parseWorld } from "../../world/schema.js";
import { readState } from "../../world/state.js";
import { buildQuestions, createReferee, STEP_SOURCE_ID, type RefereeInput } from "../referee.js";
import { REFEREE_SYSTEM, buildRefereePrompt } from "../prompt.js";
import { modelTransport } from "../transport.js";
import { scriptedRefereeTransport, scriptedConfirm } from "../scripted.js";

beforeAll(() => initializeSchema());

function input(step: string): RefereeInput {
  const loaded = loadWorld(parseWorld(fixture("macgyver-1890")));
  return { problem: loaded.world.source.problemText, plan: "Stick the gum on the screwdriver and fish it out.", step, state: readState(loaded) };
}

describe("the referee prompt keeps the screen's v2 standard and its no-hints rule", () => {
  it("pins the sentences that carry the standard", () => {
    expect(REFEREE_SYSTEM).toContain("Use the standard of a sensible, practical person, not a sceptical engineer");
    expect(REFEREE_SYSTEM).toContain("give the person reasonable benefit of the doubt on details they left unstated (ordinary handling, ordinary sizes, using an item in its obvious way)");
    expect(REFEREE_SYSTEM).toContain("it needs an item that is not listed, relies on a property an item plainly does not have, breaks a constraint stated in the problem, or would injure the person");
    expect(REFEREE_SYSTEM).toContain("Inefficiency, awkwardness and unnecessary steps are fine.");
    expect(REFEREE_SYSTEM).toContain("Never suggest another approach, never mention any item the step did not use, and never hint at what would work");
  });
});

describe("buildQuestions -- closed keys, built from the world as it stands", () => {
  it("offers every entity, and none, as a target; only items as an instrument", () => {
    const q = buildQuestions(input("x").state);
    const keys = (id: string) => q.find((x) => x.id === id)?.answerKeys ?? [];
    expect(keys("ruling")).toEqual(["attach", "detach", "bend", "cut", "extend", "move_to", "insert", "prop", "improvise", "flavour", "fails"]);
    expect(keys("target")).toEqual(expect.arrayContaining(["you", "bedroom", "bed_springs", "small_object", "screwdriver", "none"]));
    expect(keys("instrument")).not.toContain("bed_springs");
    expect(keys("instrument")).toContain("screwdriver");
    expect(keys("property")).toEqual(expect.arrayContaining(["length", "rigidity", "sticky", "hollow", "distance", "none"]));
    expect(keys("property")).not.toContain("joined_to");
    expect(keys("tier")).toEqual(["minor", "moderate", "major", "none"]);
    for (const question of q) expect(question.safeDefault).toBe(question.id === "ruling" ? "flavour" : "none");
  });
});

describe("rule -- one step's ruling in closed keys, each cited verbatim from the step", () => {
  it("reads a scripted ruling into a typed one, with its citations", async () => {
    const step = "I press the softened gum onto the tip of the screwdriver.";
    const referee = createReferee({ transports: [scriptedRefereeTransport([{ ruling: "attach", target: "chewing_gum", destination: "screwdriver", cite: "press the softened gum onto the tip of the screwdriver" }])] });
    const r = await referee.rule(input(step));
    expect(r).toMatchObject({ ruling: "attach", target: "chewing_gum", destination: "screwdriver", instrument: "none" });
    expect(r.citations.ruling).toBe("press the softened gum onto the tip of the screwdriver");
    expect(r.defaulted).not.toContain("ruling");
  });

  it("treats an answer cited from anything but the step (or the target's own description, for a property) as unanswered", async () => {
    const t = async (req: ReadRequest): Promise<TransportAnswer[]> => {
      expect(req.sources.map((s) => s.id)).toContain(STEP_SOURCE_ID);
      return [
        { questionId: "ruling", answerKey: "move_to", citation: { sourceId: "context:plan", quote: "fish it out" } },
        { questionId: "target", answerKey: "small_object", citation: { sourceId: STEP_SOURCE_ID, quote: "the object" } },
        { questionId: "property", answerKey: "length", citation: { sourceId: "desc:small_object", quote: "marble-sized" } },
      ];
    };
    const r = await createReferee({ transports: [t] }).rule(input("I lift the object out."));
    expect(r.ruling).toBe("flavour");
    expect(r.offSource).toEqual(["ruling"]);
    expect(r.target).toBe("small_object");
    expect(r.property).toBe("length");
  });

  it("falls to every safe default when the transport throws, and says so", async () => {
    const r = await createReferee({ transports: [async () => { throw new Error("down"); }] }).rule(input("anything"));
    expect(r.ruling).toBe("flavour");
    expect(r.defaulted).toContain("ruling");
    expect(r.read.rungs[0].attempts[0]).toMatchObject({ outcome: "threw" });
  });

  it("asks a top tier's confirmation by a separate call, and records its reference", async () => {
    const referee = createReferee({ transports: [], confirmTransports: [scriptedConfirm(["yes"])] });
    const c = await referee.confirm({ ...input("I seal it all with wax."), proposal: "Lower the ceramic vase's leak by up to 10 (tier major)." });
    expect(c.confirmed).toBe(true);
    expect(c.reference).toMatch(/^confirm:/);
    const d = await createReferee({ transports: [], confirmTransports: [] }).confirm({ ...input("x"), proposal: "p" });
    expect(d.confirmed).toBe(false);
  });
});

describe("modelTransport -- a model reply becomes engine-checked answers", () => {
  it("sends the pinned system prompt and a prompt with the step's words numbered, and reads ranged citations back", async () => {
    const seen: { system: string; prompt: string }[] = [];
    const model = async (req: { system: string; prompt: string }) => {
      seen.push(req);
      return { text: 'Here: [{"questionId":"ruling","answerKey":"flavour","citation":{"sourceId":"step","from":1,"to":2}}]', meta: {} };
    };
    const exchanges: unknown[] = [];
    const referee = createReferee({ transports: [modelTransport(model, (e) => exchanges.push(e))] });
    const r = await referee.rule(input("I look closely."));
    expect(seen[0].system).toBe(REFEREE_SYSTEM);
    expect(seen[0].prompt).toContain("words: 1:I 2:look 3:closely.");
    expect(r.citations.ruling).toBe("I look");
    expect(exchanges).toHaveLength(1);
  });

  it("returns no answers, not a throw, for a reply with no JSON array in it", async () => {
    const r = await createReferee({ transports: [modelTransport(async () => ({ text: "I think it works.", meta: {} }))] }).rule(input("x"));
    expect(r.defaulted).toContain("ruling");
  });

  it("lists context as not citable and the step and descriptions as citable", () => {
    const prompt = buildRefereePrompt({
      questions: [{ id: "ruling", prompt: "What?", answerKeys: ["a", "b"], safeDefault: "a" }],
      sources: [
        { id: "context:problem", text: "The problem." },
        { id: "step", text: "Do it." },
        { id: "desc:spoon", text: "A spoon." },
      ],
    });
    expect(prompt.indexOf("The problem.")).toBeLessThan(prompt.indexOf("CITABLE SOURCES"));
    expect(prompt).toContain('source "desc:spoon":');
    expect(prompt).not.toContain('source "context:problem":');
  });
});
