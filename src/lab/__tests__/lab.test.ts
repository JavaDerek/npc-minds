import type { AddressInfo } from "node:net";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { AUDIT_CHECKLIST } from "../../audit/audit.js";
import type { AuthorModel } from "../../author/author.js";
import { scriptedNpc } from "../../npc/scripted.js";
import type { RefereeModel } from "../../referee/transport.js";
import { fixture } from "../../world/__fixtures__/index.js";
import { createLabServer, type LabOptions } from "../lab.js";
import { LAB_PAGE } from "../page.js";

beforeAll(() => initializeSchema());

const w = fixture("macgyver-1890");
const worldBody = JSON.stringify({ scene: w.scene, person: w.person, places: w.places, items: w.items, goal: w.goal });
const author = (texts: string[] = [worldBody]): AuthorModel => async () => ({ text: texts.shift() ?? worldBody, meta: {} });
const passAll = JSON.stringify(AUDIT_CHECKLIST.map((c) => ({ lesson: c.lesson, verdict: "pass" })));
const auditor: RefereeModel = async () => ({ text: passAll, meta: {} });
const flavour: RefereeModel = async () => ({ text: '[{"questionId":"ruling","answerKey":"flavour","citation":{"sourceId":"step","from":1,"to":1}}]', meta: {} });

let server: ReturnType<typeof createLabServer> | undefined;
async function start(over: Partial<LabOptions> = {}): Promise<string> {
  const s = createLabServer({
    authors: [{ key: "gemma", label: "Gemma", id: "gemma4:31b", local: true, model: author() }],
    auditors: [{ key: "claude", label: "Sonnet", id: "claude-sonnet-5-5", local: false, model: auditor }, { key: "gemma", label: "Gemma", id: "gemma4:31b", local: true, model: auditor }],
    referees: [{ key: "claude", label: "Sonnet", id: "claude-sonnet-5-5", local: false, model: flavour }, { key: "gemma", label: "Gemma", id: "gemma4:31b", local: true, model: flavour }],
    npc: { id: "gemma4:31b", model: scriptedNpc(["IMPOSSIBLE: no."]) },
    ...over,
  });
  server = s;
  await new Promise<void>((resolve) => s.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
}
async function stopServer(): Promise<void> {
  const s = server;
  server = undefined;
  if (s) await new Promise((resolve) => s.close(resolve));
}
afterEach(stopServer);

interface Config { chairs: Record<string, { key: string }[]>; defaults: Record<string, string>; npc: { id: string } }
const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
type Event = Record<string, unknown> & { type: string; findings?: Record<string, unknown>[]; chairs?: Record<string, string>; token?: string | null; world?: { source: { problemText: string } }; result?: { outcome: string }; messages?: unknown; reply?: string; npcSystem?: unknown };
async function lines(res: Response): Promise<Event[]> {
  return (await res.text()).trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as Event);
}
const PB = "You have a jar of peanut butter, a jar of jelly, two pieces of bread and a knife. Make a pb&j!";

describe("the lab server: page, config", () => {
  it("serves the page and says which chairs it has, with the defaults of record", async () => {
    const base = await start();
    expect(await (await fetch(`${base}/`)).text()).toBe(LAB_PAGE);
    const c = (await (await fetch(`${base}/api/config`)).json()) as Config;
    expect(c.chairs.author.map((x: { key: string }) => x.key)).toEqual(["gemma"]);
    expect(c.chairs.auditor.map((x: { key: string }) => x.key)).toEqual(["claude", "gemma"]);
    expect(c.defaults).toEqual({ author: "gemma", auditor: "claude", referee: "claude" });
    expect(c.npc).toEqual({ id: "gemma4:31b" });
    expect((await fetch(`${base}/nope`)).status).toBe(404);
  });
});

describe("the page's script is valid JavaScript", () => {
  it("parses (a stray apostrophe in a string would blank the whole page)", () => {
    const script = /<script>([\s\S]*)<\/script>/.exec(LAB_PAGE)?.[1] ?? "";
    expect(script.length).toBeGreaterThan(1000);
    expect(() => new Function(script)).not.toThrow();
  });
});

describe("POST /api/check -- re-author on a failed audit", () => {
  const failL2 = JSON.stringify(AUDIT_CHECKLIST.map((c) => (c.lesson === "L2" ? { lesson: c.lesson, verdict: "fail", quote: w.items[0].id } : { lesson: c.lesson, verdict: "pass" })));
  const flaky = (): RefereeModel => {
    let calls = 0;
    return async () => ({ text: calls++ < 3 ? failL2 : passAll, meta: {} });
  };
  it("writes the world again by default, and a request can turn it off with rounds: 0", async () => {
    let authorCalls = 0;
    const counting: AuthorModel = async () => (authorCalls++, { text: worldBody, meta: {} });
    const base = await start({ authors: [{ key: "gemma", label: "Gemma", id: "gemma4:31b", local: true, model: counting }], auditors: [{ key: "x", label: "X", id: "x", local: false, model: flaky() }] });
    const result = (await lines(await post(`${base}/api/check`, { problem: PB }))).pop();
    expect(result?.rounds).toEqual([{ lessons: ["L2"], quotes: { L2: w.items[0].id } }]);
    expect(result?.token).toBeTruthy();
    expect(authorCalls).toBe(2);
    authorCalls = 0;
    await stopServer();
    const off = await start({ authors: [{ key: "gemma", label: "Gemma", id: "gemma4:31b", local: true, model: counting }], auditors: [{ key: "x", label: "X", id: "x", local: false, model: flaky() }] });
    const noRounds = (await lines(await post(`${off}/api/check`, { problem: PB, rounds: 0 }))).pop();
    expect(noRounds?.token).toBeNull();
    expect(authorCalls).toBe(1);
  });
  it("refuses a rounds that is not a small whole number", async () => {
    const base = await start();
    expect((await post(`${base}/api/check`, { problem: PB, rounds: 9 })).status).toBe(400);
    expect((await post(`${base}/api/check`, { problem: PB, rounds: "two" })).status).toBe(400);
  });
});

describe("POST /api/check -- the guardrails, streamed", () => {
  it("streams its stages, then a result; a pass carries the world and a token to run it with", async () => {
    const base = await start();
    const out = await lines(await post(`${base}/api/check`, { problem: PB }));
    expect(out.map((e) => e.type)).toEqual(expect.arrayContaining(["stage", "world", "audit-call", "result"]));
    const result = out[out.length - 1];
    expect(result).toMatchObject({ type: "result", ok: true });
    expect(typeof result.token).toBe("string");
    expect(result.world?.source.problemText).toBe(PB);
  });

  it("a failing setup carries its findings and NO token, so it cannot be run", async () => {
    const quote = w.items[0].name;
    const failing = JSON.stringify(AUDIT_CHECKLIST.map((c, i) => (i === 0 ? { lesson: c.lesson, verdict: "fail", quote } : { lesson: c.lesson, verdict: "pass" })));
    const base = await start({ auditors: [{ key: "claude", label: "S", id: "a", local: false, model: async () => ({ text: failing, meta: {} }) }] });
    const result = (await lines(await post(`${base}/api/check`, { problem: PB }))).pop();
    expect(result).toMatchObject({ ok: false, token: null });
    expect(result?.findings?.[0]).toMatchObject({ source: "audit", blocking: true, quote });
    const run = await post(`${base}/api/run`, { token: "made-up" });
    expect(run.status).toBe(400);
  });

  it("refuses an empty problem, a huge one, and an unknown chair", async () => {
    const base = await start();
    expect((await post(`${base}/api/check`, { problem: "   " })).status).toBe(400);
    expect((await post(`${base}/api/check`, { problem: "x".repeat(5000) })).status).toBe(400);
    expect((await post(`${base}/api/check`, { problem: PB, auditor: "nobody" })).status).toBe(400);
    expect((await fetch(`${base}/api/check`, { method: "POST", body: "{" })).status).toBe(400);
  });

  it("gets the card ready before a job that uses a local chair, once, and reports a refusal as a finding-free 503", async () => {
    let prepared = 0;
    const ok = await start({ prepare: async () => void prepared++ });
    await post(`${ok}/api/check`, { problem: PB });
    await post(`${ok}/api/check`, { problem: PB + " " });
    expect(prepared).toBe(1);
    await new Promise((resolve) => server?.close(resolve));
    const base = await start({ prepare: async () => { throw new Error("preflight: muse-glimmer:30b is loaded and belongs to someone else"); } });
    const res = await post(`${base}/api/check`, { problem: PB });
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: string }).error).toContain("belongs to someone else");
  });
});

describe("POST /api/run -- the planning cycle, streamed, only for a world that passed", () => {
  async function passedToken(base: string): Promise<string> {
    const result = (await lines(await post(`${base}/api/check`, { problem: PB }))).pop();
    return String(result?.token);
  }

  it("streams the loop's records as they are written and ends with the outcome", async () => {
    const base = await start();
    const token = await passedToken(base);
    const out = await lines(await post(`${base}/api/run`, { token }));
    const types = out.map((e) => e.type);
    expect(types).toEqual(expect.arrayContaining(["run-start", "attempt-start", "npc-turn", "attempt-end", "run-end", "done"]));
    expect(out[out.length - 1]).toMatchObject({ type: "done", result: { outcome: "gave_up" } });
    const began = out.find((e) => e.type === "run-start") ?? { type: "" };
    expect(began.chairs).toMatchObject({ npc: "gemma4:31b", referee: "claude-sonnet-5-5" });
    expect(began.npcSystem).toBeUndefined();
    const turn = out.find((e) => e.type === "npc-turn");
    expect(turn?.messages).toBeUndefined();
    expect(turn?.reply).toContain("IMPOSSIBLE");
  });

  it("plays with the referee chair the page picked", async () => {
    let asked = 0;
    const counting: RefereeModel = async (r) => (asked++, flavour(r));
    const base = await start({
      referees: [{ key: "claude", label: "S", id: "claude-sonnet-5-5", local: false, model: flavour }, { key: "gemma", label: "G", id: "gemma4:31b", local: true, model: counting }],
      npc: { id: "gemma4:31b", model: scriptedNpc(["STEP: I look around.", "IMPOSSIBLE: no."]) },
    });
    const token = await passedToken(base);
    const out = await lines(await post(`${base}/api/run`, { token, referee: "gemma" }));
    expect(out.find((e) => e.type === "run-start")?.chairs?.referee).toBe("gemma4:31b");
    expect(asked).toBeGreaterThan(0);
  });

  it("one job at a time: a second request while one runs is refused with 409", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => (release = r));
    const slow: AuthorModel = async () => (await gate, { text: worldBody, meta: {} });
    const base = await start({ authors: [{ key: "gemma", label: "G", id: "g", local: true, model: slow }] });
    const first = post(`${base}/api/check`, { problem: PB });
    await new Promise((r) => setTimeout(r, 50));
    expect((await post(`${base}/api/check`, { problem: PB })).status).toBe(409);
    release();
    await (await first).text();
    expect((await post(`${base}/api/check`, { problem: PB })).status).toBe(200);
  });
});

describe("the lab page", () => {
  it("has the situation box, the stages and the chair pickers", () => {
    for (const id of ['id="problem"', 'id="check"', 'id="findings"', 'id="run"', 'id="cycle"', 'id="author"', 'id="auditor"', 'id="referee"']) expect(LAB_PAGE).toContain(id);
    expect(LAB_PAGE).toContain("/api/check");
    expect(LAB_PAGE).toContain("/api/run");
  });
});

describe("POST /api/run with stepping -- the owner moves it on, one NPC turn at a time", () => {
  const passedToken = async (base: string) => String((await lines(await post(`${base}/api/check`, { problem: PB }))).pop()?.token);
  /** Reads an NDJSON stream, resolving `waitFor` when an event of that type next arrives. */
  function follow(res: Response) {
    const events: Event[] = [];
    const reader = (res.body as ReadableStream<Uint8Array>).getReader();
    const dec = new TextDecoder();
    let buf = "";
    let wake = null as (() => void) | null;
    const pump = (async () => {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i);
          buf = buf.slice(i + 1);
          if (line.trim()) events.push(JSON.parse(line) as Event);
          wake?.();
        }
      }
      wake?.();
    })();
    const waitFor = async (type: string, count = 1) => {
      while (events.filter((e) => e.type === type).length < count) await new Promise<void>((r) => (wake = r));
      return events.filter((e) => e.type === type)[count - 1];
    };
    return { events, waitFor, pump };
  }

  it("holds before every NPC turn until told to go on, and the NPC isn't asked until then", async () => {
    const npc = scriptedNpc(["STEP: I look around.", "IMPOSSIBLE: no."]);
    const base = await start({ npc: { id: "gemma4:31b", model: npc } });
    const token = await passedToken(base);
    const run = follow(await post(`${base}/api/run`, { token, stepping: true }));
    const first = await run.waitFor("awaiting-next");
    expect(npc.seen).toHaveLength(0);
    expect((await post(`${base}/api/run/next`, { session: first.session })).status).toBe(202);
    await run.waitFor("step");
    await run.waitFor("awaiting-next", 2);
    expect(npc.seen).toHaveLength(1);
    await post(`${base}/api/run/next`, { session: first.session });
    await run.waitFor("done");
    await run.pump;
    expect(run.events.at(-1)).toMatchObject({ type: "done", result: { outcome: "gave_up" } });
    expect(npc.seen).toHaveLength(2);
  });

  it("stops when told to, without asking the NPC again, and frees the lab", async () => {
    const npc = scriptedNpc(["STEP: I look around.", "STEP: more."]);
    const base = await start({ npc: { id: "gemma4:31b", model: npc } });
    const token = await passedToken(base);
    const run = follow(await post(`${base}/api/run`, { token, stepping: true }));
    const first = await run.waitFor("awaiting-next");
    await post(`${base}/api/run/next`, { session: first.session, stop: true });
    await run.waitFor("done");
    await run.pump;
    expect(npc.seen).toHaveLength(0);
    expect(run.events.at(-1)).toMatchObject({ type: "done" });
    const again = follow(await post(`${base}/api/run`, { token, stepping: true }));
    await post(`${base}/api/run/next`, { session: (await again.waitFor("awaiting-next")).session, stop: true });
    await again.pump;
    expect(again.events.at(-1)).toMatchObject({ type: "done" });
  });

  it("refuses a next when nothing waits, and ends a run left idle", async () => {
    const npc = scriptedNpc(["STEP: I look around."]);
    const base = await start({ npc: { id: "gemma4:31b", model: npc }, idleMs: 20 });
    expect((await post(`${base}/api/run/next`, { session: "made-up" })).status).toBe(409);
    const token = await passedToken(base);
    const out = await lines(await post(`${base}/api/run`, { token, stepping: true }));
    expect(out.some((e) => e.type === "idle-end")).toBe(true);
    expect(npc.seen).toHaveLength(0);
  });

  it("without stepping nothing waits", async () => {
    const base = await start();
    const token = await passedToken(base);
    const out = await lines(await post(`${base}/api/run`, { token }));
    expect(out.some((e) => e.type === "awaiting-next")).toBe(false);
  });

  it("the page offers it", () => {
    for (const s of ['id="stepthrough"', 'id="next"', 'id="stoprun"', "/api/run/next", "awaiting-next"]) expect(LAB_PAGE).toContain(s);
  });
});
