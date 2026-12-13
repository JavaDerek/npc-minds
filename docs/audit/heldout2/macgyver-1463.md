# macgyver-1463

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:31:34.363Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1463.provenance.json`.

## Problem text

> A branch from a dead tree is threatening to fall onto your shed but you have no chainsaw. You have a roll of wire, a basketball, a thick woolen scarf, a metal coat hanger, a box of nails, and a stepladder. However, your basketball is deflated and your roll of wire is thin. How can you remove or secure the branch?

## The world

**Scene:** the yard (`yard`): An outdoor area with a dead tree beside a shed. A branch threatens to fall onto the shed. No chainsaw is available. The basketball is deflated, and the available wire is thin.

**Person:** you (`you`): You are outside with several objects available for dealing with a dangerous tree branch.

**Places beyond reach:**

| id | name | description | properties |
|---|---|---|---|
| upper_tree | the upper part of the tree | An elevated part of a tree beyond ordinary hand reach. | distance = 120 cm (0..120) |

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| dead_tree | the dead tree | the yard | A dead tree standing in the yard. | — |
| tree_branch | the tree branch | the upper part of the tree | A substantial tree branch. | length = 180 cm (0..180)<br>shed_impact_risk = 9 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| shed | the shed | the yard | An outdoor storage shed. | — |
| wire | the wire | you | A roll of thin, flexible wire. | length = 800 cm (0..800)<br>bendable = 1 flag (0..1) |
| basketball | the basketball | you | An inflatable basketball. | — |
| woolen_scarf | the woolen scarf | you | A thick scarf made of wool. | length = 180 cm (0..180)<br>bendable = 1 flag (0..1) |
| coat_hanger | the coat hanger | you | A metal coat hanger. | length = 42 cm (0..42)<br>bendable = 1 flag (0..1) |
| nails | the nails | you | A box of metal nails, modeled as one item. | — |
| stepladder | the stepladder | you | A portable folding stepladder. | length = 140 cm (0..140) |

## Goal (all of)

- the tree branch's shed_impact_risk <= 2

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
