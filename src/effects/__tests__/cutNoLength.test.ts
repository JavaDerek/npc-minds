import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { replayWorld } from "../../world/__fixtures__/replay.js";
import { loadWorld } from "../../world/load.js";
import { readState } from "../../world/state.js";
import { buildResolver } from "../mechanics.js";

beforeAll(() => initializeSchema());

/**
 * A thing with no declared length can still be cut (tuning 1850, run 10: "cut the large blue tarp into several long,
 * thin strips" with the pruning shears was refused no-length, because the authored tarp declares no length; the
 * strips-flapping-in-the-wind plan never started). Length only sizes the pieces; the pieces of a thing with none
 * carry its other values and no length either.
 */
describe("cutting a thing that declares no length", () => {
  it("REPLAY 1850: the tarp cut into 6 strips makes 5 new pieces beside it, none with a length", () => {
    const loaded = loadWorld(replayWorld("2026-10-18-tuning-10", "1850"));
    buildResolver(loaded).resolve({ gameId: loaded.gameId, mechanic: "cut", parameters: { target: "blue_tarp", pieces: 6, instrument: "pruning_shears" } });
    const pieces = readState(loaded).items.filter((i) => i.origin === "blue_tarp");
    expect(pieces).toHaveLength(5);
    for (const p of pieces) expect(p.props.length).toBeUndefined();
  });

  it("and without a count, one piece comes off", () => {
    const loaded = loadWorld(replayWorld("2026-10-18-tuning-10", "1850"));
    buildResolver(loaded).resolve({ gameId: loaded.gameId, mechanic: "cut", parameters: { target: "blue_tarp", instrument: "pruning_shears", degree: "slight" } });
    expect(readState(loaded).items.filter((i) => i.origin === "blue_tarp")).toHaveLength(1);
  });
});
