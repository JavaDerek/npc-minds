# Tuning run 3 — the 8 run-2 failures, then the 3 re-authored worlds

**Ran:** 2026-10-17 10:52–11:21 Chicago (the 8, lease 1a8c5eef9420, code cac7fce) and 11:22–11:38 (1633, 1641,
359 re-authored, lease 6f7999751a27, code a8053d0). Zero transport retries. The card's other tenant moved to cloud and restored by the custody service both times.

| problem | predicted | run 3 (old worlds) | run 3b (re-authored) |
|---|---|---|---|
| 1226 | solved | **solved @3** | — |
| 1259 | solved | exhausted (3 DONEs, review never cleared it) | — |
| 1804 | solved | **solved @3** | — |
| 1890 | solved | **solved @3 (at the closing review)** | — |
| 429 | coin-flip | gave up (out-of-reach, authoring) | — |
| 1633 | not solved | exhausted | exhausted (step budget every attempt) |
| 1641 | not solved | **solved @2** (G4/G5) | exhausted (step budget every attempt) |
| 359 | not solved | **solved @1** (G5) | **solved @2** |

Prediction (4–5 of 8): **5 — held.** Only 1 solve came at the G1 closing review. Retries now matter: 3 solves at
attempt 3.

Re-authoring helped 359 and **hurt 1641** (the car now starts in the ditch, and moving a 450 cm, 1500 kg car out
is a step the engine does not grant). 1633 fails either way, by running out of steps.

**Not a single run:** the 16 problems run 2 solved have NOT been re-run under G1–G7, so regressions are
unmeasured. Composing runs is not a score. Best composite with the current worlds: run 2's 16 + 1226, 1804, 1890,
359 = 20 / 24, still unsolved 1259, 1633, 1641, 429 — to be confirmed by one clean full run.
