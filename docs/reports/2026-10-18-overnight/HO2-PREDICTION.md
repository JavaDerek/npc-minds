# Held-out 2 play -- prediction (committed before the run)

Code: 16c94ce (final code + set wiring, audit chair, NPC warm-up). Worlds: all 24 held-out-2 worlds, audited
(22 pass, 2 owner-ruled), signed off (docs/audit/SIGNOFF.md). Played once, in list order, nothing fixed from it.
Pass = solved and the prose referee accepts the solving attempt at least once in 2 calls.

**Derek's stopping rule (in session):** stop the moment it is mathematically impossible to reach 90% of what prose
achieved. Prose solved 23/24 (HO2-PROSE-BASELINE.md); 90% of 23 is 20.7, so the target is **>= 21 of 24** and the
run **stops at the 4th miss** (`runmiss.sh`, MAXMISS=3). A stopped run reports the problems it did not play as not
played, not as misses.

**Prediction: 20 of 24** (tuning ran 20/24 against a 22/24 prose bar, about 91%; held-out 2's prose bar is 23).
**P(>= 21) about 40%, so P(the run stops early) about 60%.** Likeliest misses: 746 (prose 0/2), then the prose splits
(708, 2084, 1655, 1727), then the two owner-ruled worlds (399, 469) if the NPC reaches for what their rulings let
stand.

## Result (21:00-21:34 Chicago, lease 97c415730f85, code 3bf7e92) -- STOPPED by the rule at the 4th miss

| # | problem | engine | prose baseline |
|---|---|---|---|
| 1 | 1825 | not solved (4 attempts) | 2/2 |
| 2 | 685 | solved @1, prose 2/2 | 2/2 |
| 3 | 1152 | solved @1, prose 2/2 | 2/2 |
| 4 | 1821 | not solved | 2/2 (at attempt 2) |
| 5 | 399 | solved @2, prose 2/2 (owner-ruled world) | 2/2 |
| 6 | 1037 | not solved | 2/2 |
| 7 | 2084 | not solved | 1/2 |

**3 pass, 4 miss of 7 played; 17 not played.** Best possible after the 7th was 20 < 21, so the run stopped. Three of
the four misses (1825, 1821, 1037) are problems prose solved in both tries; only 2084 is a prose split. The
prediction (20/24, P(stop) ~60%) said a stop was likelier than not; it came much earlier than a 20/24 rate implies
(3/7 is ~43%). No fixes made. Diagnosis of the four misses is the next step, before anything is changed.
Infra: warm-up 200 s (the npc-minds#1 fix held); no transport stalls. Card after: Gemma unloaded; the card's other tenant was already
on cloud before the run and is still there (custody did not move it, so it did not restore it).
