# Tuning run 2 — prediction (committed before the run)

**Changes since run 1 (12/24 by 4, a lower bound — 22 failed NPC calls were scored as moves):** F1 (listed
effect + improvised consequence in one step), F2 (quantity on effects), harness fix (transport failures retried,
never scored; infra-error excluded). Same 24 tuning worlds, NPC gemma4:31b thinking off, referee
claude-sonnet-5-5, 4 attempts × ≤8 steps. Code 830c989 or later docs-only commits. Approved by Derek 2026-10-17.

| measure | predicted | why |
|---|---|---|
| solved by attempt 4 | **18 / 24** (band 15–21) | ~2 back from the contamination, ~4 from F1/F2 |
| solved by attempt 1 | **12 / 24** (band 9–15) | F2 makes one prose step one ruling |
| improvised-only goals solved by 4 | **≥ 14 / 18** | F1 lets the step's purpose land |
| infra-error problems | **0** | if > 0 they are excluded and reported, not scored |

Stopping rule: the harness stops itself on 3 consecutive infra-errors. No prompt or code change during the run.
Prose baseline for reference: 18 / 20 / 22.
