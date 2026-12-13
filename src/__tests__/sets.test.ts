import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HELD_OUT_SETS, isProblemSet, PROBLEM_SETS, SET_SIZES, SET_USAGE } from "../sets.js";

const problemIds = (set: string): string[] =>
  (JSON.parse(readFileSync(new URL(`../../data/macgyver/${set}.json`, import.meta.url), "utf8")) as { problems: { id: string }[] }).problems.map((p) => p.id);

describe("the problem sets -- one list every command reads", () => {
  it("is tuning, held-out 1 and held-out 2; the held-out sets are the two drawn ones", () => {
    expect(PROBLEM_SETS).toEqual(["tuning", "heldout", "heldout2", "tuning2", "heldout3", "tuning3"]);
    expect(HELD_OUT_SETS).toEqual(["heldout", "heldout2", "heldout3"]);
    expect(SET_USAGE).toBe("tuning|heldout|heldout2|tuning2|heldout3|tuning3");
    expect(isProblemSet("heldout2")).toBe(true);
    expect(isProblemSet("both")).toBe(false);
    expect(isProblemSet(undefined)).toBe(false);
  });

  it("every set has its problems (48 in tuning2, 24 in the others), and no id is in two sets, and no later draw reuses the screen's", () => {
    const all = PROBLEM_SETS.flatMap((s) => problemIds(s));
    for (const s of PROBLEM_SETS) expect(problemIds(s), s).toHaveLength(SET_SIZES[s]);
    const screen = (JSON.parse(readFileSync(new URL("../../data/macgyver/screen-used.json", import.meta.url), "utf8")) as { ids: string[] }).ids;
    // tuning IS the screen's sample; every later draw excludes everything the screen used.
    for (const id of PROBLEM_SETS.filter((x) => x !== "tuning").flatMap((x) => problemIds(x))) expect(screen, id).not.toContain(id);
    expect(new Set(all).size).toBe(all.length);
  });
});
