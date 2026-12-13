import { describe, expect, it } from "vitest";
import { fixture } from "../../world/__fixtures__/index.js";
import { parseWorld, type World } from "../../world/schema.js";
import { AUDIT_CHECKLIST, AUDIT_COUNT, AUDIT_SEED, auditDir, pickAuditIds, renderAuditPage, structuralFlags } from "../audit.js";

const copy = (w: World): World => JSON.parse(JSON.stringify(w)) as World;

describe("pickAuditIds -- by a committed seed, not by eye", () => {
  it("takes 6 of the held-out ids, deterministically, from the seed alone", () => {
    const ids = Array.from({ length: 24 }, (_, i) => String(100 + i));
    const a = pickAuditIds(ids);
    expect(AUDIT_COUNT).toBe(6);
    expect(a).toHaveLength(6);
    expect(new Set(a).size).toBe(6);
    expect(pickAuditIds(ids)).toEqual(a);
    expect(Number.isInteger(AUDIT_SEED)).toBe(true);
    for (const id of a) expect(ids).toContain(id);
  });
});

describe("auditDir -- each held-out set's audit pages in their own place", () => {
  it("keeps held-out 1's at docs/audit and puts held-out 2's beneath it", () => {
    expect(auditDir("heldout")).toBe("docs/audit");
    expect(auditDir("heldout2")).toBe("docs/audit/heldout2");
  });
});

describe("structuralFlags -- shapes that can carry a leaked solution, read from structure only", () => {
  it("flags the 1890 fixture only for the gum's sticky: a property one item carries, improvisable outside the goal, with a single unconfirmed tier", () => {
    const flags = structuralFlags(parseWorld(fixture("macgyver-1890")));
    expect(flags.map((f) => f.kind).sort()).toEqual(["improvisable-not-in-goal", "property-on-one-item", "unconfirmed-top-tier"]);
  });

  it("flags a goal that names a join, an improvisable length, one ruling that can reach the goal, and an unconfirmed top tier", () => {
    const w = copy(fixture("macgyver-1253"));
    w.goal = { all: [{ item: "clay_piece", joinedTo: "vase", join: "inside" }] };
    w.items[0].properties.leak.improvisable = { tiers: [{ key: "major", cap: 10 }] };
    const kinds = structuralFlags(parseWorld(w)).map((f) => f.kind);
    expect(kinds).toContain("goal-names-a-join");
    expect(kinds).toContain("unconfirmed-top-tier");
    const v = copy(fixture("macgyver-1253"));
    v.items[0].properties.leak.improvisable = { tiers: [{ key: "moderate", cap: 10 }] };
    expect(structuralFlags(parseWorld(v)).map((f) => f.kind)).toContain("one-ruling-reaches-goal");
    const u = copy(fixture("macgyver-1890"));
    u.items[2].properties.length.improvisable = { tiers: [{ key: "minor", cap: 1 }] };
    expect(structuralFlags(parseWorld(u)).map((f) => f.kind)).toContain("improvisable-mechanic-key");
  });
});

describe("renderAuditPage -- the problem text beside the world, plainly", () => {
  it("shows the problem, every item with its place and properties, what is improvisable, the goal, and the flags", () => {
    const page = renderAuditPage(parseWorld(fixture("macgyver-1253")), { notes: ["A hand note."] });
    expect(page).toContain("# macgyver-1253");
    expect(page).toContain("> There's a small leak at the bottom of your ceramic living room vase.");
    expect(page).toContain("| vase | the ceramic vase | the living room |");
    expect(page).toContain("leak = 10 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤10 (needs confirmation)");
    expect(page).toContain("- the ceramic vase's leak <= 0");
    expect(page).toContain("## Structural flags");
    expect(page).toContain("- A hand note.");
  });
});

describe("renderAuditPage -- the ledger's checklist and the validator's warnings", () => {
  it("renders one checklist line per audit-kind lesson enforcement, tagged with its lesson id", () => {
    const page = renderAuditPage(parseWorld(fixture("macgyver-1253")));
    expect(page).toContain("## Authoring checklist (from data/authoring-lessons.json)");
    expect(AUDIT_CHECKLIST.length).toBeGreaterThan(0);
    for (const c of AUDIT_CHECKLIST) expect(page).toContain(`- [ ] **${c.lesson}** ${c.line}`);
  });

  it("lists the validator's warnings for the world, or none", () => {
    const clean = copy(fixture("macgyver-1253"));
    clean.goal = { all: [{ entity: "vase", property: "leak", op: "<=", value: 2 }] };
    expect(renderAuditPage(parseWorld(clean))).toContain("## Validator warnings\n\n- none");
    const w = copy(fixture("macgyver-1253"));
    w.items[0].properties.leak.value = 0;
    w.goal = { all: [{ entity: "vase", property: "leak", op: "==", value: 10 }] };
    expect(renderAuditPage(parseWorld(w))).toMatch(/## Validator warnings\n\n- \*\*goal-exact-max\*\* `goal: vase.leak == 10`/);
  });
});
