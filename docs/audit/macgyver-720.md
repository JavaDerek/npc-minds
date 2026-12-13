# macgyver-720

Author: chatgpt-ui:GPT-6.1 Sol Max (combined re-author, pasted by Derek), prompt draft-3 (2026-10-17) ledger cd8732c60000, 2026-10-18T01:58:37.479Z. Provenance (prompt and raw reply): `data/worlds/heldout/macgyver-720.provenance.json`.

## Problem text

> You want to grill some sausages at the park but forgot the grilling tools. Available: a metal hanger, aluminum foil, plastic forks, a plastic bottle, and a pair of glasses. But your metal hanger is actually a wire hanger covered in plastic, not suitable for use with heat. How could you cook the sausages?

## The world

**Scene:** the park (`park`): This is the park where cooking is intended.

**Person:** you (`you`): You want to cook sausages and have forgotten your grilling tools.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| sausages | the sausages | you | This is the group of sausages awaiting cooking, modeled as one collection. | cooking_completion = 0 points (0..10); improvisable: minor ≤2, moderate ≤4, major ≤8 (needs confirmation) |
| coated_wire_hanger | the plastic-coated wire hanger | you | This wire hanger is covered in plastic and is unsuitable for use with heat. | length = 40 cm (0..110)<br>bendable = 1 flag (0..1) |
| aluminum_foil | the aluminum foil | you | This is the available aluminum foil, modeled as one supply. | bendable = 1 flag (0..1) |
| plastic_forks | the plastic forks | you | This is the available group of plastic forks, modeled as one collection. | — |
| plastic_bottle | the plastic bottle | you | This is the available plastic bottle. | length = 25 cm (0..25)<br>bendable = 1 flag (0..1)<br>hollow = 1 flag (0..1) |
| glasses | the pair of glasses | you | This is the available pair of glasses, modeled as one item. | length = 14 cm (0..14) |

## Goal (all of)

- the sausages's cooking_completion >= 8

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

## Reviewer notes (leak check by reading)

- (to be written)
