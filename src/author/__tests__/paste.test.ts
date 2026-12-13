import { describe, expect, it } from "vitest";
import { fixture } from "../../world/__fixtures__/index.js";
import { AUTHOR_SYSTEM } from "../prompt.js";
import { lessonsById } from "../lessons.js";
import { batchOf, buildPastePacket, buildReauthorPacket, buildRetryPacket, importPasteReply, parseReauthorArgs, PASTE_BATCH_SIZE, PASTE_MAX_CALLS } from "../paste.js";

const p1890 = { id: "1890", problem: fixture("macgyver-1890").source.problemText };
const p1253 = { id: "1253", problem: fixture("macgyver-1253").source.problemText };

function body(name: "macgyver-1890" | "macgyver-1253") {
  const { scene, person, places, items, goal } = fixture(name);
  return { scene, person, places, items, goal };
}

const at = "2026-10-16T00:00:00Z";
const label = "chatgpt-ui:GPT-5.5 Thinking";

describe("the paste packet -- the author prompt plus a batch of problem texts, nothing else", () => {
  it("carries the author system prompt verbatim and every problem's id and text", () => {
    const packet = buildPastePacket([p1890, p1253]);
    expect(packet).toContain(AUTHOR_SYSTEM);
    expect(packet).toContain(`PROBLEM 1890:\n${p1890.problem}`);
    expect(packet).toContain(`PROBLEM 1253:\n${p1253.problem}`);
  });

  it("asks for one JSON object keyed by problem id, each problem authored on its own", () => {
    const packet = buildPastePacket([p1890]);
    expect(packet).toContain('"1890"');
    expect(packet).toMatch(/as if it were the only problem/);
  });

  it("is built from the problem texts alone: two batches differ only in their problems", () => {
    const a = buildPastePacket([p1890]);
    const b = buildPastePacket([{ id: "1890", problem: "Other text." }]);
    expect(a.replace(p1890.problem, "")).toBe(b.replace("Other text.", ""));
  });
});

describe("importPasteReply -- validate each world, stamp provenance in code", () => {
  const packet = buildPastePacket([p1890, p1253]);

  it("validates every world in the reply and records the packet and that world's own slice as the call", () => {
    const reply = "Here you go:\n```json\n" + JSON.stringify({ "1890": body("macgyver-1890"), "1253": body("macgyver-1253") }) + "\n```";
    const results = importPasteReply({ reply, packet, problems: [p1890, p1253], modelLabel: label, at });
    expect(results.map((r) => [r.problemId, r.status])).toEqual([["1890", "authored"], ["1253", "authored"]]);
    const r = results[0];
    expect(r.world?.id).toBe("macgyver-1890");
    expect(r.world?.author).toMatchObject({ kind: "model", model: label, at });
    expect(r.provenance.modelId).toBe(label);
    expect(r.provenance.calls).toHaveLength(1);
    expect(r.provenance.calls[0].messages).toEqual([{ role: "user", content: packet }]);
    expect(JSON.parse(r.provenance.calls[0].rawReply ?? "null")).toEqual(body("macgyver-1890"));
    expect(r.provenance.calls[0].meta).toMatchObject({ source: "chatgpt-paste" });
  });

  it("a world that fails validation is pending with the validator's message, not stored as authored", () => {
    const bad = { ...body("macgyver-1890"), goal: { all: [{ item: "no_such_item", at: "you" }] } };
    const reply = JSON.stringify({ "1890": bad, "1253": body("macgyver-1253") });
    const [r1890, r1253] = importPasteReply({ reply, packet, problems: [p1890, p1253], modelLabel: label, at });
    expect(r1890.status).toBe("pending");
    expect(r1890.world).toBeNull();
    expect(r1890.provenance.calls[0].error).toMatch(/no_such_item/);
    expect(r1253.status).toBe("authored");
  });

  it("a problem missing from the reply is pending, and an id nobody asked for is ignored", () => {
    const reply = JSON.stringify({ "1253": body("macgyver-1253"), "9999": body("macgyver-1890") });
    const results = importPasteReply({ reply, packet, problems: [p1890, p1253], modelLabel: label, at });
    expect(results.map((r) => [r.problemId, r.status])).toEqual([["1890", "pending"], ["1253", "authored"]]);
    expect(results[0].provenance.calls[0].error).toMatch(/missing from the reply/);
  });

  it("a reply with no JSON object at all leaves every problem pending", () => {
    const results = importPasteReply({ reply: "Sorry, I can't help with that.", packet, problems: [p1890, p1253], modelLabel: label, at });
    expect(results.every((r) => r.status === "pending")).toBe(true);
  });

  it("a retry continues the earlier calls, and after the last allowed call a still-bad world is failed", () => {
    const bad = { ...body("macgyver-1890"), goal: { all: [{ item: "no_such_item", at: "you" }] } };
    let prior = importPasteReply({ reply: JSON.stringify({ "1890": bad }), packet, problems: [p1890], modelLabel: label, at })[0].provenance.calls;
    for (let call = 2; call < PASTE_MAX_CALLS; call++) {
      const r = importPasteReply({ reply: JSON.stringify({ "1890": bad }), packet: "retry", problems: [p1890], modelLabel: label, at, priorCalls: { "1890": prior } })[0];
      expect(r.status).toBe("pending");
      prior = r.provenance.calls;
    }
    const last = importPasteReply({ reply: JSON.stringify({ "1890": bad }), packet: "retry", problems: [p1890], modelLabel: label, at, priorCalls: { "1890": prior } })[0];
    expect(last.provenance.calls).toHaveLength(PASTE_MAX_CALLS);
    expect(last.status).toBe("failed");
  });

  it("a retry that fixes the world is authored, with every call kept", () => {
    const bad = { ...body("macgyver-1890"), goal: { all: [{ item: "no_such_item", at: "you" }] } };
    const first = importPasteReply({ reply: JSON.stringify({ "1890": bad }), packet, problems: [p1890], modelLabel: label, at })[0];
    const second = importPasteReply({ reply: JSON.stringify({ "1890": body("macgyver-1890") }), packet: "retry", problems: [p1890], modelLabel: label, at, priorCalls: { "1890": first.provenance.calls } })[0];
    expect(second.status).toBe("authored");
    expect(second.provenance.calls.map((c) => c.error === null)).toEqual([false, true]);
  });
});

describe("the retry packet -- only the validator's own words, nothing about how to solve", () => {
  it("names each pending problem with its validator message and asks for the corrected worlds only", () => {
    const text = buildRetryPacket([{ problemId: "1890", error: "goal names no_such_item" }]);
    expect(text).toContain("1890");
    expect(text).toContain("goal names no_such_item");
    expect(text).not.toContain(AUTHOR_SYSTEM);
  });
});


describe("batchOf -- fixed batches in list order", () => {
  const list = Array.from({ length: 24 }, (_, i) => ({ id: String(i), problem: `p${i}` }));
  it("splits 24 problems into 4 batches of 6, numbered from 1", () => {
    expect(PASTE_BATCH_SIZE).toBe(6);
    expect(batchOf(list, 1).map((p) => p.id)).toEqual(["0", "1", "2", "3", "4", "5"]);
    expect(batchOf(list, 4).map((p) => p.id)).toEqual(["18", "19", "20", "21", "22", "23"]);
  });
  it("refuses a batch number outside the list", () => {
    expect(() => batchOf(list, 0)).toThrow(/batch/);
    expect(() => batchOf(list, 5)).toThrow(/batch/);
  });
});

describe("the re-author packet -- built from the ledger only, citing lesson ids", () => {
  it("carries the author prompt, each problem, and each cited lesson's own text, under its id", () => {
    const packet = buildReauthorPacket([p1890, p1253], ["L2", "L5"]);
    expect(packet).toContain(AUTHOR_SYSTEM);
    expect(packet).toContain(`PROBLEM 1890:\n${p1890.problem}`);
    const tail = packet.slice(packet.indexOf("These were authored before"));
    for (const l of lessonsById(["L2", "L5"])) expect(tail).toContain(`- [${l.id}] ${l.title}: ${l.promptText}`);
    expect(tail).not.toContain("[L3]");
  });

  it("has no free-text input: two packets differ only in their problems and their lessons", () => {
    const strip = (packet: string, lessons: string[]) => {
      const cut = packet.indexOf("These were authored before");
      const tail = lessonsById(lessons).reduce((s, l) => s.replace(`[${l.id}] ${l.title}: ${l.promptText}`, "<lesson>"), packet.slice(cut));
      return packet.slice(0, cut).replace(p1890.problem, "<problem>") + tail;
    };
    expect(strip(buildReauthorPacket([p1890], ["L2"]), ["L2"])).toBe(strip(buildReauthorPacket([p1890], ["L6"]), ["L6"]));
  });

  it("refuses an unknown lesson id, no lessons, or no problems", () => {
    expect(() => buildReauthorPacket([p1890], ["L99"])).toThrow(/L99/);
    expect(() => buildReauthorPacket([p1890], [])).toThrow(/at least one/);
    expect(() => buildReauthorPacket([], ["L2"])).toThrow(/problem/);
  });
});

describe("parseReauthorArgs -- the CLI takes problem ids and lesson ids, and nothing else", () => {
  const known = ["1890", "1253", "429"];

  it("reads <set> <problemId...> --lessons L2,L5", () => {
    expect(parseReauthorArgs(["tuning", "1890", "429", "--lessons", "L2,L5"], known)).toEqual({ set: "tuning", problemIds: ["1890", "429"], lessons: ["L2", "L5"] });
    expect(parseReauthorArgs(["heldout", "1253", "--lessons=L6"], known)).toEqual({ set: "heldout", problemIds: ["1253"], lessons: ["L6"] });
    expect(parseReauthorArgs(["heldout2", "429", "--lessons=L6"], known)).toEqual({ set: "heldout2", problemIds: ["429"], lessons: ["L6"] });
  });

  it("refuses free text: anything that is not a known problem id, a known lesson id, or --lessons", () => {
    expect(() => parseReauthorArgs(["tuning", "1890", "declare the shelf once", "--lessons", "L2"], known)).toThrow(/free text/);
    expect(() => parseReauthorArgs(["tuning", "1890", "--lessons", "L2", "--note", "the shelf"], known)).toThrow(/free text/);
    expect(() => parseReauthorArgs(["tuning", "1890", "--lessons", "L2,the shelf is wrong"], known)).toThrow(/ledger/);
    expect(() => parseReauthorArgs(["tuning", "1890", "--lessons", "L42"], known)).toThrow(/ledger/);
  });

  it("refuses a missing set, no problem, no --lessons, or a problem twice", () => {
    expect(() => parseReauthorArgs(["other", "1890", "--lessons", "L2"], known)).toThrow(/set/);
    expect(() => parseReauthorArgs(["tuning", "--lessons", "L2"], known)).toThrow(/problem/);
    expect(() => parseReauthorArgs(["tuning", "1890"], known)).toThrow(/--lessons/);
    expect(() => parseReauthorArgs(["tuning", "1890", "1890", "--lessons", "L2"], known)).toThrow(/twice/);
  });
});

describe("importPasteReply -- a re-author reply records the lessons it was asked to apply", () => {
  it("stamps extra call meta (the re-author round and its lessons) and keeps the earlier calls", () => {
    const first = importPasteReply({ reply: JSON.stringify({ "1890": body("macgyver-1890") }), packet: buildPastePacket([p1890]), problems: [p1890], modelLabel: label, at })[0];
    const packet = buildReauthorPacket([p1890], ["L2"]);
    const r = importPasteReply({ reply: JSON.stringify({ "1890": body("macgyver-1890") }), packet, problems: [p1890], modelLabel: label, at, priorCalls: { "1890": first.provenance.calls }, callMeta: { reauthor: 4, lessons: ["L2"] } })[0];
    expect(r.status).toBe("authored");
    expect(r.provenance.calls).toHaveLength(2);
    expect(r.provenance.calls[1].meta).toEqual({ source: "chatgpt-paste", reauthor: 4, lessons: ["L2"] });
    expect(r.provenance.calls[1].messages).toEqual([{ role: "user", content: packet }]);
  });
});
