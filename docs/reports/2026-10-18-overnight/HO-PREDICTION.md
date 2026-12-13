# Held-out — all 24, once, final code (prediction, committed before the run)

Code: dfdd58a (functionally f0a2b68: every fix of the night; L7–L9 change only the author prompt). All 24 held-out
worlds in list order (779 1614 1940 2094 2027 1495 866 1901 987 973 625 526 1576 1891 1756 720 1766 1326 457 616
1613 2098 1836 1644), no stop on failure, unaudited except 779 and 1756 (docs/audit/SIGNOFF.md, extended tonight on
Derek's instruction). **Nothing will be fixed from this run tonight.** No prose baseline exists for held-out
(the screen never played them), so the refusal half of D4 cannot be scored from logs here.

Basis: tonight's clean tuning score is 14/24 by attempt 4 (58%) on worlds we tuned against; the held-out worlds were
authored the same way and 2 of them trip the L8 warning. Earlier held-out play (13 of 14 solved, code 644ded0) came
before the whole-result review, which on tuning cost 24 → 14.

**Prediction: 13 / 24 by attempt 4** (band 9–17); by attempt 1 about 9. **D4's solve bar (≥ 20/24): not met**
(~5% that it is). Expected failure causes, in order: authoring (exact minimum, state in names, missing lengths,
places nobody can walk to), then judgements at the margin.
