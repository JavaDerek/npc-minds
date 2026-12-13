# Run 18 — all 24 tuning, final code, stop at the first failure (prediction, committed before the run)

Derek's request: a clean run of the 24 tuning problems on the final code (83d7797 + docs: one judge one view, the
prose question, measurements only, no-tier fix, the whole-attempt check with its post-veto bar, whole-attempt system
prompt), stopping at the first problem not solved or solved but rejected 0/2 by the prose referee.
Order (the tuning list): 1402 652 630 1376 1226 429 1627 1633 359 344 1902 623 915 1641 1180 1804 1259 2095 1890
1967 1583 1850 1827 1253.

**Prediction: it stops within the first six (~95%)** — 429 is sixth and the prose loop itself fails it (gave up 3/3);
most likely stop: 1402 (~55%, prose rejects most of Gemma's candle-in-bottle plans), else 1226 or 429.
Reaching the end: <2%.
