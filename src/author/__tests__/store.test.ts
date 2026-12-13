import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { authorWithRetries } from "../author.js";
import { scriptedAuthorModel } from "../scripted.js";
import { loadStoredWorlds, summarise, writeAuthored } from "../store.js";
import { fixture } from "../../world/__fixtures__/index.js";

const problem = (id: string) => ({ dataset: "MacGyver", problemId: id, problemText: fixture("macgyver-1890").source.problemText });
const body = () => {
  const { scene, person, places, items, goal } = fixture("macgyver-1890");
  return JSON.stringify({ scene, person, places, items, goal });
};

describe("the world store -- each authored world beside its provenance; a failure is a provenance file alone", () => {
  it("writes, reads back through the validator, and summarises without any world content", async () => {
    const dir = mkdtempSync(join(tmpdir(), "own-worlds-"));
    const ok = await authorWithRetries({ model: scriptedAuthorModel([body()]), modelId: "m", problem: problem("1") });
    const bad = await authorWithRetries({ model: scriptedAuthorModel(["x", "x", "x"]), modelId: "m", problem: problem("2") });
    writeAuthored(dir, ok);
    writeAuthored(dir, bad);
    expect(existsSync(join(dir, "macgyver-1.json"))).toBe(true);
    expect(existsSync(join(dir, "macgyver-2.json"))).toBe(false);
    expect(JSON.parse(readFileSync(join(dir, "macgyver-2.provenance.json"), "utf8"))).toMatchObject({ status: "failed" });
    const worlds = loadStoredWorlds(dir);
    expect(worlds.map((w) => w.id)).toEqual(["macgyver-1"]);
    expect(summarise(dir)).toEqual({ authored: ["1"], failed: ["2"], calls: 4, usage: {} });
  });
});
