import { existsSync, readdirSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { replayWorld, REPLAY_WORLDS_DIR } from "../__fixtures__/replay.js";
import { parseWorld } from "../schema.js";
import { loadWorld } from "../load.js";
import { PROBLEM_SETS, SET_SIZES } from "../../sets.js";

beforeAll(() => initializeSchema());

const RUNS = new URL("../../../runs/", import.meta.url);

describe("replay worlds are pinned: each is exactly the world its run played", () => {
  const pinned = readdirSync(REPLAY_WORLDS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => readdirSync(new URL(`${d.name}/`, REPLAY_WORLDS_DIR)).map((f) => ({ run: d.name, file: f })));

  it("has the worlds every replay names", () => {
    expect(pinned.map((p) => `${p.run}/${p.file}`).sort()).toEqual(
      [
        "2026-10-16-tuning-1/macgyver-1850.json",
        "2026-10-17-tuning-2-merged/macgyver-1226.json",
        "2026-10-17-tuning-2-merged/macgyver-1259.json",
        "2026-10-17-tuning-2-merged/macgyver-1804.json",
        "2026-10-17-tuning-2-merged/macgyver-1890.json",
        "2026-10-17-tuning-4-full/macgyver-1627.json",
        "2026-10-17-tuning-4-full/macgyver-1850.json",
        "2026-10-17-tuning-4-full/macgyver-1890.json",
        "2026-10-17-tuning-4-full/macgyver-429.json",
        "2026-10-17-tuning-6-429/macgyver-429.json",
        "2026-10-17-tuning-8-429/macgyver-429.json",
        "2026-10-17-heldout-1891-rerun/macgyver-1891.json",
        "2026-10-17-heldout-1891-rerun2/macgyver-1891.json",
        "2026-10-17-heldout-4-1756/macgyver-1756.json",
        "2026-10-17-heldout-4-1756-rerun/macgyver-1756.json",
        "2026-10-18-tuning-10/macgyver-1402.json",
        "2026-10-18-tuning-14-regression/macgyver-1627.json",
        "2026-10-18-tuning-10/macgyver-1850.json",
        "2026-10-18-tuning-10/macgyver-359.json",
        "2026-10-18-tuning-10/macgyver-630.json",
        "2026-10-18-tuning-10/macgyver-652.json",
      ].sort()
    );
  });

  it.each(["2026-10-17-tuning-2-merged/1259", "2026-10-17-tuning-6-429/429"])("%s is the pre-re-author world, not the live one", (key) => {
    const [run, id] = key.split("/");
    const live = JSON.parse(readFileSync(new URL(`../../../data/worlds/tuning/macgyver-${id}.json`, import.meta.url), "utf8"));
    expect(replayWorld(run, id)).not.toEqual(live);
  });

  // The run logs are gitignored; where they are on disk, each fixture must equal its run's own run-start world.
  for (const { run, file } of pinned) {
    // A one-problem run logs at runs/<run>/macgyver-<id>.jsonl; a many-problem run at runs/<run>/<id>/macgyver-<id>.jsonl.
    const name = file.replace(/\.json$/, ".jsonl");
    const flat = new URL(`${run}/${name}`, RUNS);
    const log = existsSync(flat) ? flat : new URL(`${run}/${name.replace(/^macgyver-/, "").replace(/\.jsonl$/, "")}/${name}`, RUNS);
    it.runIf(existsSync(log))(`${run}/${file} equals the world in that run's log`, () => {
      const start = JSON.parse(readFileSync(log, "utf8").split("\n")[0]) as { type: string; world: unknown };
      expect(start.type).toBe("run-start");
      expect(JSON.parse(readFileSync(new URL(`${run}/${file}`, REPLAY_WORLDS_DIR), "utf8"))).toEqual(start.world);
    });
  }
});

describe("every authored world in data/ validates and loads into the engine", () => {
  for (const set of PROBLEM_SETS) {
    const dir = new URL(`../../../data/worlds/${set}/`, import.meta.url);
    // A drawn set with no worlds directory is not yet authored; once it exists it must hold every world.
    if (!existsSync(dir)) {
      it.skip(`${set}: not yet authored`, () => {});
      continue;
    }
    const files = readdirSync(dir).filter((f) => f.endsWith(".json") && !f.endsWith(".provenance.json") && f !== "summary.json");
    it(`${set}: all ${files.length} worlds, through parseWorld and loadWorld`, () => {
      expect(files.length).toBe(SET_SIZES[set]);
      for (const f of files) {
        const world = parseWorld(JSON.parse(readFileSync(new URL(f, dir), "utf8")));
        expect(() => loadWorld(world), f).not.toThrow();
      }
    });
  }
});
