import type { AddressInfo } from "node:net";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { AUDIT_CHECKLIST } from "../../audit/audit.js";
import type { AuthorModel } from "../../author/author.js";
import type { LogRecord } from "../../loop/runLog.js";
import type { HumanTurn } from "../../loop/together.js";
import { scriptedNpc } from "../../npc/scripted.js";
import type { RefereeModel } from "../../referee/transport.js";
import { fixture } from "../../world/__fixtures__/index.js";
import { createLabServer, slimRecord, type LabOptions, type TogetherRunner } from "../lab.js";
import { LAB_PAGE } from "../page.js";

/**
 * Together mode on the lab server (owner, 2026-10-31): the owner joins the NPC in one shared world from the page.
 * The runner is injected, so these tests drive the server's session, seat, lock and timeout handling with a fake
 * that only calls the human seat -- the real loop is runTogether's own tests' business.
 */
beforeAll(() => initializeSchema());

const w = fixture("macgyver-1890");
const worldBody = JSON.stringify({ scene: w.scene, person: w.person, places: w.places, items: w.items, goal: w.goal });
const author: AuthorModel = async () => ({ text: worldBody, meta: {} });
const passAll = JSON.stringify(AUDIT_CHECKLIST.map((c) => ({ lesson: c.lesson, verdict: "pass" })));
const auditor: RefereeModel = async () => ({ text: passAll, meta: {} });
const flavour: RefereeModel = async () => ({ text: '[{"questionId":"ruling","answerKey":"flavour","citation":{"sourceId":"step","from":1,"to":1}}]', meta: {} });
const PB = "You have a jar of peanut butter, a jar of jelly, two pieces of bread and a knife. Make a pb&j!";
const VIEW = "You are in the kitchen. A knife is on the counter.";

interface Fake {
  runner: TogetherRunner;
  turns: HumanTurn[];
  calls: { worldId: string; chairs: Record<string, string>; refereeModel: RefereeModel }[];
  /** Resolved when the fake runner returns. */
  finished: Promise<void>;
}

/** A runner that only waits on the human: each round it logs a human-wait, awaits the seat, and logs the turn.
 *  `between` runs after a turn is applied and before the next wait (to hold the seat un-awaited). */
function fakeRunner(opts: { rounds?: number; between?: () => Promise<void> } = {}): Fake {
  const turns: HumanTurn[] = [];
  const calls: Fake["calls"] = [];
  let done: () => void = () => undefined;
  const finished = new Promise<void>((r) => (done = r));
  const runner: TogetherRunner = async (world, o) => {
    calls.push({ worldId: world.id, chairs: o.chairs, refereeModel: o.refereeModel });
    try {
      const rounds = opts.rounds ?? 5;
      for (let round = 1; round <= rounds; round++) {
        o.log.write({ type: "human-wait", round, npcSaid: round > 1 ? "Try the hinge." : null, view: VIEW } as LogRecord);
        const turn = await o.human({ round, npcSaid: null, view: VIEW });
        turns.push(turn);
        o.log.write({ type: "human-turn", round, kind: turn.kind, text: turn.kind === "end" ? "" : turn.text } as LogRecord);
        if (turn.kind === "end") return { worldId: world.id, outcome: "ended", rounds: round, steps: 0 };
        if (opts.between) await opts.between();
      }
      return { worldId: world.id, outcome: "out-of-rounds", rounds, steps: 0 };
    } finally {
      done();
    }
  };
  return { runner, turns, calls, finished };
}

let server: ReturnType<typeof createLabServer> | undefined;
async function start(over: Partial<LabOptions> = {}): Promise<string> {
  const s = createLabServer({
    authors: [{ key: "gemma", label: "Gemma", id: "gemma4:31b", local: true, model: author }],
    auditors: [{ key: "claude", label: "Sonnet", id: "claude-sonnet-5-5", local: false, model: auditor }],
    referees: [{ key: "claude", label: "Sonnet", id: "claude-sonnet-5-5", local: false, model: flavour }, { key: "gemma", label: "Gemma", id: "gemma4:31b", local: true, model: flavour }],
    npc: { id: "gemma4:31b", model: scriptedNpc(["IMPOSSIBLE: no."]) },
    ...over,
  });
  server = s;
  await new Promise<void>((resolve) => s.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
}
afterEach(async () => {
  const s = server;
  server = undefined;
  if (s) {
    s.closeAllConnections();
    await new Promise((resolve) => s.close(resolve));
  }
});

type Event = Record<string, unknown> & { type: string };
const post = (url: string, body: unknown, signal?: AbortSignal) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });

/** Reads an ndjson response as it arrives: `until(type)` resolves with the next event of that type. */
function reader(res: Response) {
  const events: Event[] = [];
  if (!res.body) throw new Error("no body");
  const r = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let closed = false;
  const waiters: (() => void)[] = [];
  const wake = () => waiters.splice(0).forEach((f) => f());
  void (async () => {
    try {
      for (;;) {
        const { done, value } = await r.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i);
          buf = buf.slice(i + 1);
          if (line.trim()) events.push(JSON.parse(line) as Event);
        }
        wake();
      }
    } catch {
      /* aborted */
    }
    closed = true;
    wake();
  })();
  let seen = 0;
  async function until(type: string): Promise<Event> {
    for (;;) {
      while (seen < events.length) {
        const e = events[seen++];
        if (e.type === type) return e;
      }
      if (closed) throw new Error(`stream closed before a ${type} event; saw ${events.map((e) => e.type).join(",")}`);
      await new Promise<void>((resolve) => waiters.push(resolve));
    }
  }
  return { events, until };
}

async function passedToken(base: string): Promise<string> {
  const text = await (await post(`${base}/api/check`, { problem: PB })).text();
  const result = JSON.parse(text.trim().split("\n").pop() ?? "{}") as { token: string | null };
  expect(typeof result.token).toBe("string");
  return String(result.token);
}

async function join(base: string, token: string, body: Record<string, unknown> = {}, signal?: AbortSignal) {
  const res = await post(`${base}/api/together`, { token, ...body }, signal);
  expect(res.status).toBe(200);
  const s = reader(res);
  const session = await s.until("session");
  expect(s.events[0]).toMatchObject({ type: "session" });
  expect(typeof session.id).toBe("string");
  return { ...s, id: String(session.id) };
}

describe("POST /api/together -- the owner joins the NPC in one shared world", () => {
  it("streams a session event first, then the runner's records; a turn reaches the waiting seat; end finishes with done", async () => {
    const fake = fakeRunner();
    const base = await start({ together: fake.runner });
    const token = await passedToken(base);
    const s = await join(base, token, { referee: "gemma" });
    const wait = await s.until("human-wait");
    expect(wait).toMatchObject({ round: 1, view: VIEW });
    await s.until("awaiting");

    const say = await post(`${base}/api/together/turn`, { session: s.id, kind: "say", text: "  try the hinge  " });
    expect(say.status).toBe(202);
    await s.until("human-turn");
    await s.until("awaiting");
    const act = await post(`${base}/api/together/turn`, { session: s.id, kind: "act", text: "I hand you the wire." });
    expect(act.status).toBe(202);
    await s.until("awaiting");
    expect((await post(`${base}/api/together/turn`, { session: s.id, kind: "end" })).status).toBe(202);

    const done = await s.until("done");
    expect(done.result).toMatchObject({ outcome: "ended", rounds: 3 });
    expect(fake.turns).toEqual([{ kind: "say", text: "try the hinge" }, { kind: "act", text: "I hand you the wire." }, { kind: "end" }]);
    expect(fake.calls[0].chairs).toMatchObject({ npc: "gemma4:31b", referee: "gemma4:31b" });
    expect(fake.calls[0].worldId).toBeTruthy();
  });

  it("refuses a token that did not pass, and an unknown referee", async () => {
    const fake = fakeRunner();
    const base = await start({ together: fake.runner });
    expect((await post(`${base}/api/together`, { token: "made-up" })).status).toBe(400);
    const token = await passedToken(base);
    expect((await post(`${base}/api/together`, { token, referee: "nobody" })).status).toBe(400);
    expect(fake.calls).toHaveLength(0);
  });
});

describe("POST /api/together/turn -- only to a seat that is waiting", () => {
  it("409 for an unknown session, and for a session whose seat is not awaiting a turn", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => (release = r));
    const fake = fakeRunner({ between: () => gate });
    const base = await start({ together: fake.runner });
    const s = await join(base, await passedToken(base));
    expect((await post(`${base}/api/together/turn`, { session: "nope", kind: "say", text: "hi" })).status).toBe(409);
    await s.until("awaiting");
    expect((await post(`${base}/api/together/turn`, { session: s.id, kind: "say", text: "hi" })).status).toBe(202);
    // The runner is between rounds (held at the gate): nothing is waiting for a turn.
    expect((await post(`${base}/api/together/turn`, { session: s.id, kind: "say", text: "again" })).status).toBe(409);
    release();
    await s.until("awaiting");
    expect((await post(`${base}/api/together/turn`, { session: s.id, kind: "end" })).status).toBe(202);
    await s.until("done");
    // The session is over: nothing to deliver to.
    expect((await post(`${base}/api/together/turn`, { session: s.id, kind: "say", text: "late" })).status).toBe(409);
  });

  it("400 on a bad kind, empty or too-long text, and a body that is not JSON", async () => {
    const fake = fakeRunner();
    const base = await start({ together: fake.runner });
    const s = await join(base, await passedToken(base));
    await s.until("awaiting");
    const turn = (body: unknown) => post(`${base}/api/together/turn`, body);
    expect((await turn({ session: s.id, kind: "shout", text: "hi" })).status).toBe(400);
    expect((await turn({ session: s.id, kind: "say", text: "   " })).status).toBe(400);
    expect((await turn({ session: s.id, kind: "act" })).status).toBe(400);
    expect((await turn({ session: s.id, kind: "act", text: "x".repeat(1001) })).status).toBe(400);
    expect((await fetch(`${base}/api/together/turn`, { method: "POST", body: "{" })).status).toBe(400);
    // None of those reached the seat: it is still waiting, and a good turn goes through.
    expect(fake.turns).toEqual([]);
    expect((await turn({ session: s.id, kind: "act", text: "x".repeat(1000) })).status).toBe(202);
    await s.until("human-turn");
    expect(fake.turns).toEqual([{ kind: "act", text: "x".repeat(1000) }]);
  });
});

describe("together mode shares the lab's one-job lock", () => {
  it("while a session runs, /api/check, /api/run and another /api/together are refused with 409; after it ends they work", async () => {
    const fake = fakeRunner();
    const base = await start({ together: fake.runner });
    const token = await passedToken(base);
    const s = await join(base, token);
    await s.until("awaiting");
    expect((await post(`${base}/api/check`, { problem: PB })).status).toBe(409);
    expect((await post(`${base}/api/run`, { token })).status).toBe(409);
    expect((await post(`${base}/api/together`, { token })).status).toBe(409);
    await post(`${base}/api/together/turn`, { session: s.id, kind: "end" });
    await s.until("done");
    await fake.finished;
    expect((await post(`${base}/api/check`, { problem: PB })).status).toBe(200);
  });

  it("a session cannot start while another job holds the lock", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => (release = r));
    const slow: AuthorModel = async () => (await gate, { text: worldBody, meta: {} });
    const fake = fakeRunner();
    let first = true;
    const gated: AuthorModel = async (r) => (first ? ((first = false), author(r)) : slow(r));
    const base2 = await start({ together: fake.runner, authors: [{ key: "gemma", label: "G", id: "g", local: true, model: gated }] });
    const token2 = await passedToken(base2);
    const checking = post(`${base2}/api/check`, { problem: PB });
    await new Promise((r) => setTimeout(r, 50));
    expect((await post(`${base2}/api/together`, { token: token2 })).status).toBe(409);
    release();
    await (await checking).text();
    expect(fake.calls).toHaveLength(0);
  });
});

describe("the seat ends when nobody is there", () => {
  it("a client disconnect resolves the waiting seat with end and frees the lock", async () => {
    const fake = fakeRunner();
    const base = await start({ together: fake.runner });
    const token = await passedToken(base);
    const abort = new AbortController();
    const s = await join(base, token, {}, abort.signal);
    await s.until("awaiting");
    abort.abort();
    await fake.finished;
    expect(fake.turns).toEqual([{ kind: "end" }]);
    expect((await post(`${base}/api/check`, { problem: PB })).status).toBe(200);
  });

  it("a client that goes away while the GPU is being prepared still ends the seat at once, and frees the lock", async () => {
    let release: () => void = () => undefined;
    let preparing: () => void = () => undefined;
    const started = new Promise<void>((r) => (preparing = r));
    const gate = new Promise<void>((r) => (release = r));
    const fake = fakeRunner();
    // Cloud author and auditor, so the check does not prepare the GPU; the session is the first to.
    const base = await start({
      together: fake.runner,
      authors: [{ key: "claude", label: "Sonnet", id: "claude-sonnet-5-5", local: false, model: author }],
      prepare: async () => {
        preparing();
        await gate;
      },
    });
    const token = await passedToken(base);
    const abort = new AbortController();
    const joining = post(`${base}/api/together`, { token }, abort.signal).catch(() => null);
    await started;
    abort.abort();
    await joining;
    await new Promise((r) => setTimeout(r, 30));
    release();
    await fake.finished;
    expect(fake.turns).toEqual([{ kind: "end" }]);
    expect((await post(`${base}/api/check`, { problem: PB })).status).toBe(200);
  });

  it("an idle seat ends itself after the idle limit", async () => {
    const fake = fakeRunner();
    const base = await start({ together: fake.runner, idleMs: 40 });
    const s = await join(base, await passedToken(base));
    await s.until("awaiting");
    const done = await s.until("done");
    expect(done.result).toMatchObject({ outcome: "ended" });
    expect(fake.turns).toEqual([{ kind: "end" }]);
    expect(s.events.some((e) => e.type === "idle-end")).toBe(true);
  });

  it("a turn in time resets the idle clock", async () => {
    const fake = fakeRunner({ rounds: 2 });
    const base = await start({ together: fake.runner, idleMs: 120 });
    const s = await join(base, await passedToken(base));
    await s.until("awaiting");
    await new Promise((r) => setTimeout(r, 60));
    expect((await post(`${base}/api/together/turn`, { session: s.id, kind: "say", text: "hello" })).status).toBe(202);
    await s.until("awaiting");
    await new Promise((r) => setTimeout(r, 80));
    expect((await post(`${base}/api/together/turn`, { session: s.id, kind: "say", text: "still here" })).status).toBe(202);
    const done = await s.until("done");
    expect(done.result).toMatchObject({ outcome: "out-of-rounds" });
    expect(fake.turns.map((t) => t.kind)).toEqual(["say", "say"]);
  });

  it("a runner that throws is reported as an error event and frees the lock", async () => {
    const base = await start({ together: async () => { throw new Error("boom"); } });
    const s = await join(base, await passedToken(base));
    const err = await s.until("error");
    expect(err.error).toBe("boom");
    expect((await post(`${base}/api/check`, { problem: PB })).status).toBe(200);
  });
});

describe("the lab page's together mode", () => {
  it("has a Join in button, the turn box with Say / Do / End, the view, and talks to both endpoints", () => {
    for (const id of ['id="join"', 'id="turn"', 'id="say"', 'id="do"', 'id="end"', 'id="view"', 'id="together"']) expect(LAB_PAGE).toContain(id);
    expect(LAB_PAGE).toContain("/api/together");
    expect(LAB_PAGE).toContain("/api/together/turn");
    expect(LAB_PAGE).toContain("Join in");
  });

  it("handles only record types the loop emits, and a turn that fails to send can be retried", () => {
    expect(LAB_PAGE).not.toContain("npc-say");
    expect(LAB_PAGE).toMatch(/try\{r=await fetch\("\/api\/together\/turn"/);
  });
});

describe("slimRecord for together records", () => {
  it("drops the system prompts from together-start, as from run-start", () => {
    const slim = slimRecord({ type: "together-start", worldId: w.id, world: w, gameId: "g", state: { t: 0, entities: [], items: [] }, maxRounds: 20, npcSystem: "N", refereeSystem: "R", wholeAttemptSystem: "W", versions: {}, chairs: { npc: "gemma4:31b" } });
    expect(slim).toMatchObject({ type: "together-start", maxRounds: 20, chairs: { npc: "gemma4:31b" } });
    for (const key of ["npcSystem", "refereeSystem", "wholeAttemptSystem"]) expect(slim[key]).toBeUndefined();
  });
});
