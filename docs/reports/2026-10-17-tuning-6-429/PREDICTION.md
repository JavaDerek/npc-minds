# Tuning run 6 — 429 alone (prediction, committed before the run)

Fix 95be70d: every place is rendered with its distance even when empty ("Places beyond your reach: the flower
beds (200 cm)"), so Gemma, the step referee and the closing review can see where the path must go; `extend` names
unrolling. Diagnosis: across 5 runs nothing was ever placed toward the beds and `bed_access` moved once.

**Prediction: about 40% solved by attempt 4** — written as: not solved is the more likely single outcome.
If it fails with bed_access still 0, the next step is re-authoring (fold bed_access into completion), not code.
