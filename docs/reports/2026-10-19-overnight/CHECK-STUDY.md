# The whole-attempt check vs the prose referee (offline, 2026-10-19 morning)

Derek's decision: study the check before changing it. Data: every attempt in tonight's tune-on runs (R0, R0b, R0c,
R1 failures, R1 regression; never held-out 3) where the goal held in the engine and the whole-attempt check ran --
**62 attempts**. Each was re-judged twice by the prose referee (the 10-15 harness, the scoring standard), on the same
text check_one.py uses. Script and raw results: $OWN_RAW/npc-minds-runners/check-study/.

| | prose accepts (>= 1 of 2) | prose rejects (0 of 2) |
|---|---|---|
| **check works (51)** | 50 | 1 |
| **check vetoes (11)** | **6** | 5 |

- When the check passes, prose agrees 50 of 51: the check is not letting false passes through.
- When it vetoes, prose disagrees 6 of 11. Three of those are clean vetoes (2-0 / 2-1) that prose accepts **2 of 2**
  (2084 in R0, 668, 2011): the two judges systematically read the same attempt differently, not noise.
- The post-veto rule (three of three after any veto) decided 3 of the 11 (1887 attempts 3-4, 2084 attempt 4); prose
  splits or fails those too, so that rule costs little.
- Cost in problems: 668 and 2011 passed on a later attempt anyway; the vetoes that cost a problem are 2084 (R0, R1) and
  1887 (R0b) -- about 2 of ~50 problems. Benefit: the one false pass in 51 the check let through is the price of keeping
  it; without it, prose-rejected solves would count in-loop (the external prose check would still catch them in scoring).

Options (decision for Derek): leave it; ask more votes before a first veto; or judge with the prose referee's own prompt
(which would make the in-loop check and the scoring check the same judge, so no longer independent).
