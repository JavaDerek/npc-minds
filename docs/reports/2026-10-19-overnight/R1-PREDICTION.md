# R1 -- failures first, on the fixed engine (prediction committed before the run)

**Code:** 17c45c4 (main with overnight-fixes merged). Fixes since the baseline, each test-first with an offline replay
of the recorded attempt that exposed it:

| fix | commit | class (problems) |
|---|---|---|
| a thing carried on the named held tool, put into a place beyond reach, is left there | b1eb4fd | 2084 |
| X onto the thing resting on X is a swap, not would-loop | b50b116 | 1037, 1259, 1804 |
| multi-target attach reports all it moved -- no join loop (hang) | d1faf37 | 1204 |
| a held tool laid to reach a place, onto a thing in it, stays in hand | 536703f | 1887 |
| a material's pieces tied to one of themselves form a chain | 6b36722 | 2168, 1850, 1804, 1821, 915 |

**Run 1 (failures):** `runs/2026-10-19-r1-failures`, `MAXMISS=99 runmiss.sh`: every miss of R0/R0b/R0c --
heldout2 2084 1037; tuning2 1204 1887 2168 541 422 1870 1363 865 (plus any R0c miss).

Per-problem expectation (P pass): 1204 0.7 (never actually played: the hang killed it); 2084 0.6; 1037 0.5;
1887 0.4; 2168 0.3 (later attempts never tied the branches); the class-(c) four 422 1870 1363 865 ~0.2 each
(variance only); 541 0.05 (world fault, unfixed tonight).
**Prediction: 3 of 10** (sum of P = 3.3; 2 to 5 would not surprise me). Fewer than 2 would say the fixes do not
reach the plays that exposed them; that is the reading to check first.

**Run 2 (regression):** `runs/2026-10-19-r1-regression`, 8 previous passes drawn with seed 20261019 from the 39 R0/R0b/R0c
passes: tuning2 883 2104 1120 1737 706 2049 2011, heldout2 1821. **Prediction: 7 of 8** (run-to-run variance alone
lost 1825 and 1821 at 21:00 that passed at 22:45). A loss is reverted only if a fix caused it (checked in the log),
not for a variance loss.

## Result -- failures run: **4 of 10** (predicted 3; 2-5 band held)

| id | R1 | what happened |
|---|---|---|
| 1204 | pass | the join-loop fix: tied cord + light, solved @1 (the baseline never really played it) |
| 1037 | pass @4 | swap-not-loop: the blanket-sled plan prose solves with now runs; prose check works 2/2 |
| 541 | pass @1 | NOT a fix: the world fault (water not an item) still stands; this play blotted + scrubbed, prose check works 2/2 -- variance |
| 1870 | pass @4 | NOT a fix: a silk loop on the broom hooked the batteries -- variance on a prose 0/2 problem |
| 2084 | miss | fix reaches it (carpet at the hooks, goal holds in attempts 3-4); the whole-attempt check votes fails |
| 1887 | miss | fix reaches it (goal holds in all 4 attempts, reviews achieved); the whole-attempt check vetoes each (fails x4, one split) |
| 2168 | miss | the branch pieces now chain into a pole; the shelter is judged not achieved -- fair |
| 422, 1363, 865 | miss | class (c), as expected |

Reading: two of the four passes are mechanism fixes (1204, 1037); two are variance. On two more (2084, 1887) the
fixes do what they should and the **whole-attempt check is now the binding judge** -- a solve the reviews accepted is
vetoed. Whether the check is right there is a judge question for Derek (prose split 1/2 on both), not a fix tonight.

## Result -- regression run: **6 of 8** (predicted 7)
(custody refused the first lease at 07:38Z while Gemma's runner was still unloading; the 07:53Z retry ran.)
883 1120 1737 706 2049 2011 pass. Two losses, **neither caused by a fix** (checked step by step, no revert):
- **2104**: the same steps resolve identically as in R0b; the referee ruled the final "scoop water with the soda bottle
  onto the plants" `failed unlisted_item` this time (improvised +2 in R0b), and the NPC then declared IMPOSSIBLE. Same
  world fault as 541 -- the water is not an item -- a second problem behind the proposed lesson L14.
- **1821**: no refusals; this play tried a bag sail on the surfboard (the R0 pass used a drogue); reviews not_achieved.
  1821 has now gone miss (21:00) / pass (R0) / miss (R1): variance on a fresh-ish problem.
