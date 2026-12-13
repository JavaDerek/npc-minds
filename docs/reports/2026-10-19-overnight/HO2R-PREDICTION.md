# Held-out 2, the 15 playable unplayed problems -- the one honest play (prediction committed before the run)

Authorised by Derek (2026-10-19, step 7; docs/audit/SIGNOFF.md heldout2 section). Never played, never tuned on. Worlds
re-authored by lesson id only (L14, L7/L12, L15 rounds); five seen in full via a pasted reply (exposure noted there).

**Code:** main after the tuning3 loop, the regression and the L15 re-authoring; runpinned.sh. **Worlds:** 15 of 17
(554, 658 not played: still failing after three rounds). **Target 13 of 15** (ceil(0.9 x prose's 14)); stop after the
3rd miss. Only SCORE/STOP lines are read; nothing is fixed from it.

**What the evidence says:** tuning2 runs ~80% of its problems (35-42 of 43-53 across plays), tuning3 17-19 of 24
(~75%), held-out 3 15 of 20 played (75%). Fresh problems have never run above tuning.
**Prediction: 11 of 15** (~73%); P(>= 13) about 25%; a stop is likelier than not.

## Result: **6 pass, 3 miss of 9 played -- STOPPED** (best possible 12 < 13)
Run runs/2026-10-19-heldout2-reserve, code 43ce1c1 pinned, 20:45-21:22Z. Projection at the stop: 10 of 15. The
prediction (11 of 15, P(13) ~25%) was right that the bar would not be met; 6 of 9 played is ~67%, at the low end of
the day's 70-80% band. Only SCORE/STOP lines read; nothing fixed from it.
