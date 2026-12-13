# Tuning run 9 — all 24, stop at the first failure

2026-10-17 21:21–21:53 Chicago, lease 47d285b25b16, code 1c38d09 (current worlds: 11 re-authored today under L6).
Zero transport retries; the card's other tenant restored to local by the custody service.

**Result: no stop — 24 / 24 solved.** By attempt 1 / 2 / 3 / 4: **20 / 22 / 23 / 24.**
Later-attempt solves: 1641 and 1259 at 2, 1226 at 3, 429 at 4. Three solves came at the closing review.

Prediction (~70% that it would stop before the end): **wrong.**

History on the tuning set: run 1 9/11/12 (lower bound) → run 2 14/16/16 → run 4 14/16/18 → **run 9 20/22/24**.
Prose screen on the same problems: 18/20/22.

**Keep in perspective (say these with the number):**
- This is the **tuning** set: every fix of the last two days was diagnosed on these 24. Beating prose here is
  expected to shrink on unseen problems. The 24 held-out problems are the real test (not yet run; sign-off pending).
- Nearly every goal is now a **judged value** (≥ 8), so a solve means the referee accepted the plan, step by step,
  as doing the job — close to what the prose screen measured, now with engine state underneath.
- One run; earlier runs showed problems flipping between runs, so expect some variance.
