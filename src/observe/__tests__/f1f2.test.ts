import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { loadWorld } from "../../world/load.js";
import { parseWorld } from "../../world/schema.js";
import { readState } from "../../world/state.js";
import { buildResolver } from "../../effects/mechanics.js";
import { renderOutcome } from "../observe.js";

beforeAll(() => initializeSchema());

function setup() {
  const w = fixture("macgyver-1890");
  w.items.push({ id: "knife", name: "the knife", description: "A knife.", at: "you", properties: { length: { value: 10, min: 0, max: 10, unit: "cm" }, cutting_edge: { value: 1, min: 0, max: 1, unit: "flag" } } });
  const loaded = loadWorld(parseWorld(w));
  const resolver = buildResolver(loaded);
  return { loaded, act: (m: string, p: Record<string, unknown>) => resolver.resolve({ gameId: loaded.gameId, mechanic: m, parameters: p }) };
}

describe("rendering F1 and F2 outcomes", () => {
  it("renders several targets that end up the same way as one sentence", () => {
    const { loaded, act } = setup();
    const before = readState(loaded);
    act("attach", { targets: ["torch", "spoon"], destination: "screwdriver" });
    expect(renderOutcome({ kind: "listed", effect: "attach", params: { targets: ["torch", "spoon"], destination: "screwdriver" } }, before, readState(loaded))).toBe(
      "The dim torch and the metal spoon are attached to the screwdriver."
    );
  });

  it("renders a cut into N pieces with the pieces' length", () => {
    const { loaded, act } = setup();
    const before = readState(loaded);
    act("cut", { target: "screwdriver", instrument: "knife", pieces: 4 });
    expect(renderOutcome({ kind: "listed", effect: "cut", params: { target: "screwdriver", instrument: "knife", pieces: 4 } }, before, readState(loaded))).toBe(
      "You cut the screwdriver into 4 pieces, each 5.5 cm long."
    );
  });

  it("renders a listed effect followed by its consequence", () => {
    const { loaded, act } = setup();
    const before = readState(loaded);
    act("attach", { target: "chewing_gum", destination: "screwdriver" });
    const after = readState(loaded);
    expect(
      renderOutcome({ kind: "listed", effect: "attach", params: { target: "chewing_gum", destination: "screwdriver" }, consequence: { kind: "improvised", entity: "chewing_gum", property: "sticky", tier: "moderate", amount: 1 } }, before, after)
    ).toBe("The piece of chewing gum is attached to the screwdriver. The piece of chewing gum's sticky stands at 0 on a 0 to 1 scale.");
  });
});

describe("G5 rendering: a no-change act reads as what is", () => {
  it("renders detaching a free thing as the thing being free", () => {
    const { loaded, act } = setup();
    const before = readState(loaded);
    act("detach", { target: "spoon" });
    expect(renderOutcome({ kind: "listed", effect: "detach", params: { target: "spoon" } }, before, readState(loaded))).toBe("The metal spoon is free.");
  });
});
