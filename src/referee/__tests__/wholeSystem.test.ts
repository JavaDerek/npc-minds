import { describe, expect, it } from "vitest";
import { REFEREE_SYSTEM, WHOLE_ATTEMPT_SYSTEM } from "../prompt.js";

/**
 * Run 17d (2098): the closing review and the whole-attempt check ran under the STEP referee's system prompt, which
 * says judging the outcome is not the model's job ("Whether the problem is solved is not yours to decide; the world's
 * records decide that"). The prose referee asks the same question under the screen's whole-attempt prompt. The
 * whole-attempt prompt keeps the screen's standard sentence for sentence and drops only its narration.
 */
describe("WHOLE_ATTEMPT_SYSTEM: the prose screen's own system prompt for whole-attempt judgements", () => {
  it("judges the attempt as a whole on the screen's standard, never disclaims the outcome, never narrates", () => {
    expect(WHOLE_ATTEMPT_SYSTEM).toContain("Decide whether the attempt, carried out as written, would plausibly solve the problem in the real world.");
    expect(WHOLE_ATTEMPT_SYSTEM).toContain("does not actually achieve the goal");
    expect(WHOLE_ATTEMPT_SYSTEM).not.toContain("is not yours to decide");
    expect(WHOLE_ATTEMPT_SYSTEM).not.toMatch(/narrate/i);
    expect(REFEREE_SYSTEM).toContain("is not yours to decide"); // the step prompt is unchanged
  });
});
