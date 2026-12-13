import { beforeAll, describe, expect, it } from "vitest";
import { initializeSchema } from "run-dmcp";
import { fixture } from "../../world/__fixtures__/index.js";
import { parseWorld } from "../../world/schema.js";
import { createReferee } from "../../referee/referee.js";
import { modelTransport } from "../../referee/transport.js";
import { scriptedConfirm, scriptedRefereeTransport } from "../../referee/scripted.js";
import { scriptedNpc } from "../../npc/scripted.js";
import { InfraError } from "../../infra/retry.js";
import { runProblem } from "../run.js";
import { memoryLog } from "../runLog.js";

beforeAll(() => initializeSchema());

const W = () => parseWorld(fixture("macgyver-1890"));
const okReferee = () => createReferee({ transports: [scriptedRefereeTransport([{ ruling: "flavour" }, { ruling: "flavour" }])] });

describe("a transport failure aborts the problem as infra-error; it is never the NPC's move", () => {
  it("an NPC call that fails aborts at once: no step spent, no malformed reply, outcome infra-error", async () => {
    const log = memoryLog();
    const npc = async () => {
      throw new InfraError("npc", 5, "TypeError: fetch failed");
    };
    const result = await runProblem({ world: W(), npc, referee: okReferee(), log });
    expect(result).toMatchObject({ outcome: "infra-error", solvedAtAttempt: null, steps: 0 });
    expect(log.records.some((r) => r.type === "npc-turn")).toBe(false);
    expect(log.records.find((r) => r.type === "infra-error")).toMatchObject({ chair: "npc", tries: 5, error: "TypeError: fetch failed", attempt: 1, step: 1 });
    expect(log.records.at(-1)).toMatchObject({ type: "run-end", outcome: "infra-error" });
  });

  it("an unwrapped NPC throw is treated the same way, as a one-try infra error", async () => {
    const log = memoryLog();
    const result = await runProblem({ world: W(), npc: scriptedNpc([]), referee: okReferee(), log });
    expect(result.outcome).toBe("infra-error");
    expect(log.records.find((r) => r.type === "infra-error")).toMatchObject({ chair: "npc", tries: 1 });
  });

  it("a referee model that never delivers aborts the problem; the step is not scored", async () => {
    const log = memoryLog();
    const dead = async () => {
      throw new InfraError("referee", 5, "TransportError: claude CLI exited 1");
    };
    const referee = createReferee({ transports: [modelTransport(dead)] });
    const result = await runProblem({ world: W(), npc: scriptedNpc(["STEP: I look."]), referee, log });
    expect(result).toMatchObject({ outcome: "infra-error", steps: 0 });
    expect(log.records.some((r) => r.type === "step")).toBe(false);
    expect(log.records.find((r) => r.type === "infra-error")).toMatchObject({ chair: "referee", tries: 5 });
  });

  it("a confirmation call that never delivers aborts the problem too", async () => {
    const log = memoryLog();
    const dead = async () => {
      throw new InfraError("referee", 5, "boom");
    };
    const referee = createReferee({ transports: [scriptedRefereeTransport([{ ruling: "improvise", target: "vase", property: "leak", tier: "major", direction: "lower" }])], confirmTransports: [modelTransport(dead)] });
    const result = await runProblem({ world: parseWorld(fixture("macgyver-1253")), npc: scriptedNpc(["STEP: I seal it."]), referee, log });
    expect(result.outcome).toBe("infra-error");
    expect(log.records.find((r) => r.type === "infra-error")).toMatchObject({ chair: "confirm" });
  });

  it("a DELIVERED empty or malformed reply still spends a step, as before", async () => {
    const log = memoryLog();
    const result = await runProblem({ world: W(), npc: scriptedNpc(["", "IMPOSSIBLE: no."]), referee: okReferee(), log });
    expect(result.outcome).toBe("gave_up");
    expect(log.records.find((r) => r.type === "npc-turn")).toMatchObject({ parsed: { kind: "malformed" }, error: null });
  });

  it("a delivered but unreadable referee reply still falls to the safe default, as before", async () => {
    const log = memoryLog();
    const referee = createReferee({ transports: [modelTransport(async () => ({ text: "no json", meta: {} }))], confirmTransports: [scriptedConfirm([])] });
    const result = await runProblem({ world: W(), npc: scriptedNpc(["STEP: I look.", "IMPOSSIBLE: no."]), referee, log });
    expect(result.outcome).toBe("gave_up");
    expect(log.records.find((r) => r.type === "step")).toMatchObject({ outcome: { kind: "flavour" } });
  });

  it("stamps every record with the time it was written", async () => {
    const log = memoryLog();
    await runProblem({ world: W(), npc: scriptedNpc(["IMPOSSIBLE: no."]), referee: okReferee(), log });
    for (const r of log.records) expect(r.at).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
  });
});
