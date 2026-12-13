import { readFileSync } from "node:fs";
import { parseWorld, type World } from "../schema.js";

/**
 * Replay worlds, PINNED. A replay test re-plays a recorded run's own words and rulings, so it must run on
 * the exact world that run played -- copied verbatim from the run log's run-start record into
 * `replay/<run>/macgyver-<id>.json` -- never the live `data/worlds/` file, which re-authoring changes
 * (cfd0758 broke two replays silently; reauthor-3 of 429 broke twelve). `replayWorlds.test.ts` checks
 * each fixture against its run's log whenever that log is on disk.
 */
export const REPLAY_WORLDS_DIR = new URL("./replay/", import.meta.url);

export function replayWorld(run: string, id: string): World {
  return parseWorld(JSON.parse(readFileSync(new URL(`${run}/macgyver-${id}.json`, REPLAY_WORLDS_DIR), "utf8")));
}
