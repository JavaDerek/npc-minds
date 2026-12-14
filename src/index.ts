/**
 * The public entry: what a client project may import (owner, 2026-12-14; CLAUDE.md, "TypeScript only, published engine only"). Only what
 * is generic belongs here: the choice with no world in it, and the texts a mind hears around it. A client keeps its own world, its own
 * weighing and its own overrides; this repository imports nothing from a client. `src/mind/__tests__/choice.test.ts` holds the list.
 */
export { chooseAmong, probe, probeSync, relativeTo, touched, worthOf, type Stake } from "./mind/choice.js";
export { ALTERNATIVES_QUESTION, DECIDE_VERSION, HELD_BACK, didThis } from "./loop/decide.js";
