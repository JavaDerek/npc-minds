# Tuning run 1 — prediction (committed before the run)

**What runs:** the 24 TUNING worlds (ChatGPT-app-authored, prompt draft-2), NPC `gemma4:31b` thinking off
on the GPU host (LAN), referee `claude-sonnet-5-5` keyless CLI, 4 attempts × ≤8 steps, fresh world per attempt.
Approved by Derek 2026-10-16 night: the card's other tenant moved to the cloud, its model evicted, both restored after.
**Baseline:** the 10-15 prose screen, same 24 problems, same NPC (local): solved 18 / 20 / 22 by attempts 1 / 2 / 4.

**Goal shapes in this set (counted before the run):** improvised-only 18, mixed 5, structural only 1.

## Predictions

| measure | predicted | why |
|---|---|---|
| solved by attempt 4 | **18 / 24** (band 15–21) | state costs some prose solves; improvised goals let most through |
| solved by attempt 1 | **11 / 24** (band 8–15) | one step at a time is harder to get right first try than one prose paragraph |
| engine refused what prose accepted (problems) | **≤ 4** | tuning only; D4's ≤ 2 bar applies to held-out |
| improvised-only goals solved by 4 | **≥ 15 / 18** | the referee judges these much as in prose |
| structural + mixed goals solved by 4 | **≤ 4 / 6** | reach / joins can refuse what prose waved through |

## Stopping rule

Stop and diagnose (harness, not result) if: the first 4 problems all end on an engine refusal or a
referee read failure; or any infrastructure error repeats 3 times. Otherwise run all 24. No prompt or
code change during the run.
