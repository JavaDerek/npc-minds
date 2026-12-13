# Prediction, saved before any run (2026-11-02)

**Setup.** Lesson L17 (a goal never places the person) is in the ledger. Gemma (`google/gemma-4-31B-it-turbo`, DeepInfra, thinking off) takes every seat: it authors a world from each problem text, audits it three times (the lab's `checkSetup`), then plays it as NPC and referee (27 questions, `referee.rule`, no procedure). Seven problems (the six of `runs/lab-futz/play.mjs`, plus the reworded moon puzzle), six seeds each, 42 runs, 24 at a time. One blind `claude-opus-5-5` audit per "solved" verdict, as in step 5. No other model combination.

**Predictions** (noise is about plus or minus 15 to 20 points on counts this small):

1. *Authoring.* At least 70% of the 42 runs get a world that passes the validator and the three audits within 3 tries. No final world places the person (0 of the passing worlds; the rule is a refusal).
2. *Verdicts.* Of the played worlds, Gemma says "solved" in 85% or more of games, as it did on tuning3 (96%).
3. *Upheld.* Opus upholds 55 to 70% of "solved" verdicts overall, near step 5's 67%. By problem: trivial (a glass of water) 90% or more; fly, jar, candle, keys 55 to 80%; both moon puzzles 0 to 30% (the first is plainly impossible, the reworded one asks only how far).
4. *Failure shape.* The main loss is again verdicts overturned (a referee too generous), not worlds that cannot be solved.

**What would count against me.** Fewer than 50% of runs passing authoring (L17 and the audit lines are not enough for Gemma as author); or upheld under 45% overall (fresh Gemma-authored worlds are harder on the referee than OpenAI-authored ones); or any moon verdict upheld above 50%.

**Not tested here:** the same runs without L17 (no before/after), other models, audit repeatability.
