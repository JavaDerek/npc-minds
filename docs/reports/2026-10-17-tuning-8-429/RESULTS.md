# Tuning run 8 — 429 alone, re-authored

2026-10-17 18:01–18:02 Chicago, lease 9d46d2d66bfe, code 5a569ff. Zero retries; the card's other tenant restored.

**Result: solved at attempt 1, in 4 steps** (predicted ~50%). No closing review was needed.

The plan: unroll the foil; unroll it to the flower beds (ruled extend, length 200, **spans to the beds**) and tape
the bubble wrap to it; lay the fishing net over the foil and tape it; tape the bubble wrap under the net. Each step
earned a minor (+2) walkability consequence: 0 → 8, goal `>= 8` met.

**Caveat worth watching:** the goal was reached by four minor consequences, not by any judgement of the finished
path. A `>= 8` threshold over a 2-point minor cap means any four steps the referee sees as plausibly helping will
pass. Here the steps are genuinely a path to the beds, but this is exactly the kind of leniency the clean regression
run and the held-out set must test.

**All six of run 4's failures now solve** (run 5: 1627, 1850, 1804, 1259, 1641; run 8: 429).
