# Tuning run 6 — 429 alone

2026-10-17 17:23–17:30 Chicago, lease fada8bdcf48d, code 01c3add. Zero retries; the card's other tenant restored.

**Result: not solved** (DONE, step budget, step budget, DONE). Predicted ~40%; not-solved was the likelier outcome.

**What changed:** the fix worked on what it targeted. Every attempt now builds *toward the flower beds*
(unroll the foil toward the beds, layer bubble wrap and net, tape, walk to the beds). Before, nothing in five
runs ever named a route to them.

**Why it still fails (new mechanism):**
1. "Unroll the foil" is ruled `extend` at full degree, which unrolls all 1000 cm at once; the next step, "unroll
   it to 200 cm toward the beds", is then refused (already fully extended).
2. The foil is never placed *at* the beds: "lay it flat across the wet ground" is ruled `move_to garden_ground`,
   so the path stays where the person stands.
3. Gemma repeats the identical 8-step plan in all four attempts — the observation after a failed attempt does not
   tell it which part did not count.

Next per the prediction: re-author (fold `bed_access` into `completion` as "the path laid from where you stand to
the beds 200 cm away"), and look at (1)–(3) as generic issues.
