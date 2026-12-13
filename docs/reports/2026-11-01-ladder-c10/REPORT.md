# Model ladder on one case -- results

Referee input unchanged (step-v13), five trials a rung, through the scorer's own `runCase` and `wireReferee`. Each model
runs on the claude CLI's defaults, so effort and thinking were not set rung by rung. 59 calls in all.

The local rung ran on c01 only, on the owner's go, under a custody lease. It evicted the model then resident on the card, which was not
reloaded; gemma4:31b was unloaded afterwards. The lease was not tied to the ollama tenant, so custody reported our own
model as an intruder on the card.

## c10, the first instance: no ceiling

"Pull four 1-meter long strips of duct tape from the roll, without cutting them, and fold them lengthwise..."

| rung | extend | cut | predicted extend | |
|---|---|---|---|---|
| Fable | 2 | 3 | 5 | **dead** |
| Opus | 0 | 5 | 4 or 5 | **dead** |
| Sonnet | 4 | 1 | 2 to 4 | inside |
| Haiku | 5 | 0 | 1 to 3 | **dead** |

The order is inverted, so this is not a capacity gap. My reading: the step ends with four separate strips, and `cut`
with `pieces` 4 is the only ruling that makes separate things. Fable's three `cut` trials answer `pieces` 4 and cite
"without cutting them" for instrument none. Its two `extend` trials answer one roll at 400 cm. Neither records what the
step says: four strips, no blade. **My key was too
sure: the vocabulary has no right answer for this step.** This is a reading after the fact, and the fix would be to the
question, not the model.

This also adjusts B2's report, which called c10 over-anchoring. Sonnet did move (extend 5/5 in B0, with no earlier
rulings, then 3/5 and 4/5), so anchoring may still be real, but the stronger models' `cut` has another explanation, and
how Opus rules with no earlier rulings was not measured.

## Screen: Fable on three other unsteady cases

| case | Fable, 5 trials | Sonnet in B2 |
|---|---|---|
| c01-422-fails | improvise 5 | fails 3, flavour 1, improvise 1 |
| c09-916-bend | insert 5 | insert 3, bend 2 |
| c12-1259-improvise | attach 5 | attach 4, improvise 1 |

These cases were chosen after c10 failed, and from the unsteady ones, so they say nothing about how often Fable is steady.

## c01, the second instance: a ceiling, and the chair of record is the outlier

"I push hard on the end of the wooden table leg to pry the door open." The logged ruling was `fails`.

| rung | ruling | what the engine applied to the door's opening | matches Fable's effect | predicted improvise | |
|---|---|---|---|---|---|
| Fable (reference) | improvise 5 | moderate raise 5 | 5 | | |
| Opus | improvise 5 | moderate raise 5 | 5 | 4 or 5 | inside |
| Haiku | improvise 5 | moderate raise 4, major raise 1 | 4 | 0 to 2 | **dead** |
| Sonnet | fails 4, improvise 1 | nothing 4, minor raise 1 | 0 | 1 to 3 | inside |
| Local (gemma4:31b) | fails 5 | nothing 5 | 0 | 0 to 2 | inside |

- **Haiku needed the confirmation.** It proposed major 4 times, and its separate confirmation call declined 3, which
  ruled those a tier down (hence 9 calls). It also named `table_leg` as the target in 2 of 5, without changing the effect.
- **Sonnet's result is not new.** B0 had fails 3, improvise 2, and B2 fails 3, improvise 1, flavour 1. Across 15 trials it
  has never been steady here.
- **The local referee counts as one trial.** At temperature 0 its five replies were the same length with the same token
  counts, so it shows one answer, not steadiness: `fails`, target `shed_door`, instrument `table_leg`, with no reason
  given (`why` none). About 28 s a call once loaded.
- **In context, the local referee sits with the chair of record, not the top.** It gave the same ruling as Sonnet's
  majority and the logged ruling. So on this case the gap is between Fable and Opus on one side and Sonnet and Gemma on
  the other, and Haiku crosses it. Tuning Gemma toward `improvise` would be tuning away from what Sonnet does in
  production.
- **Agreement is not truth.** Fable and Opus agreeing makes `improvise` the reference, as the method defines it. No
  owner has labelled this case, and a reinforced door with a jammed lock could fairly resist a table leg.

## What the method did

- **It separated two problems a re-score merges.** On c10 the top rungs disagree or invert: the question is at fault. On
  c01 the top rungs agree: the lower rungs can be read against them.
- **Strength is not an order.** Both instances broke the expected descent, and 4 of my 7 rung predictions died. One case cannot rank models, and these results must not be used to change the chair.

Probe: `runs/ladder.mts` (not committed, one-off). Replies: `runs/ladder-c10/` (not committed).

## Screen of hosted models that fit a 24 GB card

Three cases (c01, c09, c12), five trials each, temperature 0.7, thinking asked off where the model takes it. About $0.57
including diagnostics and the Muse rerun, against $0.42 estimated. **Strict** is the engine effect Fable applied.
**Loose**, added after seeing the results, is the same ruling and not refused, with any targets or tier.

| referee | strict of 15 (c01/c09/c12) | loose of 15 (c01/c09/c12) |
|---|---|---|
| Fable (reference) | 15 (5/5/5) | 15 |
| Opus | 15 (5/5/5) | 15 |
| **gemma-4-31B-it** (hosted) | **5 (0/5/0)** | **10 (0/5/5)** |
| Sonnet (c09, c12 from B2) | 7 (0/3/4) | 8 (1/3/4) |
| Haiku | 5 (4/1/0) | 7 (5/1/1) |
| Qwen3.8-27B | 5 (3/0/2) | 5 (3/0/2) |
| Qwen3.5-9B | 3 (3/0/0) | 5 (5/0/0) |
| gemma-4-26B-A4B-it | 4 (4/0/0) | 4 (4/0/0) |
| Mistral-Small-3.2-24B | 4 (4/0/0) | 4 (4/0/0) |
| Mistral-Small-24B | 1 (1/0/0) | 4 (4/0/0) |
| Qwen3-32B, Qwen3.5-35B-A3B, gemma-3-12b, gemma-3-27b | 0 to 1 | 3 each |
| Muse-Glimmer-30B, thinking off (rerun) | 0 | 5 (0/0/5) |
| Muse-Glimmer-30B, as first run | 0 | 1 (0/0/1) |
| phi-4, gpt-oss-20b | 2 (2/0/0) | 2 (2/0/0) |
| Qwen3.6-35B-A3B, Mistral-Nemo | 0 to 1 | 2 each |
| Qwen3-14B, Qwen3-30B-A3B, Qwen3-VL-30B, Qwen3.5-27B, Qwen3.6-27B, gemma-3-4b | 0 | 0 |
| granite-4.2-8b | not scored | thinking ran away; every case stopped on a transport failure |

Predictions: Gemma at most 8, inside. Best model 10 to 13, **dead** on the strict measure the prediction named (5).
Muse at least Gemma, **dead**. Every model under 10B at most 6, inside.

- **Nothing that fits comes near the reference, and Gemma is still the best of them.** Its gap is c01, the same miss
  as Sonnet. This screen gives no reason to replace Gemma with another model that fits.
- **Opus matched Fable on all 15**, which is the screen's firmest result, though cases were picked after Fable was steady.
- **The miss is not the citation gate.** Raw replies matched what the engine received in the five checked.
- **Part of c09 is the question's fault.** Most models ruled `bend` for "shape … into a curved, concave bowl", the
  logged ruling too, then `shape` had no key for a bowl, so they answered none and the engine refused. So a steady top
  rung does not prove a question sound: this method's rule 2 catches a split, not this.
- **Thinking was not tested fairly.** Thinking off suits a local chair's speed, but an earlier finding says thinking
  changes rulings, gpt-oss kept thinking anyway, and Muse's first run had thinking on and hit the token cap in 5 calls.
- **Hosted weights are not the GPU host's Q4 builds**, and these are three cases picked for being unsteady, against a reference
  no owner has labelled.

## The referee as a procedure (after the screen, same day)

After Derek's Dungeon Master question, the work moved from single rulings to list, weigh, map, roll, as separate queries.
Scripts and raw replies stay in `$OWN_RAW/referee-procedure-2026-11-01/`, predictions in its `ladder*_prediction.md`.
Design: `docs/DESIGN-2026-11-01-REFEREE-PROCEDURE.md`.

**"Something happens", hosted Gemma, nine steps, five trials, by first-question wording.** The last column also rewords the sheet's success key to "succeeded, even if imperfectly".

| step | unworded | skilled | average | average, reworded |
|---|---|---|---|---|
| table leg | 17 | 58 | 26 | 18 |
| pliers | 31 | 50 | 28 | 25 |
| teapot | 70 | 95 | 69 | 89 |
| knife and tarp | 75 | 66 | 60 | 87 |
| tape strips | 60 | 52 | 60 | 56 |
| hairdryer | 54 | 100 | 56 | 55 |
| foil bowl | 68 | 76 | 38 | 66 |
| nail polish | 57 | 86 | 38 | 42 |
| blanket | 48 | 33 | 21 | 32 |
| wobble | 15.1 | 18.4 | 11.1 | 13.4 |

**Final wording, each model alone.** Happens, nothing, gone are grouped per trial; distance is half the sum of absolute
differences, averaged over steps. Gemma to Fable 15.6, Fable to Opus 16.0, Gemma to Opus 17.7; every prediction for this run held.

| step | Gemma | Fable | Opus |
|---|---|---|---|
| table leg | 18/50/32 | 19/67/14 | 21/61/18 |
| knife and tarp | 87/13/0 | 80/18/2 | 92/8/0 |
| teapot | 89/11/0 | 85/9/6 | 100/0/0 |
| pliers | 25/30/45 | 41/39/20 | 23/65/13 |
| blanket | 32/68/0 | 58/42/0 | 57/43/0 |
| foil bowl | 66/32/2 | 52/46/2 | 75/25/0 |
| hairdryer | 55/45/0 | 59/35/6 | 60/40/0 |
| nail polish | 42/58/0 | 31/43/26 | 54/26/20 |
| tape strips | 56/44/0 | 47/50/3 | 79/21/0 |

Gemma loses tools two to three times as often on the door and pliers. The one-word "is it in doubt?" gate failed: 0 DOUBT in
27 tries. Limits: agreement is not truth, nine steps chosen by me, hosted weights, a coarse grouping, nothing played in the loop.

## Against an owner's blind odds

Derek wrote odds (works, nothing, lost) on ten steps none of us had used, before any model answered them. Predictions and the rival's odds
table were saved before reading his answers or making a call. Five trials an arm. Raw: `$OWN_RAW/referee-procedure-2026-11-01/blind/`.

| arm | distance to Derek's odds | shuffled average | shuffles as close |
|---|---|---|---|
| **Gemma, revised order** | **20.7** | 33.0 | 0.67% |
| Gemma, earlier order | 26.3 | 40.3 | 0.03% |
| Opus, revised order | 29.8 | 42.2 | 0.35% |
| Fable, revised order | 32.2 | 42.4 | 1.02% |
| Dumb constant, 60/35/5, not fitted | 35.0 | | |
| Gemma, one difficulty word and fixed odds | 36.3 | 37.6 | 30.16% |
| Opus, one difficulty word | 36.9 | 45.9 | 5.73% |
| Fable, one difficulty word (16 of 50 unreadable) | 37.4 | 47.7 | 1.60% |

A constant fitted to Derek's own mean (79/11/10) scores 23.5, and is flattered by the fitting.

Predictions: A beats B by at least 3, held (5.6). Best Gemma arm at most 20, died narrowly (20.7). Rival within 3 of A, died (15.6 worse). Gemma within 5 of
Fable, died, in her favour (11.5 closer). Every Gemma arm beats the dumb constant, died: the rival lost to it.

Limits: one judge, one sitting, ten steps, gut feel. Derek's odds are optimistic (mean 79 works), and Gemma's arm is the most optimistic, so closeness may partly be shared optimism.
Distance rewards agreement with him and doesn't show he is right: on the cat litter step he gave 90 works, while the engine refused that move as out of reach in all five
B2 trials. The rival had one table, unfitted, and failed largely on the word "impossible", so this rejects this rival, not every version of it.

## D1 alone: "assuming this works, what does it do?"

Nineteen steps, five trials: the ruling as its own query, then only the keys that ruling needs, applied through the real mechanics on restored worlds. Predictions
saved first. Raw and script: `$OWN_RAW/referee-procedure-2026-11-01/d1/`. A first run was discarded: my script offered ruling names as targets, so even Fable was refused.

| referee | landed (a change or flavour) | refused | same effect as Fable's most common |
|---|---|---|---|
| Fable | 100% | 0 | 92% (flattered: it is the reference) |
| Opus | 96% | 0 | 85% |
| Gemma, D1 | 95% | 5 | 68% |
| Gemma, today's one-shot | 88% | 6 | 38% |

All predictions held: Gemma lands at least 70, Fable at least 85, Gemma matches at least 60, at least 15 points over one-shot (30), Opus at least 75. The world's rules applied, but this
run does not test whether a refusal would be right: nothing here was refused for being out of reach. Limits: size (tier) isn't compared, answers carry no citations, Fable is a reference not truth, and the steps are the same nineteen.
Gemma's misses: the blanket (improvise, against attach), gloves and socks (insert), the staple step (5 refused, no destination), and which thing is detached. D1 cost $0.019 for 190 calls against $0.134 for 100 one-shot calls.

## D1 as built, with citations

The real code (`settleChange`), citations through the engine's reader, each effect checked with nothing written. Same 19 steps, five trials. The first live run's predictions all died (Gemma settled 65%), from "none" being offered on keys a ruling needs, and the ruling question hiding what the world measures. Both fixed, and this run is tuned on steps already seen.

| | settled | same effect as Fable's most common | same as Opus's most common | kind of act only, Fable / Opus |
|---|---|---|---|---|
| Fable | 98% | | 59% | / 64% |
| Opus | 100% | 62% | | 67% / |
| Gemma, built D1 | 95% | 53% | 63% | 58% / 68% |
| Gemma, today's one-shot | | 45% | 59% | 57% / 71% |

Predictions: Gemma settles at least 85, held. Gemma matches Fable at least 50, held. Fable settles at least 95, held. Opus matches Fable at least 70, died (62).

**This corrects the earlier "68% against 38%".** Those figures were measured against a different Fable reference from a differently worded run, and the reference moved. Against one reference, the split gains 8 points over the one-shot on Fable and 4 on Opus, and nothing on the kind of act alone. Fable and Opus themselves agree only 59 to 67% of the time, so Gemma sits inside that range, and so does the one-shot. The split's real gains here are that it can't rule `fails` on an act assumed to work, and a far smaller prompt. Its cost: $0.051 for 225 calls, against $0.134 for 100.

## Second look in the loop

A look, not a measurement. Hosted Gemma as NPC and referee, code reading judged numbers, retries on. Prediction in `$OWN_RAW/referee-procedure-2026-11-01/look2/`.

| world | seed one | seed two |
|---|---|---|
| Juice an orange (1161) | solved, attempt 1, 3 steps | solved, attempt 1, 3 steps |
| Water the plants (412) | solved, attempt 2, 8 steps | solved, attempt 2, 7 steps |
| Tighten a hinge (1633) | gave up, 19 steps | gave up, 11 steps |
| Shed door (422) | gave up, 17 steps | gave up, 8 steps |

Steps that came to nothing: 32% (24 of 76), against 70% in the first look. 9.5 cents, 517 referee calls, no crash, 28 to 51 seconds a step, 1 retry caught. All four solves passed the whole-attempt check; it vetoed none, so that prediction died; the others held. The easy worlds were solved and the hard ones not, which is a shape, not a score: there is no old-referee baseline for these runs, the dice are few, and the worlds were chosen by me.

