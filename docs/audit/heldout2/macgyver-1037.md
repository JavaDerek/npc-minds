# macgyver-1037

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:19:27.767Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1037.provenance.json`.

## Problem text

> You want to fill up a kiddie pool with snow to create a snow playground for your dogs, but you don't have a shovel or bucket. You have a large blanket, a pool float, a grill spatula, a dustpan, a garden hose, a barbecue grill, and gardening gloves. The grill spatula and dustpan are small and have many holes, and the snow sifts right through them when you try to scoop. How do you fill up the pool with snow using only these items?

## The world

**Scene:** the snowy yard (`snowy_yard`): An outdoor area with snow available and a kiddie pool that you want to fill with snow as a playground for your dogs. No shovel or bucket is available.

**Person:** you (`you`): You are outside with access to several household and gardening items.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| kiddie_pool | the kiddie pool | the snowy yard | A shallow recreational pool intended for small children. | hollow = 1 flag (0..1)<br>snow_fill = 0 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| snow | the snow | the snowy yard | A quantity of loose snow covering the outdoor area, modeled as one item. | — |
| blanket | the blanket | you | A large flexible blanket. | length = 180 cm (0..180)<br>bendable = 1 flag (0..1) |
| pool_float | the pool float | you | A recreational pool float. | — |
| grill_spatula | the grill spatula | you | A small grill spatula with many holes through which snow falls when scooped. | length = 32 cm (0..32)<br>bendable = 0 flag (0..1) |
| dustpan | the dustpan | you | A small dustpan with many holes through which snow falls when scooped. | length = 25 cm (0..25)<br>hollow = 1 flag (0..1) |
| garden_hose | the garden hose | you | A flexible garden hose. | length = 600 cm (0..600)<br>bendable = 1 flag (0..1)<br>hollow = 1 flag (0..1) |
| barbecue_grill | the barbecue grill | the snowy yard | An outdoor barbecue grill. | — |
| gardening_gloves | the gardening gloves | you | A pair of protective gardening gloves, modeled as one item. | bendable = 1 flag (0..1) |

## Goal (all of)

- the kiddie pool's snow_fill >= 8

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
