# Step 5, first pass: results so far

All five first arms complete. Prediction and rules: `PREDICTION.md`. Verdicts per attempt: `audit-verdicts.json`. Run logs stay in `runs/step5/`.

## The headline: of the solves a referee declared, what share did the blind audit approve?

Hosted Gemma player, 24 tuning3 worlds, two seeds, 48 runs an arm. One blind `claude-opus-5-5` call per attempt, shuffled, with no arm label.

| Gemma as referee | declared solves | audit approved | refused attempts the audit would approve | approved solves, share of all 48 runs | cost a game |
|---|---|---|---|---|---|
| **Methodical (C): procedure, code reads the number** | 28 | **14 (50%)** | 14 of 52 | 29% | $0.014 |
| Raw (E): plain English, no engine | 45 | **27 (60%)** | 0 of 0 | 56% | $0.001 |
| Today's 27 questions (D): engine, blind review | 41 | **29 (71%)** | 3 of 24 | 60% | $0.012 |

**The procedure has not improved on raw Gemma on this measure, and it looks worse.** The 10-point gap to raw is well inside the noise (plus or minus 23), so it doesn't show raw is better. But nothing here shows the procedure is better, and on approved solves per run it is well behind (29% against 56%, 60%). It also turned down 14 attempts the audit would have passed.

**Predictions:** raw declares at least 75%: held (94%). Raw has the highest rejected share, at least 30%: died, the procedure's is higher (50% against 40%). The procedure beats raw by at least 10 points on approval: died. Audited share, procedure beats today's by 10 and raw by 5: both died, badly.

## What separates the procedure's approved solves from its rejected ones

- **Not luck.** Rejected solves' winning branch had higher odds on average than approved ones (55% against 49%).
- **Not summed credits**, the concern behind the 2026-10-17 decision: two or more raises 8 of 14 approved, one raise 6 of 14.
- **Probably size, and no filter left.** The last step was a major raise in 10 of 14 rejected solves and 7 of 14 approved, and writing a letter with a pencil got a major in one step. All 14 rejected solves passed Gemma's own whole-attempt check at the end. Code reading the number removed the blind review that arm D still has, and D's approval is the highest. This is my reading after the fact, and I recommended that rule.

## The Sonnet arms

| referee | declared solves | audit approved | refused attempts the audit would approve | approved solves, share of all 48 runs |
|---|---|---|---|---|
| Sonnet, today's 27 questions (A) | 38 | 25 (66%) | 9 of 55 | 52% |
| Sonnet on the procedure (B) | 20 | 16 (80%) | 25 of 60 | 33% |

**On the kill criterion:** approved solves per run may fall at most 5 points below A. Gemma on the procedure is 23 points below, and Sonnet on the procedure 19. Against about 20 points of noise at this size, C fails it and B very likely does too.

**Gemma on today's questions (60%, approval 71%) did at least as well as today's Sonnet (52%, approval 66%).** That's inside the noise, on hosted weights, so it isn't shown better. But nothing here shows Sonnet better either, and that was not predicted by anyone.

**On the procedure, the referee becomes strict with Sonnet and lax with Gemma:** Sonnet's approval rises to 80% but it refuses 25 attempts the audit would pass. Gemma's falls to 50%.

**Predictions:** A 35 to 60%: held (52%). B within 15 of A: died (19). C 10 to 25 below B: died (4). The audit rejects more in B and C than in A: held for C (50% against 34%), died for B (20%). C under $0.05 a game: held.

## Arm F: the procedure with the blind review back

Incomplete: 10 of 48 runs stopped on HTTP 402 from the hosted API, all in the second seed, meaning the account's funds ran out. Of all that finished: 28 declared solves, 15 approved (54%).

Like for like, on the 38 runs F finished:

| arm | declared | approved | per run |
|---|---|---|---|
| Gemma, today's questions (D) | 34 | 27 (79%) | 71% |
| Gemma, raw (E) | 36 | 24 (67%) | 63% |
| Sonnet, today's questions (A) | 30 | 19 (63%) | 50% |
| Sonnet, procedure (B) | 18 | 14 (78%) | 37% |
| Gemma, procedure (C) | 24 | 13 (54%) | 34% |
| Gemma, procedure with blind review (F) | 28 | 15 (54%) | 39% |

**Bringing the review back didn't help: 54% either way.** The prediction of at least 60% died, as did declared solves falling below C. So the cause I named is wrong, and under the stopping rule I stop tuning the procedure on these worlds. The first-seed subset leans toward the worlds that finish, so these are comparisons among arms, not estimates.

## Arm T: Gemma + 27 questions on the 4-bit hosted build

`gemma-4-31B-it-turbo` (fp4), the closest hosted build to the local Q4_K_M, as player and referee. 48 games, 24 at once, $0.29, no errors, 38 seconds a step, 18 minutes all told.

| | "solved" verdicts | upheld | games ending in an upheld verdict | "not solved" verdicts the audit would overturn |
|---|---|---|---|---|
| Gemma 4-bit (T) | 46 | 31 (67%) | 65% | 0 of 19 |
| Gemma 8-bit (D) | 41 | 29 (71%) | 60% | 3 of 24 |
| Sonnet (A), played against the 8-bit player | 38 | 25 (66%) | 52% | 9 of 55 |

Predictions: upheld 60 to 80%, held. Games 45 to 65%, held at the top. Within 15 points of D, held (4). Verdicts 30 to 42, died (46). The 4-bit build holds up, on this measure. But it says "solved" in 96% of games, about as often as raw Gemma, and one verdict in three is overturned. Game by game T and D reached the same result in only 28 of 48, so single games are noisy. Not fresh worlds.

## Limits

48 runs an arm, 28 to 45 solves. One audit call per attempt, whose repeatability is unmeasured. The audit reads the written steps, so it can't see consistency, broken tools or replay, which is what the engine buys. Raw Gemma is free to contradict itself; this measure wouldn't notice. Hosted weights. Opus is a stronger model, not the truth.
