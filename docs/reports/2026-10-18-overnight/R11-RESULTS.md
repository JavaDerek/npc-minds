# Run 11 — run 10's 17 failures only, on the fixed code (results)

2026-10-18 02:17–03:15 Chicago, code 553fc67 (= 9251405 + prediction). Zero transport retries, zero infra-errors.
The card's other tenant restored to local by the custody service (checked: its model resident).

**Result: 7 of 17 solved** (6 at attempt 1, 7 by attempt 2). **Prediction 9 (band 7–12): point missed, band held
at its floor.** Engine refused where prose accepted: 1 (1827, a referee missing-slot).

Solved: 652 @1, 1627 @1, 359 @1, 1902 @1, 623 @1, 2095 @1, 1583 @2 — seven of the eight replay conversions
(R10-RESULTS.md). The eighth, 1633, did not convert live (see below). Composite with run 10's seven solves: 14/24 —
**not a score**; the clean regression run measures it.

Not solved (10), each with its cause — **none is an engine fault left to fix generically tonight**:

| problem | cause | bucket |
|---|---|---|
| 1376, 1180, 1827 | aim to bring a value down to exactly 0; the review reads "lowered (a major/moderate change)" as short of exactly none | authoring — **L8** |
| 1633 | looseness == 0 (L8) and the referee ruled the paper clip could not turn the Phillips screw (the problem's obstacle) in most attempts | authoring — L8 |
| 1226 | "the rusty pruning shears, the rusty rake" — every review cites the names | authoring — **L7** |
| 1850 | fix F worked live (tarp cut into 6–8 strips); the strips can never reach the canopy 100 cm up — the stakes declare no length | authoring — **L9** (new) |
| 1641 | car in a ditch "60 cm beyond reach"; walking into the ditch moves nothing | design question (open decision) |
| 1804, 1259 | fragile blanket on a frail stick; lamp on a broken table — defensible not_achieved | judgement |
| 429 | foil and bubble wrap on soaked ground — prose fails it too; no false pass under the new review | hard |

Step back (milestone): further tuning rounds would need re-authoring (not tonight) or would chase a number. Tuning
iteration stops here; next is the clean regression run of all 24 on the final code, then held-out once.
