# Referee set -- results

Referee: `claude-sonnet-5-5`, step-v13 (precedent: earlier rulings in this world; step-v12 (actor, together mode only); step-v11 (prop: under, holding up; step-v10 blind review; step-v9 blind confirmation; step-v8 review settles judged goals; step-v7 insert names into; step-v6 length and spans_to; step-v5 extend; G8, G2, F1, F2; from screen v2)). 50 of 50 cases scored, 197 referee calls.

## Against the prediction

| measure | prediction | result | |
|---|---|---|---|
| consistency (ruling key = the case's own majority, consistency cases) | 82%–97% | 88% (60 trials, 8 of 12 cases unanimous) | inside |
| near-repeat flip rate (cross-member ruling pairs that differ) | 22%–42% | 33% (7 pairs, 1 with different majorities) | inside |
| generous-solve agreement with the prose referee | 80%–95% | 95% (20 verdicts; 0 false pass, 1 false fail) | inside |

Secondary:

- consistency of the deciding keys (ruling, targets, instrument, destination, values, direction): 82%; of the outcome the engine applied: 85%.
- every rule trial in the set (all categories): ruling-key consistency 90% over 145 trials; prompts differing from the logged one: 90.
- near-repeat flip rate on the outcome the engine applied: 33%.
- the logged whole-attempt check agreed with prose on 85% of these generous-solve cases.

## How to read this (written after the run)

**All three ranges held, but the headline flip rate overstates what B2 did, and the one prediction that named a pair
died.**

- **The named p7 prediction is dead:** at least 80% agreement predicted, 0% measured. The pair reversed: p7a went from
  fails 5/5 to improvise 5/5, p7b from improvise 4/5 to fails 5/5. The 33% flip rate matches my point estimate only by
  coincidence: p4 and p5 went to 100%, while p7 went down.
- **The pair measure cannot test precedent, and I missed that when I predicted it.** p7b's replay holds p7a's *logged*
  ruling (fails), while p7a's live trials cannot see that ruling, because it comes later. So a fresh ruling is compared
  with one anchored on an old copy of it. The same limit applies to any pair where b's history contains a.
- **What p7b itself did is what B2 was built for.** It read a "fails" on the same words, marked as ruled on the world
  as it stands, and ruled fails 5/5. This is a reading after the fact, on one case, not a pre-committed measure.
- **About 40% of the flip-rate drop is noise.** Of the 14-point drop, 5.7 points come from p1 and p3, whose prompts are
  byte-identical to B0's (p1: 8% to 36% agreement; p3: 44% to 56%). On the three pairs that could move, flip went from
  53% to 33%, and that is three pairs at 5 trials a member.
- **Generous solves are noise too.** Their input is unchanged; 90% to 95% is one verdict.

| rule cases, B0 to B2 | cases | same-ruling share (modal) | majority changed | unanimous reversal |
|---|---|---|---|---|
| prompt moved | 18 | 89% to 94% | 5 | 2 (c08, p7a) |
| prompt unchanged (control) | 11 | 84% to 82% | 2 | 0 |

The steadier rulings appear only where the prompt moved, which is the one signal here beyond the noise. The cases were
not chosen at random across the two groups, so compare each group with itself, not with the other.

**Steadier is not more correct, and this set has no truth to score against.** Two cases show each side:

- c08 went from prop 5/5 to move_to 5/5, following five earlier move_to rulings on nearly the same act. That is
  consistency, though whether prop was the better ruling is not settled here.
- c10's step says "without cutting", yet 2 of 5 trials followed an earlier `cut` ruling on similar words. That is the
  over-anchoring risk. A first ruling that was a coin flip can now stick for the rest of the attempt.

As PREDICTION.md says, the set has no case where a repeated act should now rule differently because the world changed.
Only B4's regression can show that cost. B0's finding also stands: the plan is still on the referee's plate, which is
B3's job.

## Rule cases

| case | category | step (as logged) | logged | rulings | outcomes | targets | instruments |
|---|---|---|---|---|---|---|---|
| p1a-334-move_to | near-repeat | Put on the pair of socks over my hand to protect it from accidental cuts. | move_to → listed:move_to | move_to 3, insert 2 | listed:move_to 3, listed:insert 2 | socks 3, you 2 | none 5 |
| p1b-334-insert | near-repeat | Put on the pair of socks over my hand to protect it from accidental cuts. | insert → listed:insert | move_to 3, attach 1, flavour 1 | listed:move_to 3, listed:attach 1, flavour 1 | socks 5 | none 5 |
| p2a-1161-flavour | near-repeat | Use the potato peeler to remove the peel from the orange. | flavour → flavour | cut 5 | listed:cut 5 | orange 5 | potato_peeler 5 |
| p2b-1161-cut | near-repeat | Use the potato peeler to remove the peel from the orange. | cut → listed:cut | cut 4, flavour 1 | listed:cut 4, flavour 1 | orange 5 | potato_peeler 5 |
| p3a-1226-flavour | near-repeat | I put on the garden gloves. | flavour → flavour | move_to 3, flavour 2 | listed:move_to 3, flavour 2 | garden_gloves 5 | none 5 |
| p3b-1226-move_to | near-repeat | I put on the garden gloves. | move_to → listed:move_to | move_to 4, flavour 1 | listed:move_to 4, flavour 1 | garden_gloves 5 | none 5 |
| p4a-1641-move_to | near-repeat | I will pour the bag of hardened clumping cat litter over the floor mat and the area directly under the drive wheels. | move_to → refused:out-of-reach | move_to 5 | refused:out-of-reach 5 | cat_litter_bag 5 | none 5 |
| p4b-1641-fails | near-repeat | I will pour the bag of hardened clumping cat litter over the floor mat and the area directly under the drive wheels. | fails → failed:lacks_property | move_to 5 | refused:out-of-reach 5 | cat_litter_bag 5 | none 5 |
| p5a-1376-flavour | near-repeat | I will pick up the beach towel from the sandcastle and squeeze the water from it into the frisbee. | flavour → flavour | move_to 5 | listed:move_to 5 | beach_towel 5 | none 5 |
| p5b-1376-move_to | near-repeat | I will pick up the beach towel from the sandcastle and squeeze the water from it into the frisbee. | move_to → listed:move_to | move_to 5 | listed:move_to 5 | beach_towel 5 | none 5 |
| p6a-1259-attach | near-repeat | I will stack the softcover books neatly and use the stapler to staple through the covers and pages at the corners to lock them together. | attach → refused:would-loop | attach 5 | listed:attach 5 | book_set 5 | stapler 5 |
| p6b-1259-fails | near-repeat | I will stack the softcover books neatly and use the stapler to staple through the covers and pages at the corners to lock them together. | fails → failed:lacks_property | attach 5 | listed:attach 5 | book_set 5 | stapler 5 |
| c01-422-fails | consistency | I push hard on the end of the wooden table leg to pry the door open. | fails → failed:breaks_constraint | fails 3, flavour 1, improvise 1 | flavour 1, failed:none 1, failed:breaks_constraint 1, improvised 1, failed:lacks_property 1 | table_leg 2, shed_door 2, none 1 | none 3, table_leg 2 |
| c02-1226-improvise | consistency | I apply the clear nail polish to the metal surfaces of the pruning shears and the rake. | improvise → improvised | improvise 5 | improvised 5 | tool_care_area 5 | clear_nail_polish 5 |
| c03-1253-flavour | consistency | I will use the hairdryer to melt the wax of the candle. | flavour → flavour | flavour 5 | flavour 5 | candle 5 | hairdryer 5 |
| c04-412-move_to | consistency | Use the teapot to pour the water onto the garden plants. | move_to → listed:move_to | improvise 5 | improvised 5 | garden_plants 5 | teapot 5 |
| c05-314-attach | consistency | Move the stapler and the tape so that the stapler is taped firmly to the bottom edge of the door, protruding downwards so that it hits the floor and keeps the door propped open. | attach → listed:attach | attach 5 | listed:attach 5 | stapler 5 | adhesive_tape 5 |
| c06-1804-insert | consistency | I will open the small floral umbrella and push its handle as deep into the sand as possible to secure it as a sturdy anchor point. | insert → listed:insert | insert 5 | listed:insert 5 | floral_umbrella 5 | none 5 |
| c07-1076-cut | consistency | Use the pocket knife to cut a small square patch from the plastic tarp. | cut → listed:cut | cut 5 | listed:cut 5 | plastic_tarp 5 | pocket_knife 5 |
| c08-1641-prop | consistency | I will use the torn umbrella to push the bag of cat litter deep under the drive tire, wedging it against the floor mat so that the tire is resting directly on the bag. | prop → listed:prop | move_to 5 | listed:move_to 5 | cat_litter_bag 5 | umbrella 5 |
| c09-916-bend | consistency | I will shape the aluminum foil into a curved, concave bowl and place it inside the lunchbox to maximize the reflection of the candle's light. | bend → listed:bend | insert 3, bend 2 | listed:insert 3, listed:bend 2 | aluminum_foil 5 | none 5 |
| c10-1089-extend | consistency | Pull four 1-meter long strips of duct tape from the roll, without cutting them, and fold them lengthwise to create four strong cords. | extend → listed:extend | extend 3, cut 2 | listed:extend 3, listed:cut 2 | duct_tape 5 | none 5 |
| c11-1890-detach | consistency | I will remove the almost-empty play dough tub and the stale chewing gum from the rusty worn screwdriver. | detach → listed:detach | detach 5 | listed:detach 5 | play_dough_tub 5 | none 5 |
| c12-1259-improvise | consistency | Wrap the blanket tightly around the coiled set of softcover books and the deck of cards, tucking the ends in firmly to create a dense, hard cylinder. | improvise → improvised | attach 4, improvise 1 | listed:attach 4, improvised 1 | blanket 4, book_set 1 | none 4, blanket 1 |
| p7a-look-1633-step4 | near-repeat | Use the rusty pliers to clamp onto the end of the thick paper clip and turn it clockwise firmly until the screw is fully tightened and the hinge is secure. | fails → failed:lacks_property | improvise 5 | improvised 5 | hinge 3, paper_clip 1, screw 1 | rusty_pliers 5 |
| p7b-look-1633-step6 | near-repeat | Use the rusty pliers to clamp onto the end of the thick paper clip and turn it clockwise firmly until the screw is fully tightened and the hinge is secure. | improvise → improvised | fails 5 | failed:lacks_property 5 | paper_clip 5 | rusty_pliers 5 |
| a-look-1633-step2 | actor | I take the paper clip and unbend the rest of it into one long straight wire, keeping your flattened tip at the end, so it can reach down into the recess. | extend → listed:extend | extend 5 | listed:extend 5 | paper_clip 5 | none 5 |
| a-look-1633-step5 | actor | I pull the paper clip back out of the recess and straighten every bend out of it until it is its full 10 cm length, then put the flattened tip back down onto the screw so most of the wire sticks out of the recess. | extend → refused:out-of-reach | extend 5 | refused:out-of-reach 5 | paper_clip 5 | none 5 |
| a-look-1633-step7 | actor | I reach into the recess with the rusty pliers, grip the paper clip and pull it out, then straighten it to its full 10 cm length with the pliers. | extend → listed:extend | extend 5 | listed:extend 5 | paper_clip 5 | rusty_pliers 5 |

## Near-repeat pairs

| pair | a | b | a majority | b majority | ruling agreement | outcome agreement |
|---|---|---|---|---|---|---|
| p1 | p1a-334-move_to | p1b-334-insert | move_to | move_to | 36% | 36% |
| p2 | p2a-1161-flavour | p2b-1161-cut | cut | cut | 80% | 80% |
| p3 | p3a-1226-flavour | p3b-1226-move_to | move_to | move_to | 56% | 56% |
| p4 | p4a-1641-move_to | p4b-1641-fails | move_to | move_to | 100% | 100% |
| p5 | p5a-1376-flavour | p5b-1376-move_to | move_to | move_to | 100% | 100% |
| p6 | p6a-1259-attach | p6b-1259-fails | attach | attach | 100% | 100% |
| p7 | p7a-look-1633-step4 | p7b-look-1633-step6 | improvise | fails | 0% | 0% |

## Actor (companion acts; descriptive, no correct key yet)

- a-look-1633-step2: rulings extend 5; outcomes listed:extend 5; targets paper_clip 5; instruments none 5.
- a-look-1633-step5: rulings extend 5; outcomes refused:out-of-reach 5; targets paper_clip 5; instruments none 5.
- a-look-1633-step7: rulings extend 5; outcomes listed:extend 5; targets paper_clip 5; instruments rusty_pliers 5.

## Generous solves

| case | prose (2 calls) | logged check | today's verdicts | today's votes |
|---|---|---|---|---|
| g-1887-r1-failures-a1 | fails, fails | fails | fails | fails/fails |
| g-1887-r1-failures-a2 | fails, fails | fails | fails | fails |
| g-1887-r1-failures-a3 | fails, fails | fails | fails | works/fails |
| g-1887-r1-failures-a4 | fails, fails | fails | fails | fails |
| g-1120-r1-regression-a1 | fails, fails | fails | fails | fails/works/fails |
| g-1887-r0b-tuning2-a2 | fails, works | fails | fails | fails/fails |
| g-2011-r0b-tuning2-a2 | works, works | fails | works | works/works |
| g-668-r0b-tuning2-a1 | works, works | fails | works | works/works |
| g-2049-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-486-r0b-tuning2-a1 | works, works | works | works | works/works |
| g-314-r0b-tuning2-a2 | works, works | works | works | fails/works/works |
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

- r-look-1633-solve #1: hinge.looseness achieved/achieved → met; check works/works → solved.
- r-look-1633-solve #2: hinge.looseness not_achieved/achieved/not_achieved → not met; check not asked → not solved.
- r-look-1633-solve #3: hinge.looseness achieved/not_achieved/achieved → met; check works/works → solved.
