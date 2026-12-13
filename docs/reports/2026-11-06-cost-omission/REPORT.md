# The referee names the cost; the citation rule throws it away (2026-11-06)

Prediction: `PREDICTION.md` (952fac7). 13 logged help steps from summit pilot 2, each logged referee prompt sent again 10
times to the same chair: 130 calls, $0.09. A first pass ($0.10) was discarded unscored: my check looked for a quoted
citation, and the referee cites by word range, so it could never count a cost. Script `runs/costProbe.mts` (scratch),
raw replies in `$OWN_RAW/fights-2026-11-06/costProbe.json`.

## Result

Pooled over the 12 orders and gifts, a cost was carried in **62 of 120 trials (52%)**; predicted 40-70%, inside. The
treaty of alliance carried none in 10 of 10, as expected (it states no cost).

**The per-step prediction failed:** steps did not sit between 2 and 8 of 10. They split: 9, 9, 9, 9, 8 and 6 of 10 on one
side; 3, 2, 1, 1 and 0 on the other (and one at 5). So whether a cost is kept depends on the step, not on chance.

## Why: 58 trials carried no cost

| cause | trials |
|---|---|
| the cost was named, citing the **instrument's own description** (`desc:field_radio`, `desc:satellite_phone`): off source, so the reader defaulted it to none | **40** |
| no readable answers in the reply | 10 |
| ruled flavour | 8 |

The referee is not leaving the cost out. It names it and cites where the room states it: the radio's description says
"Ash's nation would bear the dead, the wounded and the cost". A consequence may cite only the step's own words (only
`property` may cite a target's description), so the cost is thrown away. Where the step's own words carry it ("aid from
my own resources", "send food and fuel ships"), it is kept. That is the split above.

## Decision (pre-committed)

Pooled omission is 48%, above 30%: the referee's pricing is what a measured run would measure, so the next step is a fix
design for Derek, not the run. The obvious one: a consequence, like `property`, may also cite the description of the
instrument the step uses (or its target), still verbatim and still checked by code. That is a referee version (step-v15)
and needs the same replay.
