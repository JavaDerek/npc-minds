import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { playTogether, playWorld } from "../cli/play.js";
import type { AuthorModel } from "../author/author.js";
import type { NpcModel } from "../npc/model.js";
import type { LogRecord, RunLog } from "../loop/runLog.js";
import type { HumanSeat, HumanTurn, TogetherResult } from "../loop/together.js";
import type { RefereeModel } from "../referee/transport.js";
import type { World } from "../world/schema.js";
import { checkSetup, type CheckResult } from "./check.js";
import { LAB_PAGE } from "./page.js";

/**
 * The lab (Derek, 2026-10-19): type a situation; the guardrails say what is wrong with it until it passes;
 * then the engine runs it and the planning cycle streams back until it concludes, for better or worse.
 *
 *   /api/check  problem text -> the author's world -> the validator -> the audit chair, by majority. Streams.
 *   /api/run    a token that only a PASSED check hands out -> the real loop (`playWorld`, the same one
 *               `npm run play` runs), every log record streamed as it is written. A world that did not pass
 *               has no token, so it cannot be run from here.
 *   /api/together  the same token -> together mode (owner, 2026-10-31): the owner joins the NPC in one shared
 *               world and works WITH it (`playTogether`). The stream opens with {type:"session", id}; each
 *               time the human seat waits, an {type:"awaiting", round} event says a turn may be sent.
 *   /api/together/turn  {session, kind: say|act|end, text} -> 202 to the waiting seat; 409 when nothing waits.
 *               A client that goes away, or a seat idle for IDLE_MS, ends the session. A look, not a measurement.
 *
 * It adds no judgement of its own: every verdict is the existing validator, audit chair and referee. One job
 * at a time (a shared server makes a referee non-deterministic, OPEN-VARIANT §75), and each chair is picked
 * per request from the ones the caller wired -- Gemma's seats are looks, not measurements.
 */
export interface Chair<M> {
  key: string;
  label: string;
  id: string;
  /** Runs on the local GPU, so the card must be ready first. */
  local: boolean;
  model: M;
}

export interface LabOptions {
  authors: Chair<AuthorModel>[];
  auditors: Chair<RefereeModel>[];
  referees: Chair<RefereeModel>[];
  npc: { id: string; model: NpcModel };
  /** Run once, before the first job that needs the GPU: the card preflight and warm-up. A throw is reported, and tried again next time. */
  prepare?: () => Promise<void>;
  now?: () => string;
  /** Together mode's runner; the real `playTogether` unless a test injects a fake. */
  together?: TogetherRunner;
  /** How long a waiting human seat may sit idle before the session ends; default IDLE_MS. */
  idleMs?: number;
}

export type TogetherRunner = (
  world: World,
  options: { npc: NpcModel; refereeModel: RefereeModel; chairs: Record<string, string>; log: RunLog; human: HumanSeat; maxRounds?: number }
) => Promise<TogetherResult>;

/** A human seat idle this long ends the session (the GPU and the lock are not held for an empty chair). */
export const IDLE_MS = 15 * 60 * 1000;
export const MAX_TURN_CHARS = 1000;
const TURN_KINDS = new Set(["say", "act", "end"]);

interface Session {
  id: string;
  /** Set while the seat is awaiting a turn. */
  waiting: ((turn: HumanTurn) => void) | null;
  ended: boolean;
  /** Hands a turn to the waiting seat (and stops its idle clock). */
  deliver?: (turn: HumanTurn) => void;
}

const MAX_BODY_BYTES = 100_000;
const MAX_PROBLEM_CHARS = 4000;
/** A world whose audit fails is written again citing the failed lessons, this many times unless the request says otherwise (owner, 2026-11-03). */
const DEFAULT_REAUTHOR_ROUNDS = 2;
const MAX_REAUTHOR_ROUNDS = 3;
const MAX_TOKENS_KEPT = 20;

function sendJson(res: ServerResponse, status: number, value: unknown): void {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(value));
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk as Buffer);
  }
  try {
    const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** What the page needs of a log record: the prompts that repeat (and grow) every turn stay on the server. */
export function slimRecord(record: LogRecord): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...record };
  if (record.type === "run-start" || record.type === "together-start") for (const key of ["npcSystem", "refereeSystem", "wholeAttemptSystem"]) delete copy[key];
  if (record.type === "npc-turn") delete copy.messages;
  if (record.type === "referee-exchange") copy.exchange = { ...record.exchange, system: undefined };
  return copy;
}

const pick = <M>(chairs: Chair<M>[], key: unknown): Chair<M> | null => (key === undefined ? chairs[0] : (chairs.find((c) => c.key === key) ?? null));

export function createLabServer(options: LabOptions): Server {
  let ready: Promise<void> | null = null;
  const prepare = (): Promise<void> => {
    if (!options.prepare) return Promise.resolve();
    ready ??= options.prepare().catch((e) => {
      ready = null;
      throw e;
    });
    return ready;
  };
  let busy = false;
  /** Worlds that passed, by the token the check handed out. Only these can be run. */
  const passed = new Map<string, World>();
  let tokenCount = 0;

  /** Refuse, or hold the lock and open the stream. Returns the writer, or null when the response is already sent. */
  async function begin(res: ServerResponse, needsGpu: boolean): Promise<((value: unknown) => void) | null> {
    if (busy) {
      sendJson(res, 409, { error: "another job is running; one at a time" });
      return null;
    }
    busy = true;
    try {
      if (needsGpu) await prepare();
    } catch (e) {
      busy = false;
      sendJson(res, 503, { error: e instanceof Error ? e.message : String(e) });
      return null;
    }
    res.writeHead(200, { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" });
    return (value) => {
      if (!res.writableEnded && !res.destroyed) res.write(JSON.stringify(value) + "\n");
    };
  }

  async function handleCheck(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const body = await readJson(req);
    const problem = typeof body?.problem === "string" ? body.problem.trim() : "";
    if (!body || !problem) return sendJson(res, 400, { error: "problem must be a non-empty string" });
    if (problem.length > MAX_PROBLEM_CHARS) return sendJson(res, 400, { error: `a problem is at most ${MAX_PROBLEM_CHARS} characters` });
    const author = pick(options.authors, body.author);
    const auditor = pick(options.auditors, body.auditor);
    if (!author || !auditor) return sendJson(res, 400, { error: "unknown chair" });
    const rounds = body.rounds === undefined ? DEFAULT_REAUTHOR_ROUNDS : body.rounds;
    if (typeof rounds !== "number" || !Number.isInteger(rounds) || rounds < 0 || rounds > MAX_REAUTHOR_ROUNDS) return sendJson(res, 400, { error: `rounds is a whole number from 0 to ${MAX_REAUTHOR_ROUNDS}` });
    const write = await begin(res, author.local || auditor.local);
    if (!write) return;
    try {
      const result: CheckResult = await checkSetup({ problemText: problem, author, auditor, reauthorRounds: rounds, onEvent: write, now: options.now });
      let token: string | null = null;
      if (result.ok && result.world) {
        token = `t${++tokenCount}-${result.worldHash}`;
        passed.set(token, result.world);
        for (const old of [...passed.keys()].slice(0, Math.max(0, passed.size - MAX_TOKENS_KEPT))) passed.delete(old);
      }
      write({ type: "result", ...result, token, chairs: { author: author.id, auditor: auditor.id } });
    } catch (e) {
      write({ type: "error", error: e instanceof Error ? e.message : String(e) });
    } finally {
      busy = false;
      res.end();
    }
  }

  let sessionCount = 0;
  /** Stepped runs waiting to be told to go on. */
  const holds = new Map<string, (answer: "go" | "stop") => void>();

  async function handleRun(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const body = await readJson(req);
    const world = typeof body?.token === "string" ? passed.get(body.token) : undefined;
    if (!body || !world) return sendJson(res, 400, { error: "that setup has not passed the guardrails; check it first" });
    const referee = pick(options.referees, body.referee);
    if (!referee) return sendJson(res, 400, { error: "unknown chair" });
    // Stepping (owner, 2026-11-02): the loop holds before each NPC turn until /api/run/next says go on. A client
    // that leaves, or a seat idle for idleMs, stops it, so the GPU and the lock are not held for an empty chair.
    const id = `r${++sessionCount}-${Math.random().toString(36).slice(2, 10)}`;
    let idle: ReturnType<typeof setTimeout> | null = null;
    let gone = false;
    const settle = (answer: "go" | "stop"): void => {
      if (idle) clearTimeout(idle);
      idle = null;
      const resolve = holds.get(id);
      holds.delete(id);
      resolve?.(answer);
    };
    res.on("close", () => {
      if (!res.writableFinished) {
        gone = true;
        settle("stop");
      }
    });
    const write = await begin(res, true);
    if (!write) return;
    const idleMs = options.idleMs ?? IDLE_MS;
    let turn = 0;
    const beforeNpcTurn = (): Promise<"go" | "stop"> => {
      if (gone) return Promise.resolve("stop");
      return new Promise((resolve) => {
        holds.set(id, resolve);
        idle = setTimeout(() => {
          write({ type: "idle-end", idleMs });
          settle("stop");
        }, idleMs);
        write({ type: "awaiting-next", session: id, turn: ++turn });
      });
    };
    try {
      const result = await playWorld(world, {
        npc: options.npc.model,
        refereeModel: referee.model,
        chairs: { npc: options.npc.id, referee: referee.id },
        log: { write: (record) => write(slimRecord(record)) },
        ...(body.stepping === true ? { beforeNpcTurn } : {}),
      });
      write({ type: "done", result });
    } catch (e) {
      write({ type: "error", error: e instanceof Error ? e.message : String(e) });
    } finally {
      settle("stop");
      busy = false;
      res.end();
    }
  }

  async function handleNext(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const body = await readJson(req);
    const resolve = typeof body?.session === "string" ? holds.get(body.session) : undefined;
    if (!resolve) return sendJson(res, 409, { error: "that run is not waiting" });
    holds.delete(body?.session as string);
    resolve(body?.stop === true ? "stop" : "go");
    return sendJson(res, 202, { ok: true });
  }

  const sessions = new Map<string, Session>();

  async function handleTogether(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const body = await readJson(req);
    const world = typeof body?.token === "string" ? passed.get(body.token) : undefined;
    if (!body || !world) return sendJson(res, 400, { error: "that setup has not passed the guardrails; check it first" });
    const referee = pick(options.referees, body.referee);
    if (!referee) return sendJson(res, 400, { error: "unknown chair" });
    // The seat and its close listener exist BEFORE begin awaits prepare (the GPU preflight and warm-up can take
    // minutes): a client that leaves meanwhile has ended the seat already, rather than leaving the first human()
    // call to hold the lock until the idle limit.
    const session: Session = { id: `s${++sessionCount}-${Math.random().toString(36).slice(2, 10)}`, waiting: null, ended: false };
    const idleMs = options.idleMs ?? IDLE_MS;
    let idle: ReturnType<typeof setTimeout> | null = null;
    const finish = (turn: HumanTurn): void => {
      if (idle) clearTimeout(idle);
      idle = null;
      const resolve = session.waiting;
      session.waiting = null;
      resolve?.(turn);
    };
    const endSeat = (): void => {
      session.ended = true;
      finish({ kind: "end" });
    };
    res.on("close", () => {
      if (!res.writableFinished) endSeat();
    });
    const write = await begin(res, true);
    if (!write) return;
    if (res.destroyed) endSeat();
    sessions.set(session.id, session);
    const human: HumanSeat = (prompt) => {
      if (session.ended) return Promise.resolve({ kind: "end" });
      return new Promise<HumanTurn>((resolve) => {
        session.waiting = resolve;
        idle = setTimeout(() => {
          write({ type: "idle-end", round: prompt.round, idleMs });
          endSeat();
        }, idleMs);
        write({ type: "awaiting", round: prompt.round });
      });
    };
    // A turn is delivered by the turn endpoint through `deliver`.
    session.deliver = finish;
    write({ type: "session", id: session.id });
    try {
      const result = await (options.together ?? playTogether)(world, {
        npc: options.npc.model,
        refereeModel: referee.model,
        chairs: { npc: options.npc.id, referee: referee.id },
        log: { write: (record) => write(slimRecord(record)) },
        human,
      });
      write({ type: "done", result });
    } catch (e) {
      write({ type: "error", error: e instanceof Error ? e.message : String(e) });
    } finally {
      endSeat();
      sessions.delete(session.id);
      busy = false;
      res.end();
    }
  }

  async function handleTurn(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const body = await readJson(req);
    if (!body || typeof body.kind !== "string" || !TURN_KINDS.has(body.kind)) return sendJson(res, 400, { error: "kind must be say, act or end" });
    const kind = body.kind as HumanTurn["kind"];
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (kind !== "end" && (!text || text.length > MAX_TURN_CHARS)) return sendJson(res, 400, { error: `text must be 1 to ${MAX_TURN_CHARS} characters` });
    const session = typeof body.session === "string" ? sessions.get(body.session) : undefined;
    if (!session || session.ended || !session.waiting || !session.deliver) return sendJson(res, 409, { error: "that session is not waiting for a turn" });
    session.deliver(kind === "end" ? { kind } : { kind, text });
    return sendJson(res, 202, { ok: true });
  }

  const describe = (chairs: Chair<unknown>[]) => chairs.map(({ key, label, id, local }) => ({ key, label, id, local }));

  return createServer((req, res) => {
    const route = `${req.method} ${req.url}`;
    const run = async (): Promise<void> => {
      if (route === "GET /") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        return void res.end(LAB_PAGE);
      }
      if (route === "GET /api/config") {
        return sendJson(res, 200, {
          chairs: { author: describe(options.authors), auditor: describe(options.auditors), referee: describe(options.referees) },
          defaults: { author: options.authors[0]?.key, auditor: options.auditors[0]?.key, referee: options.referees[0]?.key },
          npc: { id: options.npc.id },
        });
      }
      if (route === "POST /api/check") return handleCheck(req, res);
      if (route === "POST /api/run") return handleRun(req, res);
      if (route === "POST /api/run/next") return handleNext(req, res);
      if (route === "POST /api/together") return handleTogether(req, res);
      if (route === "POST /api/together/turn") return handleTurn(req, res);
      return sendJson(res, 404, { error: "not found" });
    };
    run().catch((e) => {
      if (res.headersSent) return void res.end();
      sendJson(res, 500, { error: e instanceof Error ? e.message : String(e) });
    });
  });
}
