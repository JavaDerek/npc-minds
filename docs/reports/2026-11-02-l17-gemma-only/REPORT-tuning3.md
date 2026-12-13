# Gemma-only on the tuning3 problems, 2026-11-02

Pipeline and seats as in `PREDICTION-tuning3.md` (written before the run): Gemma `gemma-4-31B-it-turbo` authors, audits 3 ways, plays and referees (27 questions); L17 in place; one blind `claude-opus-5-5` audit per verdict. 24 problems x 2 seeds = 48 runs, 24 at a time. Gemma cost $0.39. Raw runs: `$OWN_RAW/l17-gemma-only-2026-11-02/tuning3/`.

| | result |
|---|---|
| Runs that got a passing world (3 tries each) | 22 of 48 (46%); 10 on the first try |
| Runs with no world | 26 of 48 |
| Played games ending "solved" | 19 of 22 (86%); 3 exhausted |
| "Solved" verdicts upheld | 13 of 19 (68%) |
| Games ending upheld | 13 of 22 (59% of played, 27% of the 48 runs) |
| "Not solved" attempts overturned | 0 of 12 |

**Why 26 had no world.** The blocking findings across all failed tries, by what stopped them: `tier caps must be strictly ascending`, a validator refusal that belongs to no ledger lesson, about 25 times; an item placed "at" another item (`mineral_water` at `water_bottle`, `glass_shard` at `mattress`), 7; a goal on a property the person declares nowhere, 2; audit lines L12 (conditions are values), L15, L3, L5, L7, L6, L14 on the rest. Each run gets three fresh tries with no feedback between them beyond the author's own two in-try retries. `goal-places-person` fired 0 times.

**Against the prediction (`PREDICTION-tuning3.md`).**
1. Authoring 75% (range 55 to 90): missed, 46%, under my own 50% line against me.
2. "Solved" in 80% or more of played games: held, 86%.
3. Upheld 55 to 70%: held, 68%; games ending upheld 40 to 60%: held, 59%.
4. 15 to 40% of refused attempts overturned: missed, 0 of 12 (the first run had 12 of 19).
5. L17: held, trivially.

**Reading.** On the worlds that exist, the referee side looks like step 5's: 68% upheld against 67%, refusals all right this time. The problem is upstream: Gemma as author fails to produce a passing world in more than half the runs, mostly on a mechanical rule (tier caps) that the author prompt says nothing about. Because only 22 of 48 runs get played, and the ones that pass may be the easier problems, this does not measure the referee on the full set. Not a like-for-like with step 5: different worlds (Gemma-authored, not stored OpenAI ones).

**Candidate next lesson, not done:** tier caps strictly ascending (and an item is never "at" another item) are mechanical refusals the ledger does not teach. Per `CLAUDE.md` that is a ledger lesson first, so it would be L18 and would make the audits stale again. I have not written it.
