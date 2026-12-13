# Held-out run 3 — the remaining 21, stopped at the first failure

2026-10-17 22:15–22:35 Chicago, lease e2d793dc656f, code 644ded0. Zero transport retries; the card's other tenant restored.

**Stopped at 1891, the 11th of 21.** Solved before it: 2094 @3, 2027 @1, 1495 @1, 866 @1, 1901 @1, 987 @1, 973 @1,
625 @1, 526 @3, 1576 @3. Not played (stop rule): 1756, 720, 1766, 1326, 457, 616, 1613, 2098, 1836, 1644.
**Held-out overall: 13 of 14 played, solved** (with 779, 1614, 1940). Prediction ("stops before the end", ~75%):
held — though not "within the first ~8", which died at the 9th.

## 1891 — why it failed (diagnosis only; nothing changed, held-out rule)

Problem: transplant a delicate fern from a tall slim planter to a short wide one with no trowel (blunt safety pin,
rough broom, foil, flimsy plastic spoon, broken pencil, cup of water). Goal: the fern **inside the wide planter**
(physical) and fern damage 0.

- Gemma's plans were sensible and consistent: loosen the soil, tip the tall planter toward the wide one, slide the
  fern and root ball out into it.
- **The world declares the tall planter twice:** as an item ("the tall planter") and, separately, its inside as a
  *place* 15 cm beyond reach where the fern sits. Tipping the planter moves the item; its "interior" place and the
  fern in it do not come along. Every "push the fern out / into the wide planter" was refused **out of reach**
  (reach 0, no instrument named). This is exactly ledger lesson **L2 (declare one thing once)** — one of the
  lessons code cannot detect, enforced only by the audit checklist, and **1891 was never audited**.
- Second, engine-side: there is no notion that tipping a hollow container spills what it holds.
- The closing reviews had nothing to judge (damage was already 0); the physical clause was what failed.

Layer: **world authoring (L2)**, plus a missing engine capability (container contents follow the container).
Not the NPC.

**Correction (offline replay, REPLAY-1891.md, f9a1c99):** the referee *did* name the broom on every refused push —
"reach 0, via null" meant the broom had itself been moved out of reach by Gemma's earlier steps (inserting the
broom handle moved the whole broom into the planter's interior place; a symmetric attach pulled it there in
attempt 1). Naming the broom changes nothing. Where a tool was at hand, the push reached but was ruled `move_to`
(fern *on* the wide planter, not *inside*), and rough steps had raised the fern's damage to 10 against a goal of 0.
Blockers in order: reaching a tool in moves the whole tool; symmetric attach can pull a held item away; "into" ruled
as on; damage judgement vs an exact-0 goal; and the L2 double declaration (tipping can't spill the fern).
