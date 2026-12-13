import { randomUUID } from "node:crypto";
import type { Resolver } from "run-dmcp";
import { buildResolver } from "../effects/mechanics.js";
import { applyRuling, resolveSafely } from "../loop/run.js";
import { snapshot, type Snapshot } from "../loop/runLog.js";
import type { Confirmation, Referee, RefereeRuling } from "../referee/referee.js";
import { loadWorld, type LoadedWorld } from "../world/load.js";
import type { World } from "../world/schema.js";
import { readState, type WorldState } from "../world/state.js";
import type { ReplayStep } from "./cases.js";

export class RestoreMismatch extends Error {
  constructor(public readonly got: Snapshot, public readonly expected: Snapshot) {
    super("restore: the replayed state does not match the logged one");
    this.name = "RestoreMismatch";
  }
}

/** A referee that only answers the logged confirmations, in order; any other call is a replay bug. */
function loggedConfirmations(answers: boolean[]): Referee {
  const queue = [...answers];
  const refuse = () => Promise.reject(new Error("restore: the replay asked the referee something other than a logged confirmation"));
  return {
    rule: refuse,
    review: refuse,
    confirmReview: refuse,
    judgeAttempt: refuse,
    confirm: async (): Promise<Confirmation> => {
      if (!queue.length) throw new Error("restore: the replay asked for a confirmation the log does not hold");
      return { confirmed: queue.shift() as boolean, reference: `confirm:${randomUUID()}`, citation: null, read: { answers: [], unmatched: [], rungs: [] } };
    },
  };
}

/**
 * Loads the world fresh and replays the logged changes through the loop's own write path (applyRuling for a ruling,
 * resolveSafely for a raw resolution), then checks the state against the logged snapshot. A mismatch throws: a case
 * whose input cannot be rebuilt exactly is not that case.
 */
export async function restore(world: World, replay: readonly ReplayStep[], expected: Snapshot, options: { companion?: boolean } = {}): Promise<{ loaded: LoadedWorld; resolver: Resolver; state: WorldState }> {
  const loaded = loadWorld(world, { companion: options.companion === true });
  const resolver = buildResolver(loaded);
  for (const s of replay) {
    if (s.kind === "ruling") {
      const before = readState(loaded);
      await applyRuling(loaded, resolver, loggedConfirmations(s.confirms), { ...s.ruling, prompt: "" } as RefereeRuling, { problem: world.source.problemText, plan: s.plan, step: s.step, state: before, ...(s.actor ? { actor: s.actor } : {}) });
    } else {
      resolveSafely(loaded, resolver, s.mechanic, s.parameters);
    }
  }
  const state = readState(loaded);
  const got = snapshot(state);
  if (JSON.stringify(got) !== JSON.stringify(expected)) throw new RestoreMismatch(got, expected);
  return { loaded, resolver, state };
}
