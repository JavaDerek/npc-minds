# Regression after the tuning3 loop (prediction committed before the run)

Derek (2026-10-19): tuning3 reached 17-19 of 24, below its target of 20; "accept and move on" -- run the regression,
then the held-out-2 measurement.

**Code:** 39e6b7c, runpinned.sh. **Unit tests:** 435 of 435 pass (incl. the recorded-run replays).
**Run:** `runs/2026-10-19-regression`: tuning2's 46 playable worlds (670 and 2104 excluded) and the 7 played held-out-2
problems, no stop.

**Baselines:** tuning2 35 of 43 (R0/R0c, on the worlds as they were before today's L14/L7/L12 re-authoring -- 22 of
the 46 have been re-authored since, so this is the same problems, not the same worlds); held-out-2 seven 5 of 7 (R0).

**Prediction:** tuning2 **37 of 46** (~80%, as before; the re-authored worlds now carry their water as an item and
their states as values, which should help a few, and variance is +/-3); held-out-2 seven **5 of 7**.
"Worse" means a lost pass that a change caused (checked in the log, as at R1); variance losses are recorded, not
reverted.

## Result: **tuning2 37 of 46, held-out-2 seven 5 of 7 -- both exactly as predicted. Nothing got worse.**
Gained against R0: 1870, 1204, 1887, 541 (tuning2) and 1037 (held-out 2). Lost against R0: 314, 819, 1089, 333 (tuning2)
and 399 (held-out 2) -- each checked in the log; **none caused by a change**, so nothing is reverted:
- 314, 333: the goal held in every attempt and the whole-attempt check vetoed each (judge variance; CHECK-STUDY.md).
- 819: solved with the spoon, check passed, prose check rejected it (a spoon cannot bite under a crimped cap); R0's
  pass used the car key -- plan variance, correctly a miss.
- 1089: "bundle these with duct tape" ruled with no destination, refused missing-slot -- a long-standing path no
  change touched.
- 399: "bend the coat hanger" refused not-bendable -- the world never declares the wire hanger bendable (a world
  fault L15's list of sheets and cloth does not reach); R0 passed with a different plan.
Unit tests 437 of 437.
