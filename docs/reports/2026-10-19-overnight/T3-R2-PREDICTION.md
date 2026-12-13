# T3-R2 -- the confirmation run: one full play of all 24 tuning3 worlds (prediction committed before the run)

**Code:** d647c69, runpinned.sh. **Target 20 of 24** (90% of prose's 22); no stop rule -- all 24 are played,
so the number is a full play, not a best-of.

Expectation from the latest plays: the 19 problems passed at least once would pass again at about 85% (R0's passes
were 17 of the 24 played; variance has flipped problems both ways all day): ~16; the five misses add ~1.
**Prediction: 18 of 24**, P(>= 20) about 25%. A result at or above 20 meets Derek's target and opens the regression;
below it, the gap is reported with its classes (judge strictness on one goal, one world fault, Gemma's plans).

## Result: **17 of 24** on one full play (predicted 18) -- **below the target of 20**
Misses: 436, 916, 1076, 334, 392 (as in R1, same reasons -- T3-DIAGNOSES.md) and two that had passed before:
- 795: the fix still works (mop joined to the extended net, the floor reached); the review then ruled the debris
  not cleared (1-2, then 0-2). Passed in R1, missed here: review variance on a judged value.
- 1703: four different sticky-paste plans, each reviewed not_achieved. Passed in R0a: Gemma-plan variance.

Three plays of tuning3 today: R0 17/24, latest-play tally after R1 19/24, R2 17/24 -- the engine sits at about 17-19
of 24 (~77-86% of prose's 22), against a target of 20 (90%). The remaining misses are not engine classes: one world's
authoring fault (1076: sketchpad neither bendable nor with a length), judging on judged goal values (916 always, 795
this time), and Gemma's plans (436, 392, 334, 1703; 436 and 334 prose fails too). A further fix from these would be a
one-off, which the loop's rules forbid; per T3-LOOP.md this is reported to Derek, not iterated blindly.
