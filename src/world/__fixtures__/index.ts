import { readFileSync } from "node:fs";
import type { World } from "../schema.js";

/** The two hand-authored TUNING fixtures (tests only; real worlds come from the step-2 author). */
export type FixtureName = "macgyver-1890" | "macgyver-1253";

export function fixture(name: FixtureName): World {
  return JSON.parse(readFileSync(new URL(`./${name}.json`, import.meta.url), "utf8")) as World;
}
