import { describe, expect, it } from "vitest";
import { fixture } from "../../world/__fixtures__/index.js";
import type { RefereeModel } from "../../referee/transport.js";
import type { AuthorModel } from "../../author/author.js";
import { AuthorTransportError } from "../../author/author.js";
import { AUDIT_CHECKLIST } from "../../audit/audit.js";
import { AUDIT_VOTES } from "../../audit/chair.js";
import { checkSetup, type CheckEvent } from "../check.js";

const base = fixture("macgyver-1890");
const body = (w: typeof base = base) => JSON.stringify({ scene: w.scene, person: w.person, places: w.places, items: w.items, goal: w.goal });
const authorOf = (texts: string[]): AuthorModel => async () => {
  const text = texts.shift();
  if (text === undefined) throw new Error("scripted author: no more replies");
  return { text, meta: {} };
};
const lessons = AUDIT_CHECKLIST.map((c) => c.lesson);
const allPass = JSON.stringify(lessons.map((lesson) => ({ lesson, verdict: "pass" })));
const auditorOf = (replies: string[]): RefereeModel & { calls: number } => {
  const fn = (async () => {
    fn.calls++;
    return { text: replies.shift() ?? allPass, meta: {} };
  }) as unknown as RefereeModel & { calls: number };
  fn.calls = 0;
  return fn;
};
const problemText = "You have a jar of peanut butter, a jar of jelly, two pieces of bread and a knife. Make a pb&j!";
const run = (author: AuthorModel, auditor: RefereeModel, events: CheckEvent[] = []) =>
  checkSetup({ problemText, author: { model: author, id: "gemma4:31b" }, auditor: { model: auditor, id: "aud" }, onEvent: (e) => events.push(e), now: () => "2026-10-19T00:00:00Z" });

describe("checkSetup -- the same guardrails every stored world passes, run on one typed problem", () => {
  it("passes a world the validator accepts and the audit chair passes, and says who authored it", async () => {
    const events: CheckEvent[] = [];
    const auditor = auditorOf([]);
    const r = await run(authorOf([body()]), auditor, events);
    expect(r.ok).toBe(true);
    expect(r.world?.source.problemText).toBe(problemText);
    expect(r.world?.author).toMatchObject({ kind: "model", model: "gemma4:31b" });
    expect(r.findings.filter((f) => f.blocking)).toEqual([]);
    expect(auditor.calls).toBe(AUDIT_VOTES);
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(["stage", "world"]));
    expect(events.filter((e) => e.type === "stage").map((e) => (e as { stage: string }).stage)).toEqual(["author", "audit"]);
  });

  it("a world the validator refuses after the author's retries is a blocking finding that names the rule and its lesson", async () => {
    const already = { ...base, items: base.items };
    const bad = JSON.stringify({ ...JSON.parse(body(already)), goal: { all: [{ item: base.items[0].id, at: base.items[0].at }] } });
    const auditor = auditorOf([]);
    const r = await run(authorOf([bad, bad, bad]), auditor);
    expect(r.ok).toBe(false);
    expect(r.world).toBeNull();
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]).toMatchObject({ source: "validator", id: "goal-not-already-met", blocking: true });
    expect(r.findings[0].lesson).toMatch(/^L\d+$/);
    expect(r.findings[0].says).toMatch(/already hold/);
    expect(auditor.calls).toBe(0);
  });

  it("an author that sends no JSON at all is a blocking finding with the author's own words", async () => {
    const r = await run(authorOf(["Sure! Here is a sandwich.", "no", "still no"]), auditorOf([]));
    expect(r.ok).toBe(false);
    expect(r.findings[0]).toMatchObject({ source: "author", blocking: true });
    expect(r.findings[0].says).toMatch(/no JSON object/);
  });

  it("a fatal author transport failure is a blocking finding, not a thrown error", async () => {
    const author: AuthorModel = async () => {
      throw new AuthorTransportError("Ollama HTTP 404: model not found", true);
    };
    const r = await run(author, auditorOf([]));
    expect(r.ok).toBe(false);
    expect(r.findings[0]).toMatchObject({ source: "author", blocking: true });
    expect(r.findings[0].says).toContain("model not found");
  });

  it("an audit line the majority fails blocks the world, with the line, its lesson and the world's own quote", async () => {
    const quote = base.items[0].name;
    const failing = JSON.stringify(lessons.map((lesson, i) => (i === 0 ? { lesson, verdict: "fail", quote } : { lesson, verdict: "pass" })));
    const r = await run(authorOf([body()]), auditorOf([failing, failing, allPass]));
    expect(r.ok).toBe(false);
    expect(r.world).not.toBeNull();
    const f = r.findings.find((x) => x.source === "audit");
    expect(f).toMatchObject({ id: lessons[0], blocking: true, quote });
    expect(f?.says).toBe(AUDIT_CHECKLIST[0].line);
    expect(f?.title).toBeTruthy();
  });

  it("an auditor that cannot be read is a blocking error, as it is for a stored world", async () => {
    const r = await run(authorOf([body()]), auditorOf(["nonsense", "nonsense", "nonsense", "nonsense", "nonsense", "nonsense", "nonsense", "nonsense", "nonsense"]));
    expect(r.ok).toBe(false);
    expect(r.findings[0]).toMatchObject({ source: "audit", id: "audit-error", blocking: true });
  });

  it("validator warnings are shown but never block", async () => {
    const w = JSON.parse(JSON.stringify(fixture("macgyver-1253")));
    const r = await run(authorOf([JSON.stringify({ scene: w.scene, person: w.person, places: w.places, items: w.items, goal: w.goal })]), auditorOf([]));
    expect(r.ok).toBe(true);
    for (const f of r.findings) expect(f.blocking).toBe(false);
  });

  it("is deterministic about the world it passes: the same text gives the same world id", async () => {
    const a = await run(authorOf([body()]), auditorOf([]));
    const b = await run(authorOf([body()]), auditorOf([]));
    expect(a.world?.id).toBe(b.world?.id);
    expect(a.world?.id).toMatch(/^lab-[0-9a-f]{8}$/);
  });
});

describe("checkSetup -- re-author on a failed audit (owner, 2026-11-03)", () => {
  const failing = (lesson: string) => JSON.stringify(lessons.map((l) => (l === lesson ? { lesson: l, verdict: "fail", quote: base.items[0].id } : { lesson: l, verdict: "pass" })));
  const recording = (texts: string[], seen: { role: string; content: string }[][]): AuthorModel => async (messages) => {
    seen.push(messages.map((m) => ({ ...m })));
    return { text: texts.shift() ?? "", meta: {} };
  };
  const rerun = (author: AuthorModel, auditor: RefereeModel, reauthorRounds: number, events: CheckEvent[] = []) =>
    checkSetup({ problemText, author: { model: author, id: "a" }, auditor: { model: auditor, id: "aud" }, reauthorRounds, onEvent: (e) => events.push(e), now: () => "2026-11-03T00:00:00Z" });

  it("writes the world again citing only the failed lessons, audits it again, and passes when it passes", async () => {
    const seen: { role: string; content: string }[][] = [];
    const events: CheckEvent[] = [];
    const auditor = auditorOf([failing("L2"), failing("L2"), failing("L2")]);
    const r = await rerun(recording([body(), body()], seen), auditor, 2, events);
    expect(r.ok).toBe(true);
    expect(seen).toHaveLength(2);
    expect(seen[0][1].content).not.toContain("[L2]");
    expect(seen[1][1].content).toContain("[L2] declare one thing once:");
    expect(seen[1][1].content).not.toContain("[L12]");
    expect(seen[1][1].content).toContain(`"${base.items[0].id}"`);
    expect(auditor.calls).toBe(AUDIT_VOTES * 2);
    expect(events.filter((e) => e.type === "stage").map((e) => (e as { stage: string }).stage)).toEqual(["author", "audit", "author", "audit"]);
    expect(r.rounds).toEqual([{ lessons: ["L2"], quotes: { L2: base.items[0].id } }]);
  });

  it("stops after the rounds it was given, and reports the last world's findings", async () => {
    const seen: { role: string; content: string }[][] = [];
    const auditor = auditorOf(Array(AUDIT_VOTES * 3).fill(failing("L2")));
    const r = await rerun(recording([body(), body(), body()], seen), auditor, 1);
    expect(r.ok).toBe(false);
    expect(seen).toHaveLength(2);
    expect(r.findings.some((f) => f.id === "L2" && f.blocking)).toBe(true);
    expect(r.rounds).toEqual([{ lessons: ["L2"], quotes: { L2: base.items[0].id } }]);
  });

  it("does nothing extra by default: a failed audit is a failed check with no second author call", async () => {
    const seen: { role: string; content: string }[][] = [];
    const r = await checkSetup({ problemText, author: { model: recording([body(), body()], seen), id: "a" }, auditor: { model: auditorOf(Array(AUDIT_VOTES).fill(failing("L2"))), id: "aud" }, now: () => "2026-11-03T00:00:00Z" });
    expect(r.ok).toBe(false);
    expect(seen).toHaveLength(1);
    expect(r.rounds).toEqual([]);
  });
});
