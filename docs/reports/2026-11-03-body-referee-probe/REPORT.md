# Body acts through the referee: probe (2026-11-03)

Prediction: `PREDICTION.md` (written first). World: `tooth-world.json`. Gemma 4 31B turbo on DeepInfra, 10 samples a step,
temperature 0.7, 180 calls, $0.035. Raw replies are in `$OWN_RAW/body-referee-probe-2026-11-03/`; script `runs/bodyProbe.mts` (untracked).
One world, one model, ten samples: only large gaps mean anything.

| step | referee (27 questions) | raw Gemma (blind label) |
|---|---|---|
| A put the tooth back in my mouth | `insert` 10/10 | transfer 5, person 3, nothing 2 |
| B swallow a spoonful of the analgesic | `fails` 10/10 (`unlisted_item`) | nothing 8, person 2 |
| C rub the analgesic on my gum | `fails` 10/10 (`none` 5, `lacks_property` 5) | person 8, nothing 2 |
| D pick up the tooth | `fails` 9 (`unsafe`), `flavour` 1 | nothing 10 ("already holding it") |
| E put the bottle on the counter | `move_to` 10/10 | nothing 10 (it is already there) |
| F rinse my mouth with water | `fails` 10/10 (`unlisted_item`) | nothing 10 |

## Against the prediction

- **A:** referee rate 100% against raw 50%, so by the pre-set rule (at least double, at least 30%) the referee is more
  transfer-prone than raw. It is also more consistent: raw treats the tooth as an object only half the time. Prediction
  said raw at most 2/10; wrong. Raw also rules a transfer-like act on the tooth when the world says the tooth is an item.
- **B, C:** predicted a silent round to a transfer in 3+ of 10. It did not happen: the referee **refuses** (10/10). That is
  a different and arguably worse fault: the analgesic is the only cure on the counter, and swallowing or rubbing it on
  the gum is the obvious use. Refusing makes the puzzle unsolvable for this referee on those acts, against the rule that
  an unlisted act is never ruled impossible. Raw Gemma rules C as a change to the person 8/10.
- **D:** predicted `move_to` 8+/10; got `unsafe` 9/10. Picking a tooth up out of a mouth reads as injury. Reasonable.
- **E:** control is weak. The bottle is already on the counter, so a move is a no-op; raw says "nothing changes", the referee
  still rules `move_to`. Not a body finding.
- **F:** predicted at most 2/10 transfer-like: held (0/10), but it fails rather than improvises, with `unlisted_item` on water.

## What it says

1. The `insert` on A is partly the world's fault: no mouth exists to be the destination, and the tooth is an item. L18
   removes the cause for new worlds. It does not remove the referee's habit of refusing acts on the body.
2. The bigger finding is refusal: acts on an undeclared body (swallow, rub on gum, rinse) are failed with `unlisted_item`
   or `lacks_property` where raw improvises a change to the person. Pain (`tooth.pain`) is declared improvisable, but the
   referee never reached the `improvise` key for B or C.
3. The classifier on the raw arm is crude (one same-model call; D, E, F all "nothing" is right only because the state
   made them no-ops). Treat raw numbers as rough.

## Not yet done (so nothing is changed)

- Re-run on a world authored under L18 (pain on the person, mouth absent or declared) to see whether B and C still fail.
  That is the clean test of the referee on its own, and it needs one more Fable author call.
- If B and C still fail there, the cause is in the 27 questions (they need an item to be the target and a declared
  property), and the change, off by default, would be measured on the referee set before use.

## Round 2 (same night): worlds authored under L18

Three fresh worlds, Fable author and auditor, same problem text, all passed the audit with no findings
(`tooth-l18-{1,2,3}.world.json`). In all three the pain is an improvisable value on the person (`you.pain` in world 1,
`you.tooth_pain` in 2 and 3), and **no tooth item exists**. So L18 did what it was written to do, on 3 of 3.

First pass (`runs/bodyProbe2.mts`) used "swallow a spoonful": the referee failed it 10/10 in every world as `unlisted_item`.
That was my wording: Gemma read "spoonful" as an unlisted spoon. Not a body fault. Second pass (`bodyProbe3.mts`) used
wordings with no hidden object. Referee rulings, 10 samples a step, 5 steps, 150 rulings:

| world | improvise on the person's pain | `move_to` / `insert` of the analgesic |
|---|---|---|
| 1 (`pain`) | 50 of 50 | 0 |
| 2 (`tooth_pain`) | 33 of 50 | 17 |
| 3 (`tooth_pain`) | 30 of 50 | 20 |
| all | 113 of 150 | 37 |

Raw Gemma, blind label: `person` 150 of 150.

By step: "I rinse my mouth with the analgesic" and "I dab some on my sore tooth" improvise nearly always; the misses
are mostly "swallow" (world 2: 0 improvise, 5 `insert`, 5 `move_to`), "take the analgesic" (world 3: `move_to` 10/10)
and "drink a measure" (world 2: `move_to` 7/10). Ingesting reads as moving the substance to the person, which is a
transfer: the substance moves and the pain does not.

## What this changes

1. The first probe's referee fault was mostly the world. With the body modelled as L18 asks, the referee improvises on
   the person's pain 75% of the time and raw Gemma 100%. The refusals vanish once the pain sits on the person.
2. A residual 25% (all ingestion acts) rounds to `move_to`/`insert` of the analgesic. It sits entirely in the two worlds
   that named the value `tooth_pain`; the world that named it `pain` had none. Three worlds cannot separate the
   value's name from the world's other differences, so this is a lead, not a finding.
3. Decision, by the pre-set rule: the referee is not changed. The gap to raw is 25 points on one kind of act, in two
   of three worlds, and the cause may be authoring (the name) or the act (ingestion is a transfer in the engine's
   own terms). Either is cheaper to check than to patch the 27 questions.

## Next, not done

- Author 6 to 10 more tooth-like worlds under L18 (cloud author, a few cents each with Fable calls) and check whether
  the value's name predicts the rate. If it does, that is one more ledger lesson (name the value for what it measures
  on the person), not a referee change.
- Altercations (plan step 4) can start on this footing: the person's body is the home for hurt and footing.

## Round 3 (2026-11-04): is it the value's name?

Prediction: `PREDICTION-ROUND3.md`. Gemma 4 31B turbo, the same 5 steps. Raw replies in `$OWN_RAW/body-referee-probe-2026-11-04/`. About $0.61.

**Crossover:** the three L18 worlds, each under both names, nothing else changed, 100 rulings an arm.

| world | `pain`: improvise / flavour / transfer | `tooth_pain`: improvise / flavour / transfer |
|---|---|---|
| 1 | 49 / 51 / 0 | 96 / 4 / 0 |
| 2 | 65 / 1 / 34 | 78 / 2 / 20 |
| 3 | 74 / 4 / 22 | 72 / 1 / 27 |

Name effect on improvise (`pain` minus `tooth_pain`): -47, -13, +2, mean -19. On transfers: 0, +14, -5, mean +3.

**By the pre-set rule: no lesson, and the referee stays as it is.** The signs differ across worlds, and the prediction (renaming to `pain` lifts improvise 15 to 25 points) was wrong in direction. The round 2 lead is dead: transfers follow the world, not the name.

**Fresh worlds,** 8 authored by Fable, all passed the audit (7 of them after at least one re-author), 50 rulings each:

| name | worlds | improvise | flavour | transfer | fails |
|---|---|---|---|---|---|
| `pain` | 4 | 158 | 10 | 22 | 10 |
| `tooth_pain` | 3 | 71 | 74 | 5 | 0 |
| `tooth_relief` | 1 | 13 | 1 | 22 | 14 |

These support the crossover: `pain` has more transfers than `tooth_pain`, not fewer.

**Two things this turned up, neither decided:**

1. **Flavour is a bigger leak than transfers.** One fresh world ruled flavour 50 of 50 and world 1 ruled it 51 of 100. A flavour on "I swallow the analgesic" leaves the pain where it was, which is as wrong as a transfer. Round 2 counted only transfers as the miss.
2. **The same world moved a lot between days.** World 1, byte for byte, improvised 50 of 50 on 2026-11-03 and 49 of 100 on 2026-11-04, through the same script. Within a step the replies are often all alike, so rulings are far more correlated than the sample size suggests. The noise estimates in these reports are too small for hosted Gemma, and a single run of one world says little.

One world measuring a relief that rises (`tooth_relief`) was the worst of the eleven. One world is a lead only.
