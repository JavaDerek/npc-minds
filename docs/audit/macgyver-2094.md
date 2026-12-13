# macgyver-2094

Author: chatgpt-ui:GPT-6.1 Sol Max (combined re-author, pasted by Derek), prompt draft-3 (2026-10-17) ledger cd8732c60000, 2026-10-18T01:58:37.479Z. Provenance (prompt and raw reply): `data/worlds/heldout/macgyver-2094.provenance.json`.

## Problem text

> Given that your native garden plants require fertilization and you don't have any commercial plant food in stock. You have few tools at your disposal including a rusty wheelbarrow with one wheel, rainwater collected over days, an average-sized orange can full of decaffeinated coffee grounds, a dull spade shovel, a hot pink plastic flower pot, eggshells from this morning's breakfast of scrambled eggs, and a big brand name blender that's broken and unable to blend. How can you prepare and apply a homemade plant food?

## The world

**Scene:** the native garden (`native_garden`): This is the garden where fertilization is needed.

**Person:** you (`you`): You need to provide fertilization without commercial plant food.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| native_plants | the native garden plants | the native garden | This is the group of native garden plants requiring fertilization, modeled as one collection. | nutrient_supply = 0 points (0..10); improvisable: minor ≤2, moderate ≤4, major ≤8 (needs confirmation) |
| wheelbarrow | the rusty wheelbarrow | the native garden | This rusty wheelbarrow has one wheel. | length = 130 cm (0..130)<br>hollow = 1 flag (0..1) |
| rainwater | the collected rainwater | you | This rainwater has been collected over several days and is modeled as one quantity. | — |
| coffee_grounds_can | the orange can of coffee grounds | you | This average-sized orange can is full of decaffeinated coffee grounds. | length = 15 cm (0..15)<br>hollow = 1 flag (0..1) |
| spade_shovel | the dull spade shovel | you | This spade shovel is dull. | length = 100 cm (0..100) |
| flower_pot | the hot pink plastic flower pot | you | This plastic flower pot is hot pink. | length = 25 cm (0..25)<br>hollow = 1 flag (0..1) |
| breakfast_eggshells | the breakfast eggshells | you | This is the collection of eggshells left from this morning's scrambled-egg breakfast, modeled as one item. | — |
| broken_blender | the broken blender | you | This large, branded blender is broken and cannot blend. | length = 40 cm (0..40)<br>hollow = 1 flag (0..1) |

## Goal (all of)

- the native garden plants's nutrient_supply >= 8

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
