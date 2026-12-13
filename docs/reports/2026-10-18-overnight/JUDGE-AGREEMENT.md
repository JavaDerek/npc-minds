# Judge agreement — which closing-review view judges like the prose referee? (morning 2026-10-18)

Derek's question after the night: is "rulings without the tier word" (D1-b) the right change for heading toward all
48? Instead of guessing, every candidate view was measured offline. **Tuning attempts only** (choosing a view from
held-out attempts would tune on held-out).

**Method.** 87 recorded tuning attempts that reached a closing review (runs 10–12; up to 4 per problem, 23 problems).
Reference: the 10-15 prose screen's own referee, prompt unchanged, on each attempt's prose (Gemma's plan plus the
steps that happened), 2 calls each; 6 attempts split and are left out, leaving 81 decided labels (55 works, 26 not).
Each view: the attempt replayed exactly on the experiment branch `review-view-experiment` (recorded Gemma and
step-referee replies, zero divergence in 435 replays), only the closing review asked live. Verdict compared = all
judged clauses settled met.

| view | what the review sees besides records | agree | false pass | false fail | reps |
|---|---|---|---|---|---|
| tier (night's final code) | rulings: step, value, direction, tier | 54% | 11 | 63 | 2 |
| plain (D1-b) | rulings without the tier word | 59% | 18 | 49 | 2 |
| **acts** | **the steps that happened, as written; no rulings** | **70%** | 24 | 25 | 2 |
| acts + plain | both | 67% | 11 | 16 | 1 (rep 2 lost to a runner bug) |
| *prose referee vs itself* | | *93%* | | | |

**Readings.**
- D1-b barely moves (54 → 59%). It would have been a wasted day.
- "acts" (one judge, one view) is best and its errors are balanced. It agrees with prose on every exact-minimum world
  (1180, 1253, 1376, 1827 — L8's class judged like prose, without re-authoring).
- Adding rulings back (acts + plain) restores strictness on exact-minimum worlds: "lowered" makes the review ask
  "to zero?". It helps 1627 (the referee's ruling that the fire caught outweighs "battery charge 1").
- acts' false passes are mostly the STEP referee's per-step feasibility leniency (1402: a thick candle "inserted"
  into a bottle neck, which prose rejects) — a second judge that trusts the steps inherits it.
- acts' false fails are mostly authoring (1226 names, 1641 walking, 1850 lengths) plus 1627.
- Caveats: Gemma's recorded steps sometimes quote a reading (about 6 of 87 attempts); in production, acts needs
  Gemma's own observation to withhold judged readings first, which changes Gemma's text — so the live number will
  differ. Prose labels are themselves a model's judgement (93% self-agreement), not ground truth.

**Recommendation (for D1):** build "acts" properly — withhold judged values' readings from Gemma's observation too
(so no one in the loop sees them, and its words can be shown without reading prose), show the review the steps that
happened plus records, drop the rulings line from the review. Then attack the next gap, the step referee's per-step
feasibility, with the same agreement measurement.

## Addendum (late morning): the prose referee's own question

The remaining disagreements of the acts view fell into two groups: false passes that are per-step feasibility the
prose referee rejects (1402 a thick candle "inside" a bottle neck; 1259 a stapler binding books; 344 a flat binder
as a wedge; 359 a cat prodded off a shelf; 1850 a heavy tarp on stakes the problem says cannot carry it) — the review
trusted steps it was told were "ruled to have happened" — and false fails that read records literally (1627
"battery charge 1"; 915). Asking the review the 10-15 screen's own question and standard over the steps and records
(benefit of the doubt; fail only on a step that matters and clearly would not work):

| view | agree | false pass | false fail | reps |
|---|---|---|---|---|
| acts (40cd326) | 70% (113/162) | 24 | 25 | 2 |
| **acts + prose question (18ca9ec)** | **74% (120/162)** | **13** | 29 | 2 |
| main's code before the change (prod) | 69% (56/81) | 13 | 12 | 1 |

Adopted on main (18ca9ec), test-first.

## Addendum 3 (afternoon): the whole-attempt system prompt

Every model call ran under the STEP referee's system prompt, which says judging the outcome is not the model's job.
Whole-attempt judgements (review, its confirmations, the whole-attempt check) now run under the prose screen's
whole-attempt prompt (commit after 284ede9). Same 87 tuning attempts, full decision (review AND check), previous
code vs new, 1 rep each:

| | agree | false pass | false fail |
|---|---|---|---|
| step system prompt (284ede9) | 79% (64/81) | 1 | 16 |
| **whole-attempt system prompt** | **90% (73/81)** | 3 | 5 |
| prose vs itself | 93% | | |

Solve set (55 solving attempts of runs 14, 16, held-out 2): false passes vetoed 7/8; sound kept 39/42.
