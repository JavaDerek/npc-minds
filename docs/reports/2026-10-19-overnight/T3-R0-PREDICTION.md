# T3-R0 -- first play of tuning3 (prediction committed before the run)

Code 2a975a4 (the overnight fixes + the hang guards f72d051; no judge change -- Derek: leave the
check as is). Played in two parts as worlds pass audit: **R0a** = the 12 that passed the first audit
(1274 1488 436 1703 1719 1028 544 1076 1498 1622 795 1782); **R0b** = the rest once re-authored and passing.

**Prediction:** about 80% of the worlds played (tuning2 ran 35/43 = 81%): **R0a 10 of 12**; **R0b (1665 975 914 824 1943 916 392 1796 1607 412) 8 of 10** (added before R0b started); 1161 and 334 passed audit after round 2 and were appended to R0b before it started (prediction for R0b: 10 of 12).

## Result
R0a **8 of 12** (predicted 10); R0b **9 of 12** (predicted 10). **T3-R0: 17 of 24** against the target of 20.
Misses: 795 (b, observation), 1622 (b, repetition vs step budget) -- both fixed on main at e0fd7a1; 916 (b, judge:
review stricter than prose, not tuned); 1076, 392, 436, 334 (c). Diagnoses: T3-DIAGNOSES.md.
