import { describe, expect, it } from "vitest";
import { fixture } from "../../world/__fixtures__/index.js";
import { parseWorld, VALIDATOR_RULES } from "../../world/schema.js";
import { AUDIT_CHECKLIST, renderAuditPage } from "../../audit/audit.js";
import { AUTHORING_LESSONS, ledgerHash, lessonsById, parseLedger, renderLessonsSection, type Ledger } from "../lessons.js";
import { AUTHOR_PROMPT_VERSION, AUTHOR_SYSTEM, promptVersionFor } from "../prompt.js";

/**
 * The lessons ledger (`data/authoring-lessons.json`) is the one place an authoring correction lives.
 * These are its guards: a lesson that is in the ledger is in the prompt every future world is authored
 * from, and is enforced -- by a validator rule that exists, or by an audit line the audit pages show.
 */
const copy = (l: Ledger): Ledger => JSON.parse(JSON.stringify(l)) as Ledger;

describe("the ledger -- every lesson, with where it came from", () => {
  it("holds L1 to L18, each id once (L19 retracted 2026-11-06: written for a fault that was not there)", () => {
    const ids = AUTHORING_LESSONS.lessons.map((l) => l.id);
    expect(ids).toEqual(["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8", "L9", "L10", "L11", "L12", "L13", "L14", "L15", "L16", "L17", "L18"]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("records each lesson's source: the problems it came from and the date", () => {
    for (const l of AUTHORING_LESSONS.lessons) {
      expect(l.source.problems.length, l.id).toBeGreaterThan(0);
      expect(l.source.date, l.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("a lesson's source set is any problem set, and nothing else", () => {
    const h2 = copy(AUTHORING_LESSONS);
    h2.lessons[0].source.set = "heldout2" as Ledger["lessons"][number]["source"]["set"];
    expect(() => parseLedger(h2)).not.toThrow();
    const other = copy(AUTHORING_LESSONS);
    other.lessons[0].source.set = "screen" as Ledger["lessons"][number]["source"]["set"];
    expect(() => parseLedger(other)).toThrow(/set/);
  });

  it("refuses a lesson with no enforcement, a repeated id, or an id that is not L<n>", () => {
    const none = copy(AUTHORING_LESSONS);
    none.lessons[0].enforcement = [];
    expect(() => parseLedger(none)).toThrow(/enforcement/);
    const twice = copy(AUTHORING_LESSONS);
    twice.lessons[1].id = "L1";
    expect(() => parseLedger(twice)).toThrow(/L1/);
    const bad = copy(AUTHORING_LESSONS);
    bad.lessons[0].id = "fix the shelf";
    expect(() => parseLedger(bad)).toThrow(/id/);
  });
});

describe("L18: a person's own body is not a loose item", () => {
  const l18 = AUTHORING_LESSONS.lessons.find((l) => l.id === "L18");

  it("is enforced by an audit line only -- a validator rule cannot read prose", () => {
    expect(l18?.enforcement.map((e) => e.kind)).toEqual(["audit"]);
  });

  it("says a body part is never a loose item, that how it feels is the person's, and that no part is invented from a name or gender", () => {
    const t = l18?.promptText ?? "";
    expect(t).toMatch(/own body/i);
    expect(t).toMatch(/never a loose item/i);
    expect(t).toMatch(/pain|hurt/i);
    expect(t).toMatch(/person/i);
    expect(t).toMatch(/gender/i);
  });
});

describe("guard: every lesson is in the prompt", () => {
  it.each(AUTHORING_LESSONS.lessons.map((l) => [l.id, l] as const))("%s's prompt text appears in the generated AUTHOR_SYSTEM", (_id, lesson) => {
    expect(AUTHOR_SYSTEM).toContain(lesson.promptText);
  });

  it("the prompt is the base text plus the lessons section, nothing else", () => {
    expect(AUTHOR_SYSTEM.endsWith(renderLessonsSection(AUTHORING_LESSONS))).toBe(true);
  });
});

describe("guard: every lesson is enforced", () => {
  it.each(AUTHORING_LESSONS.lessons.map((l) => [l.id, l] as const))("%s has at least one enforcement entry", (_id, lesson) => {
    expect(lesson.enforcement.length).toBeGreaterThan(0);
  });

  it("every validator-kind enforcement names a rule the validator has", () => {
    for (const l of AUTHORING_LESSONS.lessons)
      for (const e of l.enforcement) if (e.kind === "validator") expect(Object.keys(VALIDATOR_RULES), `${l.id}: ${e.rule}`).toContain(e.rule);
  });

  it("every validator rule belongs to a lesson (no rule outside the ledger)", () => {
    const cited = AUTHORING_LESSONS.lessons.flatMap((l) => l.enforcement.flatMap((e) => (e.kind === "validator" ? [e.rule] : [])));
    for (const rule of Object.keys(VALIDATOR_RULES)) expect(cited, rule).toContain(rule);
  });

  it("every audit-kind line appears in the checklist the audit pages render", () => {
    const page = renderAuditPage(parseWorld(fixture("macgyver-1253")));
    const lines = AUTHORING_LESSONS.lessons.flatMap((l) => l.enforcement.flatMap((e) => (e.kind === "audit" ? [e.checklistLine] : [])));
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(AUDIT_CHECKLIST.map((c) => c.line)).toContain(line);
      expect(page).toContain(line);
    }
  });
});

describe("the prompt version carries the ledger", () => {
  it("is draft-4 (the 'under' join) and names the ledger's hash", () => {
    expect(AUTHOR_PROMPT_VERSION).toMatch(/^draft-4 /);
    expect(AUTHOR_PROMPT_VERSION).toContain(`ledger ${ledgerHash(AUTHORING_LESSONS)}`);
  });

  it("changes when any lesson changes, and not when only the file's layout does", () => {
    const changed = copy(AUTHORING_LESSONS);
    changed.lessons[2].promptText += " Also this.";
    expect(promptVersionFor(changed)).not.toBe(AUTHOR_PROMPT_VERSION);
    const source = copy(AUTHORING_LESSONS);
    source.lessons[0].source.date = "2026-01-01";
    expect(promptVersionFor(source)).not.toBe(AUTHOR_PROMPT_VERSION);
    expect(promptVersionFor(copy(AUTHORING_LESSONS))).toBe(AUTHOR_PROMPT_VERSION);
  });

  it("lessonsById finds known lessons and refuses an unknown or repeated id", () => {
    expect(lessonsById(["L2", "L5"]).map((l) => l.id)).toEqual(["L2", "L5"]);
    expect(() => lessonsById(["L99"])).toThrow(/L99/);
    expect(() => lessonsById(["L2", "L2"])).toThrow(/L2/);
    expect(() => lessonsById([])).toThrow(/at least one/);
  });
});
