import { describe, expect, it } from "vitest";
import { HELDOUT_COUNT, HELDOUT_SEED, buildDrawArtifacts } from "../draw.js";
import { loadProblems } from "../macgyver.js";

function syntheticSheet(n: number): unknown {
  const rows = Array.from({ length: n }, (_, i) => ({
    A: String(1000 + i),
    B: `problem ${i}`,
    C: i % 6 === 0 ? "No" : "Yes",
    D: i % 9 === 0 ? "conventional" : "unconventional",
    F: i % 2 === 0 ? "efficient" : "infeasible",
  }));
  return { "xl/worksheets/sheet1.xml": [{ A: "ID" }, ...rows] };
}

describe("buildDrawArtifacts", () => {
  const problems = loadProblems(syntheticSheet(400));
  const artifacts = buildDrawArtifacts(problems, "sha256:test");

  it("uses a new seed, distinct from the screen's", () => {
    expect(HELDOUT_SEED).not.toBe(20261015);
    expect(artifacts.heldout.seed).toBe(HELDOUT_SEED);
    expect(artifacts.heldout.problems).toHaveLength(HELDOUT_COUNT);
    expect(HELDOUT_COUNT).toBe(24);
  });

  it("never overlaps anything the screen used", () => {
    const used = new Set(artifacts.screenUsed.ids);
    expect(artifacts.screenUsed.ids).toHaveLength(112);
    for (const p of artifacts.heldout.problems) expect(used.has(p.id)).toBe(false);
  });

  it("records the tuning list as the screen's 24, ids and problem text only", () => {
    expect(artifacts.tuning.problems).toHaveLength(24);
    expect(Object.keys(artifacts.tuning.problems[0]).sort()).toEqual(["id", "problem"]);
    expect(Object.keys(artifacts.heldout.problems[0]).sort()).toEqual(["id", "problem"]);
    expect(artifacts.tuning.seed).toBe(20261015);
  });

  it("names its source sheet by hash so a later reader can check it drew from the same file", () => {
    expect(artifacts.heldout.sourceSha256).toBe("sha256:test");
    expect(artifacts.tuning.sourceSha256).toBe("sha256:test");
  });
});
