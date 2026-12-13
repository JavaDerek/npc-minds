import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { loadWorld } from "../../world/load.js";
import { readState } from "../../world/state.js";
import { buildResolver } from "../../effects/mechanics.js";
import { renderState } from "../observe.js";

beforeAll(() => initializeSchema());

describe("a withheld value stays withheld on every piece cut from its thing", () => {
  it("tuning 1402 (run 10, attempt 2): after the candle is cut, no piece shows the judged upright support", () => {
    const loaded = loadWorld(replayWorld("2026-10-18-tuning-10", "1402"));
    const resolver = buildResolver(loaded);
    resolver.resolve({ gameId: loaded.gameId, mechanic: "cut", parameters: { target: "wax_candle", pieces: 2 } });
    const state = readState(loaded);
    expect(state.items.filter((i) => i.origin === "wax_candle").length).toBeGreaterThanOrEqual(1);
    const records = renderState(state, { hideValues: new Set(["wax_candle.upright_support"]) });
    expect(records).not.toContain("upright support");
    // ...and nothing else is withheld: the pieces' lengths still show.
    expect(records).toMatch(/piece 1, length/);
  });
});
