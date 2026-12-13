# macgyver-1840

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:27:32.781Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1840.provenance.json`.

## Problem text

> You need to give your stubborn dog his vital medication, but he refuses to take it orally. Sadly, you don't have pill pockets. You do have a bristly hairbrush, a loaf of multigrain bread, a plastic cup with a tight lid, a jar of creamy peanut butter, a dog leash, and a sharp kitchen knife. However, your dog, unfortunately, has a severe allergy to peanut butter. How can you tactfully administer the pill to your dog using these items?

## The world

**Scene:** the dog care area (`dog_care_area`): An area where you need to administer vital medication to a stubborn dog that refuses to take it orally. No pill pockets are available. The dog has a severe peanut butter allergy.

**Person:** you (`you`): You are caring for your dog and have medication and several household items.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| dog | the dog | the dog care area | Your dog, which has a severe allergy to peanut butter. | medication_received = 0 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| medication | the medication | you | A vital medication pill prescribed for your dog. | — |
| hairbrush | the hairbrush | you | A hairbrush with stiff bristles. | length = 22 cm (0..22) |
| bread | the bread | you | A loaf of multigrain bread. | — |
| plastic_cup | the plastic cup | you | A plastic drinking cup. | hollow = 1 flag (0..1) |
| cup_lid | the cup lid | you | A tight-fitting lid made of plastic. | — |
| peanut_butter_jar | the peanut butter jar | you | A jar containing creamy peanut butter. | hollow = 1 flag (0..1) |
| dog_leash | the dog leash | you | A flexible dog leash. | length = 150 cm (0..150)<br>bendable = 1 flag (0..1) |
| kitchen_knife | the kitchen knife | you | A sharp kitchen knife. | length = 30 cm (0..30)<br>cutting_edge = 1 flag (0..1) |

## Goal (all of)

- the dog's medication_received >= 8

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
