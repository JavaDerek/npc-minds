import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { SCREEN_SEED, drawHeldOut, loadProblems, screenSample, usedIds, type MacGyverProblem } from "../macgyver.js";

/** The ids the 2026-10-15 screen itself recorded (`out-screen/manifest-screen.json`'s `problems` and
 *  `calibration`, and the order of `calibration-v2-B.jsonl`). Copied from those files, never from this
 *  repository's own output, so the reproduction test below cannot be circular. */
const SCREEN_PROBLEMS = ["1402", "652", "630", "1376", "1226", "429", "1627", "1633", "359", "344", "1902", "623", "915", "1641", "1180", "1804", "1259", "2095", "1890", "1967", "1583", "1850", "1827", "1253", "1154", "1964", "1794", "528", "2043", "995", "540", "1740"];
const SCREEN_CAL_A = ["1391", "327", "1750", "1062", "1386", "1468", "738", "358", "474", "543", "1425", "2029", "1998", "709", "441", "1481", "1722", "418", "604", "515", "772", "1971", "502", "1762", "2013", "1319", "1852", "346", "1935", "2023", "767", "1552", "1043", "1416", "1353", "1011", "640", "1431", "388", "1157"];
const SCREEN_CAL_B = ["452", "1947", "1401", "1906", "1165", "2007", "1571", "1626", "440", "1022", "882", "471", "1039", "661", "1185", "1711", "1524", "1829", "1989", "873", "1124", "1598", "1083", "1771", "1832", "446", "1779", "1723", "629", "2071", "1466", "1579", "804", "1323", "602", "2075", "974", "949", "1816", "402"];

/** The sheet is raw material kept outside the repository (CLAUDE.md, "Data"): named by MACGYVER_JSON, or found under
 *  OWN_RAW. With neither set there is no dataset and the reproduction block below is skipped. */
const DATASET = process.env.MACGYVER_JSON ?? (process.env.OWN_RAW ? join(process.env.OWN_RAW, "2026-10-15-npc-screens/screen/macgyver.json") : "");

function sheet(rows: Record<string, string>[]): unknown {
  return { "xl/worksheets/sheet1.xml": [{ A: "ID", B: "Problem", C: "Solvable?", D: "Unconventional?", E: "Solution", F: "Label" }, ...rows] };
}

describe("loadProblems -- screen.py's load_problems, field for field", () => {
  it("skips the header, drops rows with no problem text, and reads the four columns the screen reads", () => {
    const problems = loadProblems(
      sheet([
        { A: "1", B: "Problem one", C: "Yes", D: "unconventional", E: "a<br>b", F: "efficient" },
        { A: "2", B: "", C: "Yes" },
        { A: "3", B: "Problem three", C: "No", D: "conventional" },
      ])
    );
    expect(problems).toEqual<MacGyverProblem[]>([
      { id: "1", problem: "Problem one", solvable: true, unconventional: true, gpt4Solution: "a<br>b", label: "efficient" },
      { id: "3", problem: "Problem three", solvable: false, unconventional: false, gpt4Solution: "", label: null },
    ]);
  });
});

describe("drawHeldOut", () => {
  it("draws only solvable unconventional problems the screen never used, and is deterministic by seed", () => {
    const rows = Array.from({ length: 60 }, (_, i) => ({ A: String(i), B: `p${i}`, C: i % 5 === 0 ? "No" : "Yes", D: i % 7 === 0 ? "conventional" : "unconventional" }));
    const problems = loadProblems(sheet(rows));
    const used = new Set(["1", "2", "3"]);
    const a = drawHeldOut(problems, used, 99, 10);
    expect(a).toHaveLength(10);
    for (const p of a) {
      expect(p.solvable && p.unconventional).toBe(true);
      expect(used.has(p.id)).toBe(false);
    }
    expect(drawHeldOut(problems, used, 99, 10).map((p) => p.id)).toEqual(a.map((p) => p.id));
    expect(drawHeldOut(problems, used, 100, 10).map((p) => p.id)).not.toEqual(a.map((p) => p.id));
  });
});

describe.runIf(existsSync(DATASET))("against the real MacGyver sheet the screen ran on", () => {
  // Read in a hook, never in the body: a skipped block's body still runs while tests are collected.
  let problems: MacGyverProblem[] = [];
  beforeAll(() => {
    problems = loadProblems(JSON.parse(readFileSync(DATASET, "utf8")));
  });

  it("reproduces screen.py's sample() exactly: 24 solvable + 8 unsolvable, calibration A and B", () => {
    expect(SCREEN_SEED).toBe(20261015);
    const s = screenSample(problems);
    expect(s.chosen.map((p) => p.id)).toEqual(SCREEN_PROBLEMS);
    expect(s.calibrationA.map((p) => p.id)).toEqual(SCREEN_CAL_A);
    expect(s.calibrationB.map((p) => p.id)).toEqual(SCREEN_CAL_B);
    expect(s.tuning.map((p) => p.id)).toEqual(SCREEN_PROBLEMS.slice(0, 24));
  });

  it("counts every id the screen touched (32 + 40 + 40, no overlaps)", () => {
    expect(usedIds(screenSample(problems)).size).toBe(112);
  });
});
