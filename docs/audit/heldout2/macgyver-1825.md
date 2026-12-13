# macgyver-1825

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:19:27.767Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1825.provenance.json`.

## Problem text

> You tasked yourself with creating an intricate snow maze, aiming to only leave your footprints as a navigational instruction. You have a heavy-duty sled with a warped edge on the right side, a high-pitched whistle made of metal, a single aluminium ski pole that's bent near the bottom, a large patterned umbrella with a wooden handle, a slightly torn geographical map of the local mountain range, and a dented but reflective tin can. How can you devise a strategy to efficiently plan and create this maze with these supplies?

## The world

**Scene:** the snowy terrain (`snowy_terrain`): An open expanse of snow where you intend to create an intricate maze navigated using only footprints.

**Person:** you (`you`): You are standing on snowy terrain with supplies for creating a maze.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| snowfield | the snowfield | the snowy terrain | A continuous surface of snow. | footprint_maze_quality = 0 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| sled | the sled | you | A heavy-duty sled with a warped edge on its right side. | length = 150 cm (0..150)<br>bendable = 0 flag (0..1) |
| whistle | the whistle | you | A metal whistle that produces a high-pitched sound. | — |
| ski_pole | the ski pole | you | A single aluminium ski pole bent near its bottom. | length = 115 cm (0..115)<br>bendable = 0 flag (0..1) |
| umbrella | the umbrella | you | A large patterned umbrella with a wooden handle. | length = 90 cm (0..90)<br>bendable = 0 flag (0..1) |
| map | the map | you | A slightly torn geographical map of the local mountain range. | length = 60 cm (0..60)<br>bendable = 1 flag (0..1) |
| tin_can | the tin can | you | A dented tin can with a reflective surface. | hollow = 1 flag (0..1) |

## Goal (all of)

- the snowfield's footprint_maze_quality >= 8

## Structural flags

- none

## Validator warnings

- none

## Authoring checklist (from data/authoring-lessons.json)

- [ ] **L1** Every judged goal value has tiers wide enough that a few rulings can reach the goal from where it starts.
- [ ] **L2** No thing is declared twice: no item at the scene is the same thing as a place beyond reach, and no two items are one thing.
- [ ] **L3** The goal states the problem's aim, not a method: every join or location in it is something the problem itself asks for.
- [ ] **L4** Every item the goal requires to be somewhere could be carried or moved there by the person with the items given.
- [ ] **L5** The problem's own obstacle is improvisable or carried only by a description; it is never a fixed, non-improvisable number.
- [ ] **L6** Each aim in the goal is one judged value, with a threshold below its maximum that a few rulings can reach.
- [ ] **L7** No item, place or scene is named or described by a condition the person's acts could change (rusty, broken, wet, loose, unlit, intended); such a condition is an improvisable value instead.
- [ ] **L8** An aim to bring a value down has a threshold above its minimum that a few rulings can reach; only a value kept at none may need exactly none.
- [ ] **L9** Every item that could reach, span, prop or hang something (sticks, stakes, poles, ropes, string, tarps, hoses) declares a length.
- [ ] **L10** No place beyond reach is ground the person could simply walk onto or step down into; distance is used only for what walking cannot close.

## Reviewer notes (leak check by reading)

- (to be written)
