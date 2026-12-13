# Tuning run 2 — results

**Ran:** 2026-10-17 09:21–10:11 Chicago (19 problems, LAN) and 10:22–10:33 (the last 5 over the VPN, after
Derek's Mac left the home network mid-run and the run hung on 429; its partial log is set aside in
`runs/2026-10-17-tuning-2-aborted/`, not scored). Both parts under GPU custody leases (fa9e134387dc, 6fcb4c7ffbc9),
code 2a54e6e. Zero transport retries, zero infra-errors. Scored on `runs/2026-10-17-tuning-2-merged/`.

## Scoreboard

| measure | predicted | actual | verdict |
|---|---|---|---|
| solved by attempt 4 | 18 (band 15–21) | **16 / 24** | point missed, **band held** |
| solved by attempt 1 | 12 (band 9–15) | **14 / 24** | band held |
| improvised-only goals solved by 4 | ≥ 14 / 18 | **14 / 18** | held |
| infra-error problems | 0 | 0 | held |

Run 1 was 9 / 11 / 12 (a lower bound: 22 failed calls scored as moves). Run 2 is **14 / 16 / 16**. Prose screen:
18 / 20 / 22. By goal shape: improvised-only 14/18, mixed **1/5**, structural-only 1/1.

## What changed, and what is left

F1 + F2 recovered exactly the problems they targeted: 1850 (tarp strips), 1402 (candle), 1583, 2095 all solve on
attempt 1. Retries rescue little (2 problems at attempt 2, none later).

Still lost against prose (8): 1226 (four exact values, one ruling moves one value), 1259, 1633 (`not-hollow`,
world authoring), 1641 and 1804 (`not-an-item`: the step acts on the person or the ground, which are not items),
1890, 359; and 429 (prose gave up too). **Mixed goals are the weak spot (1/5)**: where a physical condition and a
judged value must both hold, the engine bites.

Engine refused what prose accepted: 3 problems (D4's bar for held-out is ≤ 2).
