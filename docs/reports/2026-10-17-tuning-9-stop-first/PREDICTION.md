# Tuning run 9 — all 24, stop at the first failure (prediction, committed before the run)

Derek's request: re-run the full 24 and stop on the first failure. Played one problem at a time in tuning-list
order (1402 652 630 1376 1226 429 1627 1633 359 344 1902 623 915 1641 1180 1804 1259 2095 1890 1967 1583 1850 1827 1253) under one custody lease; the wrapper stops at the first problem not solved.
Code: everything through cbfa292 (G1–G11, span/length, attempt summaries, lessons ledger); 11 tuning worlds
re-authored today under L6, so this is the current set, not run 4's.

**Prediction:** the run does **not** reach the end clean — about 70% that some problem fails. If it fails, most
likely on one that has flipped between runs (1627, 1850, 1804) or a freshly re-authored world. Any stop is
reported with the problem, its attempts, and a diagnosis before anything is changed.
