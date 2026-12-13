# Run 22 — 1226 and 1641 on their re-authored worlds, final code, no stop (prediction, committed before the run)

Handoff 2026-10-19 step 3. Both worlds are new: 1226 re-authored as re-author 7 (L6, L7, L11), 1641 as re-author 6
(L8, L10: goal `car.stuckness <= 2`, no places). Code: final code plus the set wiring and L11 (no loop, referee or NPC
change). Pass = solved and the prose referee accepts the solving attempt at least once in 2 calls.

**Prediction: 1226 pass ~45%** (its earlier misses were the name "rusty" and the goal shape, both now re-authored; it
was marginal in run 16 before that); **1641 pass ~55%** (the prose referee accepted the floor-mat traction plan 2/2
in run 21; the walk-into-the-ditch gap and the exact-zero goal are gone). Expected tuning score after: 19/24
(18 + one of the two), 20 if both pass.

## Result (18:36–18:42 Chicago, lease 1f30a8812249, code 57c5897)
- **1226 pass:** solved at attempt 1; prose 2/2 (steel wool and brush off the loose rust, WD-40 on the joints, clear
  nail polish as a moisture-resistant coat).
- **1641 pass:** solved at attempt 1; prose 2/2 (floor mat in front of the drive wheels with crushed litter for grip).
- Predictions (1226 ~45%, 1641 ~55%): both passed, better than predicted. **Tuning on final code: 20/24
  solved-and-prose-agreed** (18 + 2). Remaining misses: 1180, 1804 (the judges split), 1402 (Gemma's plan), 429
  (prose fails it too).
- Infra: the cold Gemma load outran the 40 s NPC timeout, which aborts the load; two logged NPC retries before
  1226's first turn, cleared by a manual load-only request under the lease (no attempt had started). Filed as
  npc-minds#1. The custody log shows "intruder" warnings for that manually loaded model. The card's other tenant restored to local
  with its model (checked 18:42).
