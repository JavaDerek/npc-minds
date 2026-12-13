# Tuning run 5 — the 6 run-4 failures only (prediction, committed before the run)

Code d8073de: G10 (closing review asks the screen's question of the goal's judged values, achieved/partly/none,
"achieved" needs a separate confirmation), G9 (review also at the step budget), G8 (a consequence moves several
values), G11 (cut with no tool = tear by hand), G7b (STEP+DONE closes the step). Same chairs.

Part A now (current worlds): 429, 1627, 1804, 1850. Part B after re-authoring (Derek pastes): 1259, 1641.

| problem | predicted | fix |
|---|---|---|
| 1850 | solved | G10 |
| 1627 | solved | G11 + G9 + G10 |
| 1804 | solved | G10 |
| 429 | solved (least sure) | G9 + G10 + G8 |
| 1259 | solved only after re-authoring | world fault: fixed 'stack stability 0' |
| 1641 | solved only after re-authoring | goal required moving a 1500 kg car |

Part A: **4 of 4 predicted, band 3–4.** Part B: 1–2 of 2. G10 is more lenient by design; false solves are the
regression pass's question, which comes after (Derek's rule).
