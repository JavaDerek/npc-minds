import { describe, expect, it } from "vitest";
import { NPC_PROMPT_VERSION, NPC_SYSTEM, NPC_TOGETHER_PROMPT_VERSION, NPC_TOGETHER_SYSTEM, parseTogetherReply } from "../prompt.js";

/**
 * Together mode (owner, 2026-10-31): the NPC shares one world with a human companion. Its reply adds one protocol
 * label, SAY:, a line to the companion; everything else is the measured loop's protocol, read by parseNpcReply.
 * SAY text is pulled out by its literal leading label only -- never by reading what the line means.
 */
describe("NPC_TOGETHER_SYSTEM", () => {
  it("is its own prompt with its own version, and leaves the measured prompt alone", () => {
    expect(NPC_TOGETHER_SYSTEM).not.toBe(NPC_SYSTEM);
    expect(NPC_TOGETHER_PROMPT_VERSION).not.toBe(NPC_PROMPT_VERSION);
    expect(NPC_TOGETHER_SYSTEM).toContain("companion");
    expect(NPC_TOGETHER_SYSTEM).toContain("may be wrong");
    for (const label of ["SAY:", "PLAN:", "STEP:", "DONE:", "IMPOSSIBLE:"]) expect(NPC_TOGETHER_SYSTEM).toContain(label);
    // one shared world: nothing resets, so there is no ABANDON
    expect(NPC_TOGETHER_SYSTEM).not.toContain("ABANDON");
  });
});

describe("parseTogetherReply", () => {
  it("reads a SAY alone as talk with no step", () => {
    expect(parseTogetherReply("SAY: Could you hold the torch steady?")).toEqual({ kind: "say", say: "Could you hold the torch steady?" });
  });

  it("pulls the SAY out of a step reply and leaves the plan and step to parseNpcReply", () => {
    expect(parseTogetherReply("SAY: I'll soften the gum.\nPLAN: Gum on the screwdriver.\nSTEP: I chew the gum.")).toEqual({ kind: "step", plan: "Gum on the screwdriver.", step: "I chew the gum.", say: "I'll soften the gum." });
  });

  it("takes a SAY wherever it sits, with the lines that follow it up to the next label", () => {
    expect(parseTogetherReply("PLAN: Fish it out.\nSTEP: I press the gum on.\nSAY: Watch this.\nIt should hold.")).toEqual({ kind: "step", plan: "Fish it out.", step: "I press the gum on.", say: "Watch this.\nIt should hold." });
  });

  it("reads the label after markdown marks, in any case, as parseNpcReply does", () => {
    expect(parseTogetherReply("**Say:** hello")).toEqual({ kind: "say", say: "hello" });
  });

  it("joins several SAY lines", () => {
    expect(parseTogetherReply("SAY: one.\nSAY: two.")).toEqual({ kind: "say", say: "one.\ntwo." });
  });

  it("carries the SAY on DONE and IMPOSSIBLE", () => {
    expect(parseTogetherReply("SAY: That's it!\nDONE: the object is out.")).toEqual({ kind: "done", text: "the object is out.", say: "That's it!" });
    expect(parseTogetherReply("IMPOSSIBLE: nothing reaches.")).toEqual({ kind: "impossible", text: "nothing reaches." });
  });

  it("is a step without a say when there is no SAY", () => {
    expect(parseTogetherReply("STEP: I look.")).toEqual({ kind: "step", plan: "", step: "I look." });
  });

  it("is malformed when there is no protocol label at all", () => {
    expect(parseTogetherReply("I am thinking.")).toEqual({ kind: "malformed", text: "I am thinking." });
  });

  it("reads an unlabelled preamble before a lone SAY as talk, as parseNpcReply tolerates one before a STEP", () => {
    expect(parseTogetherReply("Sure.\nSAY: try the hinge first")).toEqual({ kind: "say", say: "try the hinge first" });
    expect(parseTogetherReply("Sure.\nSTEP: I look.")).toMatchObject({ kind: "step", step: "I look." });
  });

  it("is malformed on ABANDON: nothing resets in a shared world", () => {
    expect(parseTogetherReply("ABANDON: start again.")).toMatchObject({ kind: "malformed" });
  });

  it("is malformed when a SAY label has no words and nothing else follows", () => {
    expect(parseTogetherReply("SAY:")).toMatchObject({ kind: "malformed" });
    expect(parseTogetherReply("")).toMatchObject({ kind: "malformed" });
  });

  it("strips think blocks first", () => {
    expect(parseTogetherReply("<think>hm</think>SAY: hi")).toEqual({ kind: "say", say: "hi" });
  });
});
