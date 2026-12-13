# L17 and the Gemma-only rerun, 2026-11-02

Commit 06e9094 adds lesson L17 (a goal never places the person; validator rule `goal-places-person`, an audit line, prompt text), test first, 649 tests green. Run as in `PREDICTION.md`: Gemma `google/gemma-4-31B-it-turbo` in every seat (author, 3-way audit, player, referee with the 27 questions), 7 problems x 6 seeds = 42 runs, 24 at a time, one blind `claude-opus-5-5` audit per verdict. Total Gemma cost $0.21. Raw runs: `$OWN_RAW/l17-gemma-only-2026-11-02/`.

| problem | runs | "solved" verdicts | upheld | "not solved" overturned |
|---|---|---|---|---|
| fly | 6 | 6 | 4 | 2 of 4 |
| jar | 6 | 6 | 6 | 0 |
| candle | 6 | 6 | 6 | 0 |
| keys | 6 | 4 | 4 | 9 of 9 |
| trivial | 6 | 6 | 6 | 0 |
| impossible (moon) | 6 | 0 | - | 0 |
| moon, "how far" | 6 | 0 | - | 1 of 6 |
| **all** | **42** | **28** | **26 (93%)** | **12 of 19** |

On the five ordinary problems 26 of 30 games ended with an upheld "solved" verdict. Both moon puzzles ended in give-up in all 12 runs, which is right for the first.

**Authoring.** All 42 worlds passed validator and audit: 36 on the first try, 4 on the second, 2 on the third. No world placed the person; `goal-places-person` never fired in these runs. Blocking findings on the way: L3 x3, and 5 `shape` refusals: 3 on a goal clause the schema could not express (the stored finding does not say what the clause was, so I cannot say they were person-placing; they were not caught by the new rule), 2 on non-ascending tier caps. On the moon problems Gemma wrote an improvisable `progress_to_moon`-style value, as the handoff said it did for itself.

**Against the prediction.**
1. Authoring at least 70% passing: held (100%). "No passing world places the person": true, but trivially, since the rule refuses it.
2. "Solved" in 85% or more of games: missed overall (67%), held on ordinary problems (28 of 30 = 93%). The gap is the two moon puzzles.
3. Upheld 55 to 70% overall: missed high (93%). By problem: trivial, fly and keys in or above range, moon at 0 as predicted.
4. Main loss is overturned verdicts, not a referee too generous: wrong. Only 2 of 28 "solved" verdicts were overturned; the loss is the other direction, the referee refusing what Opus would approve (12 of 19 refused attempts), 9 of 9 on keys.

**Caveats.** Same-problem seeds are not independent; 42 runs on 7 problems with Gemma authoring each world. Worlds here are fresh and easy beside tuning3 (step 5: 67% upheld), so 93% is not comparable to it. Opus audits are one call each. No run without L17, so nothing here shows L17 changed anything; the rule did not fire.

**Cost of the ledger change.** Every stored audit is now stale, so `npm run play` refuses the audited tuning3, heldout worlds until they are re-audited. I re-audited nothing.

**Open for Derek.** The chair change is still his call. This run adds one pointer to the referee being too strict on `keys` (a gap behind a radiator, a magnet and string): worth a look at those 9 overturned refusals before anything is read into the 93%.
