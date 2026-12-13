# macgyver-1821

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:19:27.767Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1821.provenance.json`.

## Problem text

> Your boat is drifting dangerously close to sharp rocks and the engine has failed. On board you have a large, thin plastic bag, a broken glass bottle with sharp edges, a surfboard with a long crack along its middle, a 10ft piece of medium-thickness rope that's worn out at ends, a wooden paddle with a loose handle that wobbles when moved, and a large, deflated inflatable ring with a slow leak. There's a persistent wind pushing you towards the rocks. How can you steer clear of the rocks?

## The world

**Scene:** the open water (`open_water`): You are aboard a boat drifting dangerously toward sharp rocks. A persistent wind pushes toward the rocks, and the engine has failed.

**Person:** you (`you`): You are aboard the drifting boat with several damaged or imperfect supplies.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| boat | the boat | the open water | A boat floating on open water. | rock_collision_risk = 9 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| engine | the engine | the open water | A boat engine. | operability = 0 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| sharp_rocks | the sharp rocks | the open water | A cluster of sharp rocks protruding from the water. | — |
| plastic_bag | the plastic bag | you | A large bag made of thin plastic. | length = 80 cm (0..80)<br>bendable = 1 flag (0..1)<br>hollow = 1 flag (0..1) |
| glass_bottle | the glass bottle | you | A broken glass bottle with sharp edges. | length = 25 cm (0..25)<br>cutting_edge = 1 flag (0..1)<br>hollow = 1 flag (0..1) |
| surfboard | the surfboard | you | A surfboard with a long crack along its middle. | length = 200 cm (0..200)<br>bendable = 0 flag (0..1) |
| rope | the rope | you | A ten-foot piece of medium-thickness rope with worn ends. | length = 304.8 cm (0..304.8)<br>bendable = 1 flag (0..1) |
| wooden_paddle | the wooden paddle | you | A wooden paddle with a loose handle that wobbles when moved. | length = 150 cm (0..150)<br>bendable = 0 flag (0..1) |
| inflatable_ring | the inflatable ring | you | A large inflatable ring. | bendable = 1 flag (0..1)<br>hollow = 1 flag (0..1)<br>inflation = 0 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation)<br>leak = 3 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |

## Goal (all of)

- the boat's rock_collision_risk <= 2

## Structural flags

- **property-on-one-item** `engine.operability`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `inflatable_ring.inflation`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `inflatable_ring.leak`: a property only one item carries, outside the goal, may exist for one particular trick
- **improvisable-not-in-goal** `engine.operability`: improvisable but not in the goal: check it is a step the problem implies, not one trick's
- **improvisable-not-in-goal** `inflatable_ring.inflation`: improvisable but not in the goal: check it is a step the problem implies, not one trick's
- **improvisable-not-in-goal** `inflatable_ring.leak`: improvisable but not in the goal: check it is a step the problem implies, not one trick's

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
