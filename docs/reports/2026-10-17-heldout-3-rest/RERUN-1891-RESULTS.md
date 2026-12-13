# Re-run of held-out 1891 alone after the engine fixes

2026-10-17 23:13–23:19 Chicago, lease f2f9bdfbd102, code f5f9f56. Zero retries; the card's other tenant restored.

**Result: not solved** (four DONEs). Prediction ~20%: held.

**The fixes worked:** every attempt now ends with "pick up the fern and place it gently into the wide planter"
ruled `insert` — the physical clause (fern *inside* the wide planter) **holds**. No more tools vanishing, no
out-of-reach refusals on the push.

**What fails is damage == 0.** Each loosening or lifting step earned a small damage consequence (+2, sometimes +4/+5
on the final placing), so even the gentlest attempt (attempt 2: one +2) ends at damage 2 ≠ 0. The closing reviews had
nothing to move (they only move a value toward the goal).

**The pattern this exposes — the mirror of 429:** per-step consequences *sum into verdicts nobody actually made*.
In 429, four "+2 helps a bit" credits summed into a pass the whole-plan judge rejects (a false pass). In 1891,
"+2 slight disturbance" debits sum into a fail for a careful, sensible transplant (most likely a false fail; a
gentle transplant with a root ball is the textbook answer). Both point to the same generic fix: **judged goal values
should be settled by a whole-result judgement, with step consequences as evidence, not as a running total.** Also
an authoring note: `== 0` on a harm value is the mirror of L6's exact-max warning and is not yet checked.
