# Prose recheck — 429 and 1902 on DeepInfra Gemma (2026-10-17 evening)

The 10-15 prose harness unchanged (screen.py, mode `one`), NPC google/gemma-4-31B-it on DeepInfra, same Sonnet 5.5
referee and v2 prompt, 3 runs each. Raw: $OWN_RAW/2026-10-15-npc-screens/screen/out-recheck-2026-10-17/.

| problem | prose (3 new runs) | engine, run 9 |
|---|---|---|
| 1902 | solved 3/3 (@1, @1, @2) | solved @1 |
| 429 | **gave up 3/3** | solved @4 |

**1902:** prose solves it reliably; the 10-15 local failure was variance. No engine advantage.

**429 — the engine's "win" looks like a false pass.** In prose, Gemma proposed essentially the engine-run plan (bubble
wrap with foil over it, taped) and the referee rejected it: "far too flimsy to bear weight over soft wet ground, and
masking tape won't hold on wet surfaces". In the engine (run 8/9) the same materials passed because four minor +2
walkability credits, one per step, summed to the ≥ 8 goal with no judgement of the finished path (flagged at run 8).

Implication (not acted on — held-out rule): step credits alone should not be able to reach a judged goal; the
finished arrangement should face the same whole-plan "does it work?" judgement the prose referee applies.
