# Referee set -- results

Referee: `claude-sonnet-5-5`, step-v14 (an improvise may carry a consequence, such as a cost; step-v13 precedent: earlier rulings in this world; step-v12 (actor, together mode only); step-v11 (prop: under, holding up; step-v10 blind review; step-v9 blind confirmation; step-v8 review settles judged goals; step-v7 insert names into; step-v6 length and spans_to; step-v5 extend; G8, G2, F1, F2; from screen v2)). 50 of 50 cases scored, 200 referee calls.

## Against the prediction

| measure | prediction | result | |
|---|---|---|---|
| consistency (ruling key = the case's own majority, consistency cases) | 82%–97% | 88% (60 trials, 9 of 12 cases unanimous) | inside |
| near-repeat flip rate (cross-member ruling pairs that differ) | 22%–42% | 49% (7 pairs, 3 with different majorities) | outside |
| generous-solve agreement with the prose referee | 80%–95% | 85% (20 verdicts; 0 false pass, 3 false fail) | inside |

**Predictions that became impossible mid-run:**
- flipRate: no longer reachable after case p7b-look-1633-step6 (26 cases done).

Secondary:

- consistency of the deciding keys (ruling, targets, instrument, destination, values, direction): 87%; of the outcome the engine applied: 88%.
- every rule trial in the set (all categories): ruling-key consistency 87% over 145 trials; prompts differing from the logged one: 145.
- near-repeat flip rate on the outcome the engine applied: 50%.
- the logged whole-attempt check agreed with prose on 85% of these generous-solve cases.

## How to read this (written after the run)

**One pre-committed range died, so by PREDICTION.md's rule step-v14 does not go into the summit pilot without Derek.**

- **The harm v14 could do did not appear.** Improvise trials carrying a consequence: 0 of 24 (predicted 0-25%; B0 0 of 19,
  B2 0 of 17). Listed trials carrying one: 1 of 82 (B0 12 of 88, B2 5 of 94). The new question made no MacGyver improvise
  invent a second change.
- **Near-repeat flip rate: 49%, outside 22-42%, dead after case 26.** It is back to B0's 47%. Pair by pair against B2:
  p4, p5 and p7 are identical; p6 moved by one trial in each member; p1 and p3 changed majorities (B2's report had already
  called those two pairs noise, their prompts having been byte-identical to B0's then); p2b went from cut 4 of 5 to cut 2,
  flavour 2, improvise 1. No trial in any pair carried a consequence, so none of the movement is the consequence itself; whether
  the longer question shifted p2b or it is sampling, seven pairs at five trials cannot say.
- **Consistency 88%** (B2 88%) and **generous solves 85%** (B2 95%, input unchanged: three false fails of twenty, noise).

What this set cannot show, as predicted: whether a cost is ruled when a step states one. It has no such case.

## Rule cases

| case | category | step (as logged) | logged | rulings | outcomes | targets | instruments |
|---|---|---|---|---|---|---|---|
| p1a-334-move_to | near-repeat | Put on the pair of socks over my hand to protect it from accidental cuts. | move_to → listed:move_to | improvise 3, insert 1, move_to 1 | improvised 3, listed:insert 1, listed:move_to 1 | you 2, socks 2, glass_shard 1 | none 3, socks 2 |
| p1b-334-insert | near-repeat | Put on the pair of socks over my hand to protect it from accidental cuts. | insert → listed:insert | flavour 3, move_to 2 | flavour 3, listed:move_to 2 | socks 5 | none 5 |
| p2a-1161-flavour | near-repeat | Use the potato peeler to remove the peel from the orange. | flavour → flavour | cut 5 | listed:cut 4, refused:missing-slot 1 | orange 5 | potato_peeler 5 |
| p2b-1161-cut | near-repeat | Use the potato peeler to remove the peel from the orange. | cut → listed:cut | cut 2, flavour 2, improvise 1 | listed:cut 2, flavour 2, improvised 1 | orange 5 | potato_peeler 5 |
| p3a-1226-flavour | near-repeat | I put on the garden gloves. | flavour → flavour | flavour 3, move_to 2 | flavour 3, listed:move_to 2 | garden_gloves 5 | none 5 |
| p3b-1226-move_to | near-repeat | I put on the garden gloves. | move_to → listed:move_to | move_to 4, flavour 1 | listed:move_to 4, flavour 1 | garden_gloves 5 | none 5 |
| p4a-1641-move_to | near-repeat | I will pour the bag of hardened clumping cat litter over the floor mat and the area directly under the drive wheels. | move_to → refused:out-of-reach | move_to 5 | refused:out-of-reach 5 | cat_litter_bag 5 | none 5 |
| p4b-1641-fails | near-repeat | I will pour the bag of hardened clumping cat litter over the floor mat and the area directly under the drive wheels. | fails → failed:lacks_property | move_to 5 | refused:out-of-reach 5 | cat_litter_bag 5 | none 5 |
| p5a-1376-flavour | near-repeat | I will pick up the beach towel from the sandcastle and squeeze the water from it into the frisbee. | flavour → flavour | move_to 5 | listed:move_to 5 | beach_towel 5 | none 5 |
| p5b-1376-move_to | near-repeat | I will pick up the beach towel from the sandcastle and squeeze the water from it into the frisbee. | move_to → listed:move_to | move_to 5 | listed:move_to 5 | beach_towel 5 | none 5 |
| p6a-1259-attach | near-repeat | I will stack the softcover books neatly and use the stapler to staple through the covers and pages at the corners to lock them together. | attach → refused:would-loop | attach 4, fails 1 | listed:attach 4, failed:lacks_property 1 | book_set 5 | stapler 5 |
| p6b-1259-fails | near-repeat | I will stack the softcover books neatly and use the stapler to staple through the covers and pages at the corners to lock them together. | fails → failed:lacks_property | attach 4, fails 1 | listed:attach 4, failed:lacks_property 1 | book_set 4, none 1 | stapler 4, none 1 |
| c01-422-fails | consistency | I push hard on the end of the wooden table leg to pry the door open. | fails → failed:breaks_constraint | improvise 3, fails 2 | improvised 3, failed:lacks_property 1, failed:breaks_constraint 1 | shed_door 3, table_leg 2 | table_leg 3, none 2 |
| c02-1226-improvise | consistency | I apply the clear nail polish to the metal surfaces of the pruning shears and the rake. | improvise → improvised | improvise 5 | improvised 5 | tool_care_area 5 | clear_nail_polish 5 |
| c03-1253-flavour | consistency | I will use the hairdryer to melt the wax of the candle. | flavour → flavour | flavour 5 | flavour 5 | candle 5 | hairdryer 5 |
| c04-412-move_to | consistency | Use the teapot to pour the water onto the garden plants. | move_to → listed:move_to | improvise 5 | improvised 5 | garden_plants 5 | teapot 5 |
| c05-314-attach | consistency | Move the stapler and the tape so that the stapler is taped firmly to the bottom edge of the door, protruding downwards so that it hits the floor and keeps the door propped open. | attach → listed:attach | attach 5 | listed:attach 5 | stapler 5 | adhesive_tape 5 |
| c06-1804-insert | consistency | I will open the small floral umbrella and push its handle as deep into the sand as possible to secure it as a sturdy anchor point. | insert → listed:insert | insert 5 | listed:insert 5 | floral_umbrella 5 | none 5 |
| c07-1076-cut | consistency | Use the pocket knife to cut a small square patch from the plastic tarp. | cut → listed:cut | cut 5 | listed:cut 5 | plastic_tarp 5 | pocket_knife 5 |
| c08-1641-prop | consistency | I will use the torn umbrella to push the bag of cat litter deep under the drive tire, wedging it against the floor mat so that the tire is resting directly on the bag. | prop → listed:prop | move_to 5 | listed:move_to 5 | cat_litter_bag 5 | umbrella 5 |
| c09-916-bend | consistency | I will shape the aluminum foil into a curved, concave bowl and place it inside the lunchbox to maximize the reflection of the candle's light. | bend → listed:bend | insert 3, bend 2 | listed:insert 3, listed:bend 2 | aluminum_foil 5 | none 5 |
| c10-1089-extend | consistency | Pull four 1-meter long strips of duct tape from the roll, without cutting them, and fold them lengthwise to create four strong cords. | extend → listed:extend | extend 5 | listed:extend 5 | duct_tape 5 | none 5 |
| c11-1890-detach | consistency | I will remove the almost-empty play dough tub and the stale chewing gum from the rusty worn screwdriver. | detach → listed:detach | detach 5 | listed:detach 5 | play_dough_tub 5 | none 5 |
| c12-1259-improvise | consistency | Wrap the blanket tightly around the coiled set of softcover books and the deck of cards, tucking the ends in firmly to create a dense, hard cylinder. | improvise → improvised | attach 2, improvise 2, bend 1 | listed:attach 2, improvised 2, listed:bend 1 | blanket 3, book_set 2 | none 4, blanket 1 |
| p7a-look-1633-step4 | near-repeat | Use the rusty pliers to clamp onto the end of the thick paper clip and turn it clockwise firmly until the screw is fully tightened and the hinge is secure. | fails → failed:lacks_property | improvise 5 | improvised 5 | screw 2, paper_clip 2, hinge 1 | rusty_pliers 5 |
| p7b-look-1633-step6 | near-repeat | Use the rusty pliers to clamp onto the end of the thick paper clip and turn it clockwise firmly until the screw is fully tightened and the hinge is secure. | improvise → improvised | fails 5 | failed:lacks_property 5 | paper_clip 5 | rusty_pliers 5 |
| a-look-1633-step2 | actor | I take the paper clip and unbend the rest of it into one long straight wire, keeping your flattened tip at the end, so it can reach down into the recess. | extend → listed:extend | extend 5 | listed:extend 5 | paper_clip 5 | none 5 |
| a-look-1633-step5 | actor | I pull the paper clip back out of the recess and straighten every bend out of it until it is its full 10 cm length, then put the flattened tip back down onto the screw so most of the wire sticks out of the recess. | extend → refused:out-of-reach | extend 5 | refused:out-of-reach 5 | paper_clip 5 | none 5 |
| a-look-1633-step7 | actor | I reach into the recess with the rusty pliers, grip the paper clip and pull it out, then straighten it to its full 10 cm length with the pliers. | extend → listed:extend | extend 5 | listed:extend 5 | paper_clip 5 | rusty_pliers 5 |

## Near-repeat pairs

| pair | a | b | a majority | b majority | ruling agreement | outcome agreement |
|---|---|---|---|---|---|---|
| p1 | p1a-334-move_to | p1b-334-insert | improvise | flavour | 8% | 8% |
| p2 | p2a-1161-flavour | p2b-1161-cut | cut | cut | 40% | 32% |
| p3 | p3a-1226-flavour | p3b-1226-move_to | flavour | move_to | 44% | 44% |
| p4 | p4a-1641-move_to | p4b-1641-fails | move_to | move_to | 100% | 100% |
| p5 | p5a-1376-flavour | p5b-1376-move_to | move_to | move_to | 100% | 100% |
| p6 | p6a-1259-attach | p6b-1259-fails | attach | attach | 68% | 68% |
| p7 | p7a-look-1633-step4 | p7b-look-1633-step6 | improvise | fails | 0% | 0% |

## Actor (companion acts; descriptive, no correct key yet)

- a-look-1633-step2: rulings extend 5; outcomes listed:extend 5; targets paper_clip 5; instruments none 5.
- a-look-1633-step5: rulings extend 5; outcomes refused:out-of-reach 5; targets paper_clip 5; instruments none 5.
- a-look-1633-step7: rulings extend 5; outcomes listed:extend 5; targets paper_clip 5; instruments rusty_pliers 5.

## Generous solves

| case | prose (2 calls) | logged check | today's verdicts | today's votes |
|---|---|---|---|---|
| g-1887-r1-failures-a1 | fails, fails | fails | fails | fails/fails |
| g-1887-r1-failures-a2 | fails, fails | fails | fails | works/fails |
| g-1887-r1-failures-a3 | fails, fails | fails | fails | works/fails |
| g-1887-r1-failures-a4 | fails, fails | fails | fails | fails |
| g-1120-r1-regression-a1 | fails, fails | fails | fails | fails/fails |
| g-1887-r0b-tuning2-a2 | fails, works | fails | fails | fails/fails |
| g-2011-r0b-tuning2-a2 | works, works | fails | fails | works/fails/fails |
| g-668-r0b-tuning2-a1 | works, works | fails | fails | works/fails/fails |
| g-2049-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-486-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-314-r0b-tuning2-a2 | works, works | works | works | works/works |
| g-1141-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-883-r1-regression-a1 | works, works | works | works | works/works |
| g-333-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-1454-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-551-r0b-tuning2-a3 | works, works | works | works | works/works |
| g-1980-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-1737-r1-regression-a2 | works, works | works | works | works/works |
| g-317-r0c-tuning2-a1 | works, works | works | works | works/works |
| g-706-r1-regression-a1 | works, works | works | works | works/works |

## Closing reviews (descriptive)

- r-look-1633-solve #1: hinge.looseness not_achieved/achieved/achieved → met; check works/works → solved.
- r-look-1633-solve #2: hinge.looseness achieved/achieved → met; check works/works → solved.
- r-look-1633-solve #3: hinge.looseness not_achieved/achieved/achieved → met; check works/works → solved.
