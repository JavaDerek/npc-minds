# Run 13 — run 12's 10 tuning failures, one judge one view (prediction, committed before the run)

Code: 40cd326 (the review sees the steps that happened; no one in the loop sees a judged value's reading). Offline
on main's code the review agrees with the prose referee on 69% of 81 tuning attempts (JUDGE-AGREEMENT.md; the
experiment's acts view measured 70%). Problems: 1376 1226 429 1641 1180 1804 1259 1583 1850 1253, no stop.

New and unmeasured: the NPC no longer sees its judged values' readings (only "goes up / goes down" and the review's
verdict between attempts), so its plans and DONE timing may change — the replays cannot show that.

**Prediction: 4 of 10 solved by attempt 4** (band 2–6). Likely: 1180, 1253, 1376 (exact-minimum worlds the acts view
judges like prose), 1583. Unlikely: 429, 1804, 1259 (prose also rejects most of their attempts), 1641, 1850 (engine
can never reach the place), 1226 (names). A solve on 429 is a false-pass suspect and gets checked before it counts.
