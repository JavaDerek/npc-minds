import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { fixture } from "../../world/__fixtures__/index.js";
import type { RefereeModel } from "../../referee/transport.js";
import { parseWorld, type World } from "../../world/schema.js";
import { AUDIT_VOTES, AUDITOR_MODEL_ID, AUDITOR_SYSTEM, AUDITOR_VERSION, auditByMajority, auditWorld, buildAuditPrompt, parseAuditReply, worldHash, worldText } from "../chair.js";
import { loadStoredWorlds } from "../../author/store.js";
import type { OwnerRuling } from "../records.js";
import { AUTHORING_LESSONS, ledgerHash } from "../../author/lessons.js";
import { PROBLEM_SETS } from "../../sets.js";
import { auditRows, writeOwnerRulings, WORLD_AUDITS_REPORT, assertAudited, auditStatus, failedForReauthor, readAuditRecord, renderAuditReport, writeAuditRecord, type AuditRecord } from "../records.js";

const CHECKLIST = [
  { lesson: "L2", line: "No thing is declared twice." },
  { lesson: "L12", line: "No name or description states a condition an act could change." },
];
const world = (): World => JSON.parse(JSON.stringify(fixture("macgyver-1890"))) as World;
const pass = (lesson: string) => ({ lesson, verdict: "pass" });
const reply = (entries: unknown[]) => JSON.stringify(entries);
const scripted = (texts: string[]): RefereeModel & { calls: { system: string; prompt: string }[] } => {
  const calls: { system: string; prompt: string }[] = [];
  const fn = (async (req: { system: string; prompt: string }) => {
    calls.push(req);
    const text = texts.shift();
    if (text === undefined) throw new Error("scripted auditor: no more replies");
    return { text, meta: { cliModels: [AUDITOR_MODEL_ID] } };
  }) as unknown as RefereeModel & { calls: { system: string; prompt: string }[] };
  fn.calls = calls;
  return fn;
};
/** A quote that is verbatim in the fixture's own text: its first item's name. */
const quoteFrom = (w: World) => w.items[0].name;

describe("the audit prompt -- the problem, the world as stored, and every checklist line by lesson id", () => {
  it("carries the problem text, the world's JSON verbatim, and each line under its id", () => {
    const w = world();
    const prompt = buildAuditPrompt(w, CHECKLIST);
    expect(prompt).toContain(w.source.problemText);
    expect(prompt).toContain(worldText(w));
    expect(prompt).toContain("[L2] No thing is declared twice.");
    expect(prompt).toContain("[L12] No name or description states a condition an act could change.");
  });

  it("tells the auditor how to read the world format: what improvisable, tiers and a goal's op mean", () => {
    for (const term of ['"improvisable"', "tiers", '"op"', '"at"', "places"]) expect(AUDITOR_SYSTEM).toContain(term);
  });

  it("is pinned to the referee's model id, never an alias", () => {
    expect(AUDITOR_MODEL_ID).toBe("claude-sonnet-5-5");
  });
});

describe("parseAuditReply -- closed keys, one verdict per line, every FAIL quoting the world verbatim", () => {
  const w = world();
  it("reads a verdict for every line", () => {
    const r = parseAuditReply(reply([pass("L2"), { lesson: "L12", verdict: "fail", quote: quoteFrom(w) }]), CHECKLIST, w);
    expect(r).toEqual({ ok: true, results: [{ lesson: "L2", verdict: "pass" }, { lesson: "L12", verdict: "fail", quote: quoteFrom(w) }] });
  });

  it("refuses a missing line, an unknown or repeated lesson, or a verdict outside pass/fail", () => {
    expect(parseAuditReply(reply([pass("L2")]), CHECKLIST, w)).toMatchObject({ ok: false, error: expect.stringMatching(/L12/) });
    expect(parseAuditReply(reply([pass("L2"), pass("L12"), pass("L99")]), CHECKLIST, w)).toMatchObject({ ok: false, error: expect.stringMatching(/L99/) });
    expect(parseAuditReply(reply([pass("L2"), pass("L2"), pass("L12")]), CHECKLIST, w)).toMatchObject({ ok: false, error: expect.stringMatching(/twice/) });
    expect(parseAuditReply(reply([pass("L2"), { lesson: "L12", verdict: "mostly" }]), CHECKLIST, w)).toMatchObject({ ok: false, error: expect.stringMatching(/verdict/) });
    expect(parseAuditReply("I think it is fine.", CHECKLIST, w)).toMatchObject({ ok: false, error: expect.stringMatching(/JSON/) });
  });

  it("refuses a FAIL with no quote, or a quote that is not verbatim in the world", () => {
    expect(parseAuditReply(reply([pass("L2"), { lesson: "L12", verdict: "fail" }]), CHECKLIST, w)).toMatchObject({ ok: false, error: expect.stringMatching(/quote/) });
    expect(parseAuditReply(reply([pass("L2"), { lesson: "L12", verdict: "fail", quote: "a deflated basketball" }]), CHECKLIST, w)).toMatchObject({
      ok: false,
      error: expect.stringMatching(/verbatim/),
    });
  });
});

describe("auditWorld -- the chair: pass only when every line passes; an unreadable reply is retried, then an error", () => {
  it("passes a world whose every line passes, in one call", async () => {
    const model = scripted([reply([pass("L2"), pass("L12")])]);
    const r = await auditWorld({ model, world: world(), checklist: CHECKLIST });
    expect(r.verdict).toBe("pass");
    expect(r.calls).toHaveLength(1);
  });

  it("fails a world when any line fails, and names the lesson", async () => {
    const w = world();
    const r = await auditWorld({ model: scripted([reply([pass("L2"), { lesson: "L12", verdict: "fail", quote: quoteFrom(w) }])]), world: w, checklist: CHECKLIST });
    expect(r.verdict).toBe("fail");
    expect(r.results.filter((x) => x.verdict === "fail").map((x) => x.lesson)).toEqual(["L12"]);
  });

  it("re-asks with the reason when a reply is refused, and gives up as an error after three calls", async () => {
    const model = scripted(["no json", reply([pass("L2"), pass("L12")])]);
    const ok = await auditWorld({ model, world: world(), checklist: CHECKLIST });
    expect(ok.verdict).toBe("pass");
    expect(model.calls[1].prompt).toContain("refused");
    const bad = await auditWorld({ model: scripted(["x", "y", "z"]), world: world(), checklist: CHECKLIST });
    expect(bad.verdict).toBe("error");
    expect(bad.calls).toHaveLength(3);
  });

  it("records a transport failure as an error, not a pass", async () => {
    const r = await auditWorld({ model: scripted([]), world: world(), checklist: CHECKLIST });
    expect(r.verdict).toBe("error");
  });
});

describe("auditByMajority -- three independent audits; a line fails only when two of them fail it", () => {
  const w = world();
  const failL12 = reply([pass("L2"), { lesson: "L12", verdict: "fail", quote: quoteFrom(w) }]);
  const passAll = reply([pass("L2"), pass("L12")]);

  it("takes three votes", () => {
    expect(AUDIT_VOTES).toBe(3);
  });

  it("fails a line two of three votes fail, and keeps every vote", async () => {
    const r = await auditByMajority({ model: scripted([failL12, passAll, failL12]), world: w, checklist: CHECKLIST });
    expect(r.verdict).toBe("fail");
    expect(r.results).toEqual([{ lesson: "L2", verdict: "pass" }, { lesson: "L12", verdict: "fail", quote: quoteFrom(w) }]);
    expect(r.votes.map((v) => v.verdict)).toEqual(["fail", "pass", "fail"]);
  });

  it("passes a line only one vote fails: one noisy call neither passes nor blocks a world", async () => {
    const r = await auditByMajority({ model: scripted([failL12, passAll, passAll]), world: w, checklist: CHECKLIST });
    expect(r.verdict).toBe("pass");
  });

  it("needs two readable votes: one error is outvoted, two are an error", async () => {
    const oneBad = await auditByMajority({ model: scripted(["x", "y", "z", passAll, passAll]), world: w, checklist: CHECKLIST });
    expect(oneBad.verdict).toBe("pass");
    const twoBad = await auditByMajority({ model: scripted(["x", "y", "z", "x", "y", "z", passAll]), world: w, checklist: CHECKLIST });
    expect(twoBad.verdict).toBe("error");
  });
});

describe("audit records -- tied to the exact world and ledger they judged", () => {
  const record = (w: World, verdict: AuditRecord["verdict"], extra: Partial<AuditRecord> = {}): AuditRecord => ({
    worldId: w.id,
    set: "tuning",
    worldHash: worldHash(w),
    ledgerHash: "LEDGER",
    auditorVersion: AUDITOR_VERSION,
    auditor: AUDITOR_MODEL_ID,
    at: "2026-10-18T00:00:00Z",
    verdict,
    results: verdict === "fail" ? [{ lesson: "L12", verdict: "fail", quote: quoteFrom(w) }, { lesson: "L2", verdict: "pass" }] : [{ lesson: "L2", verdict: "pass" }],
    calls: [],
    votes: [],
    ...extra,
  });

  it("a pass is current only for the same world and the same ledger", () => {
    const w = world();
    expect(auditStatus(record(w, "pass"), w, "LEDGER")).toBe("pass");
    expect(auditStatus(undefined, w, "LEDGER")).toBe("missing");
    expect(auditStatus(record(w, "pass"), w, "NEWER")).toBe("stale");
    const changed = world();
    changed.items[0].description = "changed";
    expect(auditStatus(record(w, "pass"), changed, "LEDGER")).toBe("stale");
    expect(auditStatus(record(w, "fail"), w, "LEDGER")).toBe("fail");
    expect(auditStatus(record(w, "pass", { auditorVersion: "older-auditor" }), w, "LEDGER")).toBe("stale");
  });

  it("an owner's ruling turns a fail into 'ruled' only when it covers every failed lesson, for this exact world", () => {
    const w = world();
    const ruling = (lessons: string[], hash = worldHash(w)): OwnerRuling => ({ worldId: w.id, worldHash: hash, lessons, by: "Derek", date: "2026-10-18", reason: "the name echoes the problem" });
    expect(auditStatus(record(w, "fail"), w, "LEDGER", [ruling(["L12"])])).toBe("ruled");
    expect(auditStatus(record(w, "fail"), w, "LEDGER", [ruling(["L2"])])).toBe("fail");
    expect(auditStatus(record(w, "fail"), w, "LEDGER", [ruling(["L12"], "another-world")])).toBe("fail");
    expect(auditStatus(record(w, "error"), w, "LEDGER", [ruling(["L12"])])).toBe("error");
  });

  it("round-trips through data/audits/<set>/<world id>.json", () => {
    const root = mkdtempSync(join(tmpdir(), "own-audit-"));
    const w = world();
    writeAuditRecord(root, record(w, "pass"));
    expect(readAuditRecord(root, "tuning", w.id)).toEqual(record(w, "pass"));
    expect(readAuditRecord(root, "tuning", "macgyver-0")).toBeUndefined();
  });

  it("assertAudited refuses play unless every world has a current pass, naming each one that does not", () => {
    const root = mkdtempSync(join(tmpdir(), "own-audit-"));
    const a = world();
    const b = parseWorldCopy("macgyver-1253");
    writeAuditRecord(root, record(a, "pass"));
    expect(() => assertAudited(root, "tuning", [a], "LEDGER")).not.toThrow();
    expect(() => assertAudited(root, "tuning", [a, b], "LEDGER")).toThrow(/macgyver-1253 \(missing\)/);
    writeAuditRecord(root, { ...record(b, "fail"), worldId: b.id, worldHash: worldHash(b) });
    expect(() => assertAudited(root, "tuning", [a, b], "LEDGER")).toThrow(/macgyver-1253 \(fail: L12\)/);
    writeOwnerRulings(root, "tuning", [{ worldId: b.id, worldHash: worldHash(b), lessons: ["L12"], by: "Derek", date: "2026-10-18", reason: "x" }]);
    expect(() => assertAudited(root, "tuning", [a, b], "LEDGER")).not.toThrow();
  });

  it("failedForReauthor lists the failing problems and the union of the lessons they failed, nothing else", () => {
    const a = world();
    const rows = [
      { set: "tuning", world: a, record: record(a, "fail"), status: "fail" as const },
      { set: "tuning", world: a, record: { ...record(a, "fail"), results: [{ lesson: "L2", verdict: "fail" as const, quote: quoteFrom(a) }] }, status: "fail" as const },
    ];
    expect(failedForReauthor(rows)).toEqual([{ problemIds: ["1890"], lessons: ["L12", "L2"] }]);
  });

  it("failedForReauthor splits the failing problems into batches of at most six, each citing its own lessons", () => {
    const rows = Array.from({ length: 8 }, (_, i) => {
      const w = world();
      w.source.problemId = String(100 + i);
      const lesson = i < 6 ? "L12" : "L13";
      return { set: "tuning", world: w, record: { ...record(w, "fail"), results: [{ lesson, verdict: "fail" as const, quote: quoteFrom(w) }] }, status: "fail" as const };
    });
    expect(failedForReauthor(rows)).toEqual([
      { problemIds: ["100", "101", "102", "103", "104", "105"], lessons: ["L12"] },
      { problemIds: ["106", "107"], lessons: ["L13"] },
    ]);
  });

  it("the report gives counts per set and the failing lesson ids per world, never a quote", () => {
    const a = world();
    const text = renderAuditReport([{ set: "tuning", rows: [{ set: "tuning", world: a, record: record(a, "fail"), status: "fail" }] }]);
    expect(text).toContain("| tuning | 1 | 0 | 0 | 1 | 0 | 0 |");
    expect(text).toContain("tuning/macgyver-1890** fail: L12");
    expect(text).not.toContain(quoteFrom(a));
  });
});

function parseWorldCopy(name: "macgyver-1253"): World {
  return JSON.parse(JSON.stringify(fixture(name))) as World;
}

describe("the committed audit report", () => {
  it("docs/world-audits.md is current: regenerate it with npm run audit-worlds", () => {
    const root = fileURLToPath(new URL("../../../", import.meta.url));
    const sets = PROBLEM_SETS.map((s) => ({ set: s, rows: auditRows(root, s, loadStoredWorlds(join(root, "data", "worlds", s)), ledgerHash(AUTHORING_LESSONS)) }));
    expect(readFileSync(join(root, WORLD_AUDITS_REPORT), "utf8")).toBe(renderAuditReport(sets));
  });
});

/** The lab, 2026-11-02: Gemma's audit quoted the goal with spaces after its colons, so a real finding was reported as "could not be read". */
describe("a fail's quote is verbatim apart from whitespace", () => {
  const world = parseWorld(fixture("macgyver-1890"));
  const lines = [{ lesson: "L6", line: "a line" }];
  const reply = (quote: string) => JSON.stringify([{ lesson: "L6", verdict: "fail", quote }]);
  it("accepts the world's words with different spacing, and keeps the quote as given", () => {
    const spaced = '{"item": "small_object", "at": "you"}';
    expect(parseAuditReply(reply(spaced), lines, world)).toEqual({ ok: true, results: [{ lesson: "L6", verdict: "fail", quote: spaced }] });
  });
  it("still refuses words the world doesn't contain", () => {
    expect(parseAuditReply(reply('{"item": "the_moon", "at": "you"}'), lines, world)).toMatchObject({ ok: false, error: expect.stringContaining("not verbatim") });
  });
  it("still refuses a quote that is nothing but whitespace", () => {
    expect(parseAuditReply(reply("   "), lines, world)).toMatchObject({ ok: false });
  });
});
