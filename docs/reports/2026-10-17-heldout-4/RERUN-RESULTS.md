# Re-run of held-out 1756 after the blind-review fix

2026-10-18 00:08–00:12 Chicago, lease 9f13811529d5, code cae4ed0. Zero retries; the card's other tenant restored.

**Result: not solved** (four DONEs, every review not_achieved). Prediction ~50%: missed.

The blind review worked as designed: no reading in the prompt, and the reviewer now cites the **physical records**:
"The greased heavy engine parts rests on the sizeable warped plywood piece. The sizeable warped plywood piece is
attached to / rests on the old rusty garage shelf." That arrangement — plywood *on top of* the shelf, with the parts on
it — genuinely does not prevent a collapse, so the verdict is fair *given the records*.

**Root cause, one layer down: the engine cannot express "under / supports from below".** Its joins are attached,
inside and on. Gemma's step ("wedge the plywood vertically between the floor and the underside of the shelf") is
squeezed into one of those, and `on` puts it on top. Prose accepted the plan 3/3 because prose can say "under".

Generic fix proposed (not made): a prop/support relation (X stands under Y, holding it up), so bracing, propping and
sheltering steps record what was described.
