import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { loadWorld } from "../../world/load.js";
import { parseWorld, type World } from "../../world/schema.js";
import { readState } from "../../world/state.js";
import { renderState } from "../observe.js";
import { fixture } from "../../world/__fixtures__/index.js";

beforeAll(() => initializeSchema());

const tuning = (id: string): World => parseWorld(JSON.parse(readFileSync(new URL(`../../../data/worlds/tuning/macgyver-${id}.json`, import.meta.url), "utf8")));

describe("every place is rendered, with its distance, even when nothing is in it", () => {
  it("names 429's empty flower beds and how far they lie (in 5 runs no observation or review record ever mentioned them)", () => {
    const text = renderState(readState(loadWorld(tuning("429"))));
    expect(text).toContain("Places beyond your reach: the flower beds (200 cm).");
  });

  it("keeps the line for a place with things in it, and lists only the empty ones as places", () => {
    const loaded = loadWorld(parseWorld(fixture("macgyver-1890")));
    const text = renderState(readState(loaded));
    expect(text).toContain("In the bed springs, 20 cm beyond your reach: the small object.");
    expect(text).not.toContain("Places beyond your reach");
  });
});
