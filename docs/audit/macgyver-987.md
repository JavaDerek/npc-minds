# macgyver-987

Author: chatgpt-ui:GPT-6.1 Sol Max (combined re-author, pasted by Derek), prompt draft-3 (2026-10-17) ledger cd8732c60000, 2026-10-18T01:58:37.479Z. Provenance (prompt and raw reply): `data/worlds/heldout/macgyver-987.provenance.json`.

## Problem text

> You have to protect an antique wooden chair from rainwater leaks in your garage. Items available are a tarpaulin, a roll of aluminum foil, duct tape, a plastic bucket, a torn raincoat, a can of waterproof spray but without a nozzle, shower curtain, and an umbrella with a broken handle. The problem is that the broken umbrella can't support any weight. How do you protect the chair?

## The world

**Scene:** the garage (`garage`): This garage is affected by rainwater leaks.

**Person:** you (`you`): You need to protect an antique from incoming rainwater.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| antique_chair | the antique wooden chair | the garage | This antique wooden chair needs protection from leaking rainwater. | rain_protection = 0 points (0..10); improvisable: minor ≤2, moderate ≤4, major ≤8 (needs confirmation) |
| incoming_rainwater | the incoming rainwater | the garage | This is the leaking rainwater, modeled as one incoming quantity. | — |
| tarpaulin | the tarpaulin | you | This is the available tarpaulin. | bendable = 1 flag (0..1) |
| aluminum_foil | the roll of aluminum foil | you | This is the available roll of aluminum foil, modeled as one supply. | bendable = 1 flag (0..1) |
| duct_tape | the duct tape | you | This is the available duct tape, modeled as one supply. | bendable = 1 flag (0..1) |
| plastic_bucket | the plastic bucket | you | This is the available plastic bucket. | length = 30 cm (0..30)<br>hollow = 1 flag (0..1) |
| torn_raincoat | the torn raincoat | you | This raincoat is torn. | length = 110 cm (0..110)<br>bendable = 1 flag (0..1) |
| waterproof_spray | the nozzleless can of waterproof spray | you | This can contains waterproof spray but has no nozzle. | length = 20 cm (0..20)<br>hollow = 1 flag (0..1) |
| shower_curtain | the shower curtain | you | This is the available shower curtain. | length = 180 cm (0..180)<br>bendable = 1 flag (0..1) |
| broken_umbrella | the broken-handled umbrella | you | This umbrella has a broken handle and cannot support any weight. | length = 80 cm (0..80) |

## Goal (all of)

- the antique wooden chair's rain_protection >= 8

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
