# macgyver-779

Author: chatgpt-ui:gpt-6.1-sol-wm (shared link t_6ad2dcdfdef48191b6c8d529cbbf2db7), prompt draft-2 (2026-10-16), 2026-10-17T02:27:16.635Z. Provenance (prompt and raw reply): `data/worlds/heldout/macgyver-779.provenance.json`.

## Problem text

> A soccer ball has rolled into a thorny bush. All you have is a sketchbook, some markers, a hat, a kite, and a picnic basket. The kite string is too short to reach the soccer ball, and lacks the tensile strength to retrieve the soccer ball without breaking. How do you get the ball back without injuring yourself?

## The world

**Scene:** the thorny bush setting (`bush_setting`): The surrounding location is unspecified. Properties: your_injury = 0 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤10 (needs confirmation)

**Person:** you (`you`): You need to retrieve something without injuring yourself.

**Places beyond reach:**

| id | name | description | properties |
|---|---|---|---|
| bush_interior | the thorny interior | The interior is beyond unaided reach and obstructed by thorns. | distance = 80 cm (0..80) |

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| thorny_bush | the thorny bush | the thorny bush setting | The bush is thorny. | thorniness = 9 points (0..10) |
| soccer_ball | the soccer ball | the thorny interior | The soccer ball has rolled into a difficult position. | length = 22 cm (0..22)<br>mass = 0.43 kg (0..0.43) |
| sketchbook | the sketchbook | you | A sketchbook is available. | length = 28 cm (0..28) |
| markers | the markers | you | The markers are modeled as one aggregate group with an unspecified count. | — |
| hat | the hat | you | A hat is available. | length = 30 cm (0..30)<br>hollow = 1 flag (0..1) |
| kite | the kite | you | A kite is available. | length = 60 cm (0..60) |
| kite_string | the short weak kite string | you | The kite string is short and cannot withstand a substantial pulling load. | length = 40 cm (0..40)<br>bendable = 1 flag (0..1)<br>breaking_load = 1 N (0..1) |
| picnic_basket | the picnic basket | you | A picnic basket is available. | length = 45 cm (0..45)<br>hollow = 1 flag (0..1) |

## Goal (all of)

- the soccer ball is at you
- the thorny bush setting's your_injury == 0

## Structural flags

- **property-on-one-item** `thorny_bush.thorniness`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `soccer_ball.mass`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `kite_string.breaking_load`: a property only one item carries, outside the goal, may exist for one particular trick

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
