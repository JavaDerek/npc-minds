# Held-out — all 24, once, final code (results)

2026-10-18 04:44–06:02 Chicago, code 7681aec (functionally f0a2b68). Zero transport retries, zero infra-errors. The card's other tenant
restored to local (checked). Unaudited except 779 and 1756 (docs/audit/SIGNOFF.md). **Nothing was fixed from this
run.**

**Result: 9 / 10 / 13 solved by attempt 1 / 2 / 4. Prediction 13 (band 9–17): held exactly. D4's solve bar
(≥ 20/24): not met** (predicted).

Solved: 779 @3, 1614 @1, 1940 @1, 2027 @4, 1495 @1, 987 @1, 973 @1, 625 @1, 1891 @1, 720 @1, 1326 @1, 616 @3, 2098 @2.

## Prose baseline on the 11 failures (DeepInfra Gemma-4-31B, the unchanged 10-15 harness, 2 runs each)

**Prose solved 19 of 22 runs.** This is the most important number of the night: the held-out losses are not hard
problems; the prose loop solves nearly all of them.

| problem | engine | prose (2 runs) | diagnosis (from the engine log; not fixed) |
|---|---|---|---|
| 2094 fertilise plants | exhausted | 2/2 @1 | **tier anchoring**: one "nutrient supply raised (a moderate change)" per attempt; every review read one moderate as short of ≥ 8 |
| 1576 change TV channel | exhausted | 2/2 @1 | **tier anchoring**: the paperclip hook turning the selector ruled "minor"; four reviews, all not_achieved |
| 457 open a robust can | exhausted | 2/2 @1 | **tier anchoring**: five punctures, each "minor"; judged not open enough |
| 1836 animal tracks | exhausted | 2/2 (@3, @4) | **tier anchoring** / judgement: moderate rulings repeatedly judged not enough |
| 1901 deter a snake | exhausted | 2/2 (@1, @2) | **tier anchoring**: deterrents ruled minor/moderate; I first read this as defensible — prose's referee disagrees |
| 866 test a battery | gave up | 2/2 (@1, @3) | **an aim that is knowledge**: "condition assessed" — nothing records what the LED test showed; review cites the wiring |
| 1644 exhaust pipe | exhausted | 2/2 @1 | **L7** "the loose exhaust pipe" + moderate tiers; one attempt split 1–2 |
| 1756 garage shelf | exhausted | 2/2 @1 | **L8** collapse_risk == 0 (exact minimum) |
| 1766 roof leak | exhausted | 1/2 | **L8** leak == 0; the patch "rests on" the opening |
| 526 quiet recording | gave up | 1/2 | **no consequence ruled**: wardrobe + pillows + carpet booth is listed moves only; "record it" ruled flavour; review judged the arrangement not enough |
| 1613 sign on a lamp post | exhausted | 1/2 | **L3** (method in the goal): sign reached the high position on the hanger-broom but the goal also demands it *attached to the lamp post* |

By cause: **tier anchoring 5** (2094, 1576, 457, 1836, 1901), **authoring 4** (L8 ×2, L7, L3), aim-as-knowledge 1,
no consequence ruled 1.

## What this says (honestly)

- Fix A (the review sees each step's ruling, as a direction and a tier) recovered the evidence the blind snapshot
  lost — but it made the step referee's **tier word** the review's main evidence, and the review reads "minor" and
  "moderate" as partial against a high threshold. The same shape cost tuning 1253. On held-out it is the largest
  single cause. It is a measurement artefact of the engine's review, not a property of the problems.
- The prose referee judges the whole narrative at once; the engine's review judges records plus tier words. The
  engine is now **much stricter than prose on judged goals** — the mirror of run 9, where summed credits made it
  more lenient. Neither is the prose standard.
- Per DESIGN, a judged goal measures the referee more than the pattern; 22 of the 24 held-out goals are judged.
