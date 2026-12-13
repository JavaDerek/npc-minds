# Held-out 3 -- the one final play (prediction committed before the run)

**Rule (Derek's, OVERNIGHT-LOOP.md Phase C):** play once on the final code; target = ceil(0.9 x prose solves on the
playable worlds); stop the moment the target is impossible; nothing fixed from it.

**Worlds:** 21 of 24 playable (3 still fail the audit after three re-author rounds; not played, ids in
docs/world-audits.md). Prose solved 18 of the 21. **Target 17 of 21; MAXMISS 4** (stop after the 5th miss).

**Code:** main after the overnight fixes (see R1-PREDICTION.md for the five mechanism fixes; no judge, referee or
prompt change tonight).

**What the tune-on pool says:** on the tuning2 baseline the engine passed 30 of 38 (prose solved 35 of the 38:
~86% of prose); the held-out-2 seven went 5 of 7. The R1 failures run turned 4+ of 10 misses into passes, but at
least two of those (541, 1870) were run-to-run variance, not fixes. Fresh problems have run below tuning every time
so far (held-out 2: 3 of 7 at 21:00). The binding constraint on several misses is now the whole-attempt check vetoing
a solve the reviews accepted (2084, 1887), which tonight's fixes do not touch.

**Prediction: 16 of 21** (~76%, between the tuning2 rate and held-out 2's), so **P(reaching 17) about 40%**: more
likely than not the run ends below the bar, possibly by a stop. A stop in the first 8 problems would say fresh worlds
are still much harder than the tuning pool.

## Result -- **15 pass, 5 miss, 20 of 21 played; STOPPED** (target 17 impossible after the 20th problem)
Run `runs/2026-10-19-heldout3-final`, code b8d91ee, 08:13-09:23Z (03:13-04:23 Chicago). Best possible after the stop
was 16 < 17. The prediction (16 of 21) died with the 5th miss at 04:23; the projection had sat at 16-17 throughout.
**15 of 18 prose solves would be 83% of prose if the unplayed one is counted a miss; at most 16 of 18 (89%) had it
passed** -- either way under the 90% bar, by one or two problems. Only SCORE/STOP lines were read; which problems
missed is not known to the builder and is not to be diagnosed (held-out: nothing fixed from it).

| at | played | pass | miss | best possible | projected |
|---|---|---|---|---|---|
| 03:26 | 5 | 5 | 0 | 21 | 21 |
| 03:53 | 13 | 10 | 3 | 18 | 16 |
| 04:14 | 18 | 14 | 4 | 17 | 16 |
| 04:23 | 20 | 15 | 5 | 16 | 16 -- STOP |
