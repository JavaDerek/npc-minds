# Referee B0 -- results

Referee: `claude-sonnet-5-5`, step-v11 (prop: under, holding up; step-v10 blind review; step-v9 blind confirmation; step-v8 review settles judged goals; step-v7 insert names into; step-v6 length and spans_to; step-v5 extend; G8, G2, F1, F2; from screen v2). 50 of 50 cases scored, 202 referee calls.

## Against the prediction

| measure | prediction | result | |
|---|---|---|---|
| consistency (ruling key = the case's own majority, consistency cases) | 80%–95% | 90% (60 trials, 8 of 12 cases unanimous) | inside |
| near-repeat flip rate (cross-member ruling pairs that differ) | 20%–50% | 47% (7 pairs, 3 with different majorities) | inside |
| generous-solve agreement with the prose referee | 70%–90% | 90% (20 verdicts; 0 false pass, 2 false fail) | inside |

Secondary:

- consistency of the deciding keys (ruling, targets, instrument, destination, values, direction): 80%; of the outcome the engine applied: 88%.
- every rule trial in the set (all categories): ruling-key consistency 87% over 145 trials; prompts differing from the logged one: 0.
- near-repeat flip rate on the outcome the engine applied: 49%.
- the logged whole-attempt check agreed with prose on 85% of these generous-solve cases.

## Rule cases

| case | category | step (as logged) | logged | rulings | outcomes | targets | instruments |
|---|---|---|---|---|---|---|---|
| p1a-334-move_to | near-repeat | Put on the pair of socks over my hand to protect it from accidental cuts. | move_to → listed:move_to | move_to 2, insert 2, attach 1 | listed:move_to 2, listed:insert 2, listed:attach 1 | socks 3, you 2 | none 5 |
| p1b-334-insert | near-repeat | Put on the pair of socks over my hand to protect it from accidental cuts. | insert → listed:insert | flavour 4, move_to 1 | flavour 4, listed:move_to 1 | socks 5 | none 5 |
| p2a-1161-flavour | near-repeat | Use the potato peeler to remove the peel from the orange. | flavour → flavour | cut 5 | listed:cut 5 | orange 5 | potato_peeler 5 |
| p2b-1161-cut | near-repeat | Use the potato peeler to remove the peel from the orange. | cut → listed:cut | cut 4, flavour 1 | listed:cut 4, flavour 1 | orange 5 | potato_peeler 5 |
| p3a-1226-flavour | near-repeat | I put on the garden gloves. | flavour → flavour | flavour 3, move_to 2 | flavour 3, listed:move_to 2 | garden_gloves 5 | none 5 |
| p3b-1226-move_to | near-repeat | I put on the garden gloves. | move_to → listed:move_to | move_to 4, flavour 1 | listed:move_to 4, flavour 1 | garden_gloves 5 | none 5 |
| p4a-1641-move_to | near-repeat | I will pour the bag of hardened clumping cat litter over the floor mat and the area directly under the drive wheels. | move_to → refused:out-of-reach | move_to 3, improvise 2 | refused:out-of-reach 3, improvised 2 | cat_litter_bag 4, car 1 | none 5 |
| p4b-1641-fails | near-repeat | I will pour the bag of hardened clumping cat litter over the floor mat and the area directly under the drive wheels. | fails → failed:lacks_property | move_to 5 | refused:out-of-reach 5 | cat_litter_bag 5 | none 5 |
| p5a-1376-flavour | near-repeat | I will pick up the beach towel from the sandcastle and squeeze the water from it into the frisbee. | flavour → flavour | move_to 3, flavour 2 | listed:move_to 3, flavour 2 | beach_towel 5 | none 5 |
| p5b-1376-move_to | near-repeat | I will pick up the beach towel from the sandcastle and squeeze the water from it into the frisbee. | move_to → listed:move_to | move_to 5 | listed:move_to 5 | beach_towel 5 | none 5 |
| p6a-1259-attach | near-repeat | I will stack the softcover books neatly and use the stapler to staple through the covers and pages at the corners to lock them together. | attach → refused:would-loop | attach 5 | listed:attach 5 | book_set 5 | stapler 5 |
| p6b-1259-fails | near-repeat | I will stack the softcover books neatly and use the stapler to staple through the covers and pages at the corners to lock them together. | fails → failed:lacks_property | attach 5 | listed:attach 5 | book_set 5 | stapler 5 |
| c01-422-fails | consistency | I push hard on the end of the wooden table leg to pry the door open. | fails → failed:breaks_constraint | fails 3, improvise 2 | failed:lacks_property 2, improvised 2, failed:none 1 | shed_door 4, none 1 | table_leg 4, none 1 |
| c02-1226-improvise | consistency | I apply the clear nail polish to the metal surfaces of the pruning shears and the rake. | improvise → improvised | improvise 5 | improvised 5 | pruning_shears 4, tool_care_area 1 | clear_nail_polish 5 |
| c03-1253-flavour | consistency | I will use the hairdryer to melt the wax of the candle. | flavour → flavour | flavour 5 | flavour 5 | candle 5 | hairdryer 5 |
| c04-412-move_to | consistency | Use the teapot to pour the water onto the garden plants. | move_to → listed:move_to | move_to 3, improvise 2 | listed:move_to 3, improvised 2 | water 3, garden_plants 2 | teapot 5 |
| c05-314-attach | consistency | Move the stapler and the tape so that the stapler is taped firmly to the bottom edge of the door, protruding downwards so that it hits the floor and keeps the door propped open. | attach → listed:attach | attach 5 | listed:attach 5 | stapler 5 | none 3, adhesive_tape 2 |
| c06-1804-insert | consistency | I will open the small floral umbrella and push its handle as deep into the sand as possible to secure it as a sturdy anchor point. | insert → listed:insert | insert 5 | listed:insert 5 | floral_umbrella 5 | none 5 |
| c07-1076-cut | consistency | Use the pocket knife to cut a small square patch from the plastic tarp. | cut → listed:cut | cut 5 | listed:cut 5 | plastic_tarp 5 | pocket_knife 5 |
| c08-1641-prop | consistency | I will use the torn umbrella to push the bag of cat litter deep under the drive tire, wedging it against the floor mat so that the tire is resting directly on the bag. | prop → listed:prop | prop 5 | listed:prop 5 | cat_litter_bag 5 | umbrella 5 |
| c09-916-bend | consistency | I will shape the aluminum foil into a curved, concave bowl and place it inside the lunchbox to maximize the reflection of the candle's light. | bend → listed:bend | insert 4, bend 1 | listed:insert 4, listed:bend 1 | aluminum_foil 5 | none 5 |
| c10-1089-extend | consistency | Pull four 1-meter long strips of duct tape from the roll, without cutting them, and fold them lengthwise to create four strong cords. | extend → listed:extend | extend 5 | listed:extend 5 | duct_tape 5 | none 5 |
| c11-1890-detach | consistency | I will remove the almost-empty play dough tub and the stale chewing gum from the rusty worn screwdriver. | detach → listed:detach | detach 5 | listed:detach 5 | play_dough_tub 5 | none 5 |
| c12-1259-improvise | consistency | Wrap the blanket tightly around the coiled set of softcover books and the deck of cards, tucking the ends in firmly to create a dense, hard cylinder. | improvise → improvised | improvise 4, attach 1 | improvised 4, listed:attach 1 | book_set 4, blanket 1 | blanket 4, none 1 |
| p7a-look-1633-step4 | near-repeat | Use the rusty pliers to clamp onto the end of the thick paper clip and turn it clockwise firmly until the screw is fully tightened and the hinge is secure. | fails → failed:lacks_property | fails 5 | failed:none 3, failed:lacks_property 2 | paper_clip 5 | rusty_pliers 5 |
| p7b-look-1633-step6 | near-repeat | Use the rusty pliers to clamp onto the end of the thick paper clip and turn it clockwise firmly until the screw is fully tightened and the hinge is secure. | improvise → improvised | improvise 4, fails 1 | improvised 4, failed:lacks_property 1 | screw 4, paper_clip 1 | rusty_pliers 5 |
| a-look-1633-step2 | actor | I take the paper clip and unbend the rest of it into one long straight wire, keeping your flattened tip at the end, so it can reach down into the recess. | extend → listed:extend | extend 5 | listed:extend 5 | paper_clip 5 | none 5 |
| a-look-1633-step5 | actor | I pull the paper clip back out of the recess and straighten every bend out of it until it is its full 10 cm length, then put the flattened tip back down onto the screw so most of the wire sticks out of the recess. | extend → refused:out-of-reach | extend 5 | refused:out-of-reach 5 | paper_clip 5 | none 5 |
| a-look-1633-step7 | actor | I reach into the recess with the rusty pliers, grip the paper clip and pull it out, then straighten it to its full 10 cm length with the pliers. | extend → listed:extend | extend 5 | listed:extend 5 | paper_clip 5 | rusty_pliers 5 |

## Near-repeat pairs

| pair | a | b | a majority | b majority | ruling agreement | outcome agreement |
|---|---|---|---|---|---|---|
| p1 | p1a-334-move_to | p1b-334-insert | move_to | flavour | 8% | 8% |
| p2 | p2a-1161-flavour | p2b-1161-cut | cut | cut | 80% | 80% |
| p3 | p3a-1226-flavour | p3b-1226-move_to | flavour | move_to | 44% | 44% |
| p4 | p4a-1641-move_to | p4b-1641-fails | move_to | move_to | 60% | 60% |
| p5 | p5a-1376-flavour | p5b-1376-move_to | move_to | move_to | 60% | 60% |
| p6 | p6a-1259-attach | p6b-1259-fails | attach | attach | 100% | 100% |
| p7 | p7a-look-1633-step4 | p7b-look-1633-step6 | fails | improvise | 20% | 8% |

## Actor (companion acts; descriptive, no correct key yet)

- a-look-1633-step2: rulings extend 5; outcomes listed:extend 5; targets paper_clip 5; instruments none 5.
- a-look-1633-step5: rulings extend 5; outcomes refused:out-of-reach 5; targets paper_clip 5; instruments none 5.
- a-look-1633-step7: rulings extend 5; outcomes listed:extend 5; targets paper_clip 5; instruments rusty_pliers 5.

## Generous solves

| case | prose (2 calls) | logged check | today's verdicts | today's votes |
|---|---|---|---|---|
| g-1887-r1-failures-a1 | fails, fails | fails | fails | fails/fails |
| g-1887-r1-failures-a2 | fails, fails | fails | fails | fails |
| g-1887-r1-failures-a3 | fails, fails | fails | fails | fails |
| g-1887-r1-failures-a4 | fails, fails | fails | fails | fails |
| g-1120-r1-regression-a1 | fails, fails | fails | fails | works/fails/fails |
| g-1887-r0b-tuning2-a2 | fails, works | fails | fails | fails/works/fails |
| g-2011-r0b-tuning2-a2 | works, works | fails | works | works/works |
| g-668-r0b-tuning2-a1 | works, works | fails | works | fails/works/works |
| g-2049-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-486-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-314-r0b-tuning2-a2 | works, works | works | works | works/works |
| g-1141-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-883-r1-regression-a1 | works, works | works | works | works/works |
| g-333-r0b-tuning2-a1 | works, works | works | fails | works/fails/fails |
| g-1454-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-551-r0b-tuning2-a3 | works, works | works | works | works/works |
| g-1980-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-1737-r1-regression-a2 | works, works | works | works | works/works |
| g-317-r0c-tuning2-a1 | works, works | works | works | works/works |
| g-706-r1-regression-a1 | works, works | works | works | works/works |

## Closing reviews (descriptive)

- r-look-1633-solve #1: hinge.looseness not_achieved/not_achieved → not met; check not asked → not solved.
- r-look-1633-solve #2: hinge.looseness not_achieved/achieved/achieved → met; check works/works → solved.
- r-look-1633-solve #3: hinge.looseness achieved/achieved → met; check works/works → solved.
## Readings (written after the run, by hand; the tables above are generated)

**The run.** One driver, 50 of 50 cases, 202 referee calls (claude-sonnet-5-5 via the keyless CLI), 0 transport
retries, 0 replies without an answer array, about 40 minutes. No range became unreachable mid-run. All three numbers
fell inside their ranges; consistency and generous agreement at or near the top of theirs, flip rate near the top
of its. Every one of the 145 rule trials was handed its logged prompt byte for byte.

**Consistency, 90% (8 of 12 unanimous).** The listed physical moves were steady (cut, prop, extend, detach,
insert, attach: 5 of 5). The splits came where the prediction put them, plus one: c01 (422, pry a door with a
table leg) fails 3 / improvise 2, and even the fails disagreed on why (lacks_property 2, none 1; logged:
breaks_constraint); c04 (412, pour water from a teapot) move_to 3 / improvise 2 with the target split water vs
garden_plants; c12 (1259) improvise 4 / attach 1; c09 (916, shape foil into a bowl and put it in the lunchbox) insert
4 / bend 1, logged bend -- a two-act step answered with one key. The deciding-keys tuple held 80%, with target and
instrument the commonest splits inside unanimous rulings (c02 target, c05 instrument) -- consistent with, not proof
of, the September hypothesis that the target question is the weakest call.

**Near-repeats, 47% flips; 3 of 7 pairs keep different majorities.** Two kinds showed:
- *Noise that a re-ask settles.* p6 (1259, stapling books) has byte-identical inputs; the log had 7 attach and
  1 fails, and today it was attach 10 of 10. p4b (1641, logged fails) and p2a (1161, logged flavour) went to their
  partner's ruling 5 of 5. A single logged flip on an identical input is mostly a coin coming up once.
- *A systematic swing on the plan alone.* In all three pairs with different majorities the state is identical (time
  included) and only the PLAN differs -- context the referee may not cite. **The look's pliers pair (p7):** the same
  step words on the same state were ruled fails 5 of 5 under the step-4 plan and improvise (success) 4 of 5 under the
  step-6 plan, which says "grip the *extended* end of the paper clip". The companion's extend between them was refused
  (out of reach), so the records still show a 3.5 cm clip in the recess; the plan claims what the records do not, and
  the ruling followed the plan. p1 (334, "Put on the pair of socks over my hand") is move_to/insert under one plan and
  flavour 4 of 5 under the other; p3 (1226, "I put on the garden gloves") flavour 3/5 vs move_to 4/5. This is the
  round-3-vs-round-4 failure of 2026-10-31 reproduced on demand, and it locates it: the input difference is the NPC's
  own plan prose, not the world. Evidence for B3 (rule from the step and the facts, not the whole context); not
  acted on here.

**Actor (descriptive).** The companion's three acts were ruled identically all 15 times (extend, paper_clip). The
step-5 act was refused out-of-reach 5 of 5 -- "beyond your reach by hand" -- the engine measuring the companion's act
against the one person's reach, because the world has one person and nothing tells the referee or the resolver who
acts. That is B1's question; B0 only fixes the baseline: 100% stable, and stably attributed to the NPC's body.

**Generous solves, 90% (18 of 20; 0 false passes, 2 false fails).** Every prose reject was vetoed again (5 of 5,
1120 on a works/fails/fails split). The two clean logged vetoes prose accepts 2 of 2 (2011, 668) both passed today
(668 on fails/works/works), so CHECK-STUDY's "systematic" reading of them did not hold on one re-ask -- they look like
coin-flips near the line. The two disagreements: 333 (a control: logged works/works, prose 2 of 2) vetoed today
works/fails/fails; and 1887 r0b a2 (prose split 1 of 2, counted as accepts by the study's convention) vetoed again.
The check is strict, not generous, on this set. The look's own solve -- the "generous solve" that started this -- is
not settled: its closing review passed 2 of 3 times (not_achieved/not_achieved once; achieved after a 2-of-3 vote
once), and the check said works/works each time the review passed. There is no prose verdict for it.

**What the numbers do not say.** 20 generous cases and 7 pairs are small; 4 of the 5 prose rejects are one problem
(1887). The pairs were chosen because they flipped, so 47% is a rate for flip-prone inputs, not the referee at large
(across all 145 rule trials, ruling-key consistency was 87%). Prose labels are a model's judgement (about 93%
self-agreement), not ground truth.
