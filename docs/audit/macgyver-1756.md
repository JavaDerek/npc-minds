# macgyver-1756

Author: chatgpt-ui:gpt-6.1-sol-wm (shared link t_6ad2e01e7fe081918cfe622aa6b24aaa, the 'continue' reply), prompt draft-2 (2026-10-16), 2026-10-17T02:52:43.326Z. Provenance (prompt and raw reply): `data/worlds/heldout/macgyver-1756.provenance.json`.

## Problem text

> Your old, rusty garage shelf, heavily loaded with greased, heavy engine parts, is dangerously close to crashing. Unfortunately, you don't have sturdy clamps to secure it. However, you do have access to a lightweight, inflatable volleyball, a spare tire that cannot withstand the weight of the shelf, a wooden garden hoe with a porous and splintered handle, an old threadbare rug, a thin rope insufficient to support the shelf's weight, and a sizeable but warped piece of plywood. Can you prevent the looming disaster using only these items?

## The world

**Scene:** the garage (`garage`): The garage is the current setting.

**Person:** you (`you`): You are trying to prevent an imminent collapse.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| garage_shelf | the old rusty garage shelf | the garage | The old rusty shelf is heavily loaded and dangerously close to collapse. | length = 180 cm (0..180)<br>mass = 30 kg (0..30)<br>rust = 8 points (0..10)<br>collapse_risk = 9 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤10 (needs confirmation) |
| engine_parts | the greased heavy engine parts | the garage | The greased heavy engine parts are modeled as one aggregate load with an unspecified count. | mass = 150 kg (0..150)<br>greasiness = 9 points (0..10) |
| volleyball | the lightweight inflatable volleyball | you | The volleyball is lightweight and inflatable. | length = 21 cm (0..21)<br>bendable = 1 flag (0..1)<br>hollow = 1 flag (0..1)<br>mass = 0.27 kg (0..0.27) |
| spare_tire | the inadequate spare tire | the garage | The spare tire cannot withstand a very heavy supporting load. | length = 65 cm (0..65)<br>hollow = 1 flag (0..1)<br>load_limit = 50 kg (0..50) |
| garden_hoe | the wooden garden hoe | you | The wooden garden hoe has a porous, splintered handle. | length = 150 cm (0..150)<br>cutting_edge = 1 flag (0..1)<br>roughness = 9 points (0..10) |
| rug | the old threadbare rug | you | The rug is old and threadbare. | length = 180 cm (0..180)<br>bendable = 1 flag (0..1)<br>integrity = 1 points (0..10) |
| thin_rope | the insufficiently strong thin rope | you | The thin rope cannot support a very heavy load. | length = 300 cm (0..300)<br>bendable = 1 flag (0..1)<br>breaking_load = 200 N (0..200) |
| plywood | the sizeable warped plywood piece | the garage | The plywood piece is sizeable but warped. | length = 120 cm (0..120)<br>width = 80 cm (0..80)<br>warp = 8 points (0..10) |

## Goal (all of)

- the old rusty garage shelf's collapse_risk == 0

## Structural flags

- **property-on-one-item** `garage_shelf.rust`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `engine_parts.greasiness`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `spare_tire.load_limit`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `garden_hoe.roughness`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `rug.integrity`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `thin_rope.breaking_load`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `plywood.width`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `plywood.warp`: a property only one item carries, outside the goal, may exist for one particular trick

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
