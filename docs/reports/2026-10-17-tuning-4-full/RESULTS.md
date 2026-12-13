# Tuning run 4 — one clean run of all 24

**Ran:** 2026-10-17 14:43–15:36 Chicago, lease 2b88c7264032, code fadddd4, over the VPN. Zero transport
retries, zero infra-errors. The card's other tenant moved to cloud and restored by the custody service. (The service logged our
own Gemma load as an "intruder" on every heartbeat — a custody-service reporting issue, not a run problem.)

| measure | predicted | actual | verdict |
|---|---|---|---|
| solved by attempt 4 | 19 (band 17–21) | **18 / 24** | point missed, band held |
| solved by attempt 1 / 2 | — | 14 / 16 | — |
| regressions among run 2's 16 | ≤ 2 | **2** (1627, 1850) | held |
| solves at the closing review | ≤ 3 | 1 | held |
| infra-error | 0 | 0 | held |
| engine refused what prose accepted | — | **0** (D4 bar ≤ 2) | — |

History on these 24: run 1 9/11/12 (lower bound), run 2 14/16/16, **run 4 14/16/18**; prose screen 18/20/22.

Unsolved: 1259, 1627, 1641, 1804, 1850, 429. New since run 2: 1226, 1402→kept, 1633 (re-authored, solved @1),
1890, 359. The engine no longer refuses anything prose accepted; what remains is run-to-run variance
(1627, 1850, 1804 each solved in some run) and three hard worlds (1259, 1641, 429).

**Against the held-out bar (D4: ≥ 20/24 by 4, ≤ 2 engine-refused):** the refusal half is met; the solve half
is 2 short on tuning.
