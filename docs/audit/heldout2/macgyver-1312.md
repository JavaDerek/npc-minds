# macgyver-1312

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:31:34.363Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1312.provenance.json`.

## Problem text

> You're having a picnic in the dining room and accidentally knock over a bottle of mustard, causing a large sticky mess on the floor. The only items available are a napkin, a spatula, a plastic fork, a piece of bread, a stack of paper plates, and a sponge that is soaked in a soapy solution. How can you effectively clean up the mustard spill without leaving any residue behind using only these items?

## The world

**Scene:** the dining room (`dining_room`): A dining room where you are having an indoor picnic. A bottle of mustard has been accidentally knocked over, leaving a large sticky spill on the floor.

**Person:** you (`you`): You are in the dining room with several everyday items available for handling the spill.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| dining_room_floor | the dining room floor | the dining room | The floor of the dining room. | mustard_residue = 9 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| mustard_bottle | the mustard bottle | the dining room | A bottle used to contain mustard. | hollow = 1 flag (0..1) |
| mustard_spill | the mustard spill | the dining room | A large quantity of sticky mustard, modeled as one item. | — |
| napkin | the napkin | you | An ordinary napkin. | length = 30 cm (0..30)<br>bendable = 1 flag (0..1) |
| spatula | the spatula | you | A handheld spatula. | length = 30 cm (0..30)<br>bendable = 0 flag (0..1) |
| plastic_fork | the plastic fork | you | A disposable fork made of plastic. | length = 17 cm (0..17) |
| bread | the bread | you | A piece of bread. | — |
| paper_plates | the paper plates | you | A stack of disposable paper plates, modeled as one item. | bendable = 1 flag (0..1) |
| sponge | the sponge | you | An absorbent sponge soaked in a soapy solution. | bendable = 1 flag (0..1) |

## Goal (all of)

- the dining room floor's mustard_residue <= 2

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
