# 1891 — offline replay: was the broom decisive?

**Diagnostic only** (owner's instruction, 2026-10-17): no code, world or test changed. A scratch script (not committed)
replayed `runs/2026-10-17-heldout-3-rest/1891/macgyver-1891.jsonl` attempt by attempt on the world in that log's
`run-start` record, with the same engine code (HEAD 802ca87): the run's own NPC replies, its own logged rulings (each
answer with its logged citation), its logged confirmations and review answers. No live calls.

## Answer

**No. Variant 1 alone was not decisive, and it could not have been: the referee *did* name the broom.** Every refused
push in the run (1.7, 2.4, 2.6, 3.6, 3.8) was ruled with `instrument = broom`. Applying variant 1 (instrument = broom on
every push/move step whose words name the broom) changed only two steps, 2.3 and 3.5 — where the broom is itself the
thing being inserted — and every outcome in all four attempts is identical to the baseline replay.

The refusals read "reach 0, via null" because **by then the broom itself was beyond reach**: an instrument that is not at
hand is not counted (`requireReachable` → `bestReach` skips it), and the NPC's own earlier steps had put the broom into
the tall planter's interior place.

## Per attempt (variant 1; identical to baseline)

| attempt | how the broom left your hands | push / move of the fern | fern inside the wide planter? | goal | next blocker |
|---|---|---|---|---|---|
| 1 | 1.6 "wrap foil around the bristles" — attach foil→broom. The foil was already inside the interior (attached to the pencil), so **G3's symmetric attach joined the held broom to the foil and moved it into the interior place** | 1.7 refused out-of-reach (reach 0) | no — the fern never moved | no | broom out of reach |
| 2 | 2.3 "insert the broom handle into the planter" — **insert moves the whole broom into the place** | 2.4, 2.6 refused out-of-reach; 2.7 (pencil, which was at hand) **passed** | no — **on** the wide planter (`move_to` joins "on") | no | join kind on ≠ inside; damage 10 |
| 3 | 3.5 same as 2.3 | 3.6, 3.8 refused out-of-reach | no — the fern never moved | no | broom out of reach |
| 4 | never — the broom stayed in hand | 4.5 with the broom **passed** reach (120 cm ≥ 15) | no — **on** the wide planter | no | join kind on ≠ inside; damage 10 |

Tipping the tall planter (2.5, 3.7, 4.4: `move_to tall_planter → wide_planter`, listed) moved the planter item only;
the fern stayed in `tall_planter_interior` every time — confirming that the interior place's contents do not follow the
planter (lesson L2, the planter declared twice). But this was not the proximate blocker: where an instrument was at hand
the push reached in and succeeded.

**Supplementary check** (beyond the brief, still no code change): ruling attempt 4's successful push as `insert` instead
of `move_to` lands the fern **inside** the wide planter, and the goal still fails — on the second clause. Every tip and
push step in the run carried a referee consequence *raising* fern damage (minor +2, moderate +5), so damage was 10 by
then, and the goal requires damage == 0.

## Variant 2 (broom named AND the interior treated as part of the tall planter)

**Not expressible without changes**, so skipped. The interior is a place by the world's own declaration, and the schema
cannot start an item inside another (nothing pre-attaches), so "the fern is inside the tall planter item" cannot be
stated without editing the world or adding a capability.

## What actually blocks 1891, in order

1. **The instrument went beyond reach because of the NPC's own steps — an engine modelling issue.** "Insert the broom
   handle into the planter" moves the whole broom into the place, though the person still holds the other end: the
   same mismatch the span fix addressed for laying things out, here for reaching into a place. And G3's symmetric
   attach can pull a *held* item into a place beyond reach — joining should never carry the held side away from the hand.
   (Engine/effects.)
2. **"Into the wide planter" was ruled `move_to`, which joins "on"; the goal needs "inside".** (Referee keys, or the
   `move_to`/`insert` boundary.)
3. **Every rough step raised the fern's damage, and the goal requires 0.** Whether that is the referee being strict or
   the world's exact-zero damage clause being unattainable for any tipping plan is a judgement call. (Referee / world.)
4. **The planter is declared twice** (item + interior place), so tipping it never moves the fern (L2; world authoring),
   plus the missing capability that a tipped hollow container spills what it holds.

Nothing was changed; held-out rules stand.
