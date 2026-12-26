/**
 * The public entry: what a client project may import (owner, 2026-12-14; CLAUDE.md, "TypeScript only, published engine only"). Only what
 * is generic belongs here: the choice with no world in it, the texts a mind hears around it, and the list
 * of what unlocks an act (src/mind/conditions.ts). A client keeps its own world, its own weighing and its own overrides; this repository imports nothing from a client. `src/mind/__tests__/choice.test.ts` holds the list.
 *
 * `household` is the pieces for a world that runs on a clock with many minds (src/household/index.ts; docs/PLAN-2026-12-21-HOUSEHOLD.md):
 * the loop, asking again, the seats' words and how they are read, talk, what is remembered, the measures. Under one name, so that
 * plain words such as `clock` and `asks` do not become this package's top-level names.
 */
export { chooseAmong, probe, probeSync, relativeTo, touched, worthOf, type Stake } from "./mind/choice.js";
export { renderConditions, type Condition } from "./mind/conditions.js";
export { ALTERNATIVES_QUESTION, DECIDE_VERSION, HELD_BACK, didThis } from "./loop/decide.js";
export * as household from "./household/index.js";
