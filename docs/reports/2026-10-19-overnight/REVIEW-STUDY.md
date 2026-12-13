# The closing review vs the prose referee (offline, 2026-10-19 afternoon)

Asked by an external review of the 67-problem write-up: should the closing review be recalibrated so 916 and 795 pass?
Answer from the data: **no -- the review has no one-way bias; 916 is a world goal problem.**

Data: every attempt in today's tune-on runs (tuning2 R0-R1, tuning3 R0-R2, the held-out-2 seven) whose closing review
settled a judged goal value -- **244 attempts** -- each re-judged twice by the prose referee on check_one.py's text.
Raw: $OWN_RAW/npc-minds-runners/check-study/review_results.json.

| | prose accepts (>= 1 of 2) | prose rejects (0 of 2) |
|---|---|---|
| **review achieved (123)** | 94 | 29 |
| **review not achieved (121)** | 42 | 79 |

- Agreement 173 of 244 (71%); disagreement runs **both ways** (42 stricter, 29 more lenient). Loosening the review
  would buy back some of the 42 and add to the 29. No recalibration.
- Strict side, prose 2/2 (30 attempts): **916 alone is 10**; the other 20 spread over 12 problems at 1-3 each (795: 2) --
  per-attempt noise on problems most of which pass on another attempt or play.
- Lenient side: 436 is 12 and 1887 is 5; the whole-attempt check then vetoes those (CHECK-STUDY.md) -- the layers work.
- **916 is a world fault, not a judge fault**: the problem asks to *boost the candle's light*; the world's goal is
  *room visibility >= 8 of 10* from one small candle -- the goal overstates the aim (L3: state the problem's aim;
  L6: a threshold a few rulings can reach). Fix: re-author 916 citing L3 and L6 (lesson ids only), after the L15
  re-audit -- not a judge change.
- 795: noise (2 strict attempts; the same assembly passed in R1). Nothing to fix.
