# macgyver-1495

Author: chatgpt-ui:GPT-6.1 Sol Max (combined re-author, pasted by Derek), prompt draft-3 (2026-10-17) ledger cd8732c60000, 2026-10-18T01:58:37.479Z. Provenance (prompt and raw reply): `data/worlds/heldout/macgyver-1495.provenance.json`.

## Problem text

> You need to color a small section of hair for costume purposes but have no temporary hair color. All you have is a comb (whose teeth are not fine enough), a hairbrush, a hair straightener, powdered eyeshadow (which is in a dark purple shade), and hairspray. The thing is, the eyeshadow is waterproof and tends to lump when compressed and the hair straightener won’t help in getting the hair color. How can you temporarily color your hair?

## The world

**Scene:** the costume preparation area (`costume_preparation`): This is the setting for preparing a costume appearance.

**Person:** you (`you`): You need temporary hair coloration for a costume and have no temporary hair color.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| hair_section | the small section of hair | you | This is the small section of hair intended for temporary coloration, modeled as one item. | bendable = 1 flag (0..1)<br>temporary_coloration = 0 points (0..10); improvisable: minor ≤2, moderate ≤4, major ≤8 (needs confirmation) |
| comb | the coarse-toothed comb | you | This comb does not have sufficiently fine teeth. | length = 20 cm (0..20) |
| hairbrush | the hairbrush | you | This is the available hairbrush. | length = 23 cm (0..23) |
| hair_straightener | the hair straightener | you | This hair straightener does not provide the needed coloration. | length = 26 cm (0..26) |
| purple_eyeshadow | the dark purple powdered eyeshadow | you | This dark purple powdered eyeshadow is waterproof and tends to form lumps when compressed. | — |
| hairspray | the hairspray | you | This is the available hairspray. | — |

## Goal (all of)

- the small section of hair's temporary_coloration >= 8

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
