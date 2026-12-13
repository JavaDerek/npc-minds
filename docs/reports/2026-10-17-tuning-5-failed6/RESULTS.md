# Tuning run 5 — the 6 run-4 failures only

**5A** 2026-10-17 16:48–17:02 Chicago, lease d1d58c9f02f3, code 48eb932 (current worlds).
**5B** 17:03–17:09, lease 639e5bca07b0, code cfd0758 (1259, 1641 re-authored by Derek through ChatGPT).
Zero transport retries; the card's other tenant moved to cloud and restored by the custody service both times.

| problem | predicted | actual | how |
|---|---|---|---|
| 1627 | solved | **solved @1** | by steps |
| 1850 | solved | **solved @1** | by steps |
| 1804 | solved | **solved @3** | at the closing review (G10) |
| 429 | solved (least sure) | exhausted | DONE once, then step budget ×3 |
| 1259 (re-authored) | solved after re-authoring | **solved @4** | at the closing review |
| 1641 (re-authored) | solved after re-authoring | **solved @1** | by steps |

Part A 3 of 4 (band 3–4 held, point missed); part B 2 of 2. **5 of 6 failures now solve. Only 429 remains.**

2 of the 5 solves came at the closing review, which G10 made more lenient on purpose: the regression pass
(clean 24) has to show it does not also pass what should fail.
