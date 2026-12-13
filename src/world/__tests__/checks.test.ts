import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fixture } from "../__fixtures__/index.js";
import { checkWorld, checkWorldSets, renderChecksReport, WORLD_CHECKS_REPORT, WORLD_SETS } from "../checks.js";
import { PROBLEM_SETS } from "../../sets.js";

describe("checkWorld -- the validator's refusal or warnings for one stored world", () => {
  it("a valid world with no warnings", () => {
    const w = JSON.parse(JSON.stringify(fixture("macgyver-1253")));
    w.goal = { all: [{ entity: "vase", property: "leak", op: "<=", value: 2 }] };
    expect(checkWorld("macgyver-1253", w)).toEqual({ worldId: "macgyver-1253", refused: null, warnings: [] });
  });

  it("a refused world names its rule; a warned one lists its rules", () => {
    const met = JSON.parse(JSON.stringify(fixture("macgyver-1890")));
    met.goal = { all: [{ item: "torch", at: "you" }] };
    expect(checkWorld("x", met).refused).toMatch(/\[goal-not-already-met\]/);
    const max = JSON.parse(JSON.stringify(fixture("macgyver-1253")));
    max.items[0].properties.leak.value = 0;
    max.goal = { all: [{ entity: "vase", property: "leak", op: "==", value: 10 }] };
    expect(checkWorld("y", max).warnings.map((w) => w.rule)).toEqual(["goal-exact-max"]);
  });
});

describe("the sets checked", () => {
  it("are every problem set", () => {
    expect(WORLD_SETS).toEqual(PROBLEM_SETS);
  });
});

describe("the committed validator report", () => {
  it("renders a count per rule and a line per world that trips anything", () => {
    const text = renderChecksReport([
      { set: "tuning", rows: [checkWorld("macgyver-1890", fixture("macgyver-1890"))] },
    ]);
    expect(text).toContain("| tuning | 1 | 0 | 0 |");
    expect(text).toContain("No world trips a check.");
  });

  it(`${WORLD_CHECKS_REPORT} is current: regenerate it with npm run check-worlds`, () => {
    const committed = readFileSync(new URL(`../../../${WORLD_CHECKS_REPORT}`, import.meta.url), "utf8");
    expect(committed).toBe(renderChecksReport(checkWorldSets()));
  });
});
