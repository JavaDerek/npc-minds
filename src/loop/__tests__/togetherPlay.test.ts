import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { parseWorld } from "../../world/schema.js";
import { scriptedNpc } from "../../npc/scripted.js";
import type { RefereeModel } from "../../referee/transport.js";
import { playTogether } from "../../cli/play.js";
import { memoryLog, type LogRecord } from "../runLog.js";
import type { HumanTurn } from "../together.js";

beforeAll(() => initializeSchema());

/** A referee model that answers every step "flavour", citing the step's first word by range. */
const flavourModel: RefereeModel = async () => ({ text: '[{"questionId":"ruling","answerKey":"flavour","citation":{"sourceId":"step","from":1,"to":1}}]', meta: { cliModels: ["claude-sonnet-5-5"] } });

describe("playTogether -- together mode wired the way playWorld wires a run", () => {
  it("rules the human's act through the referee model, logs each exchange against the act's step, and records the chairs", async () => {
    const log = memoryLog();
    const turns: HumanTurn[] = [{ kind: "act", text: "I look under the bed." }, { kind: "end" }];
    const result = await playTogether(parseWorld(fixture("macgyver-1890")), {
      npc: scriptedNpc(["SAY: What did you see?"]),
      refereeModel: flavourModel,
      chairs: { npc: "scripted", referee: "scripted" },
      log,
      human: async () => turns.shift() ?? { kind: "end" },
      maxRounds: 5,
    });
    expect(result).toMatchObject({ worldId: "macgyver-1890", outcome: "ended", rounds: 2, steps: 1 });
    const exchange = log.records.find((r): r is Extract<LogRecord, { type: "referee-exchange" }> => r.type === "referee-exchange");
    expect(exchange).toMatchObject({ attempt: 1, step: 1, exchange: { error: null } });
    expect(exchange?.exchange.system).toContain("sensible, practical person");
    const turn = log.records.find((r): r is Extract<LogRecord, { type: "human-turn" }> => r.type === "human-turn");
    expect(exchange?.step).toBe(turn?.step);
    expect(log.records[0]).toMatchObject({ type: "together-start", maxRounds: 5, chairs: { npc: "scripted", referee: "scripted", author: expect.any(String) } });
  });
});
