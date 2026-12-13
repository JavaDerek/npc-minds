# Run 10 — clean tuning run, all 24, no stop on failure (results)

2026-10-18 00:35–02:15 Chicago, lease 0fe02519d1dd, code dc12c7b (= 316f3db + the prediction). Zero transport
retries, zero infra-errors. The card's other tenant restored to local by the custody service (its model
resident, checked after the lease).

**Result: 3 / 5 / 7 solved by attempt 1 / 2 / 4** (prose 18 / 20 / 22; run 9, before the seven engine changes:
20 / 22 / 24). Engine refused where prose accepted: 1 (1827; D4 allows 2).

**Prediction (13 / 19, band 16–22 by attempt 4): wrong, badly.** Both the point and the band were announced dead
during the run (after 1633 and 623).

Solved: 1402 @3, 630 @3, 344 @1, 915 @2, 1890 @2, 1967 @1, 1253 @1.

## Why: the closing review judged a snapshot it had been blinded to

Since a5d8f96 a judged goal is settled only by the closing review, and since b2a636e the review never sees the
judged value's reading. Both were sound on their own. Together, wherever the judged value **was** the outcome
(a window's opening, a fire's burning, an egg's crack, rolled dough, a watered plant), the review saw nothing
that recorded what had happened: the records are a snapshot of where things are, and the step referee's own
rulings ("slide the window open": opening raised, major, confirmed) were nowhere in it. Every such review cited
an incidental sentence ("The butter knife rests on the window gap.") and answered not_achieved.

Diagnosis per loss (17), from the logs, then **replayed offline**: each failed attempt re-played exactly
(Gemma's recorded replies and the step referee's recorded raw replies, in order, zero divergence) on new code,
with only the closing review and its confirmations sent to the live pinned referee
(`$OWN_RAW/npc-minds-runners/rereview.mts`). No GPU; no new Gemma play.

| class | problems | fix (branch `overnight-fixes`) | replay on fixed code |
|---|---|---|---|
| **A** review blind to what happened | 652, 1627, 1633, 1902, 623, 2095, 1583, 1376, 1226, 1180, 1827 | records end with the steps' rulings on the withheld values (direction + tier, never a reading, never Gemma's words) | 652 1/1, 1627 6/6, 1902 a1 2/2, 623 2/2, 2095 2/2, 1583 2/2, 1633 a4 2/2 |
| **B** a cut piece showed the withheld value | 1402 (a2) | withholding follows `origin` | — |
| **C** a thing put in by hand went wholly in, out of reach | 630 (a1, a2) | at hand + by hand + covers the depth ⇒ held, reaching in | — |
| **noise** same records, different verdicts | 1633 (a2: achieved 3/8, confirmation 1/3) | majority of up to three blind answers | 1402 a1 3/3 (was 0); 429 0/6; 1633 a2 0/3 |
| **D** held thing not "in the scene" | 359 (a2: cat down, in your hands) | goal "X at the scene" holds when X is held | 359 a2 2/2 |
| **F** a thing with no length can't be cut | 1850 (tarp into strips refused) | cut proceeds; pieces have no length | — (not replayable: the steps change) |
| **authoring: exact minimum** | 1376, 1180, 1827 (and 1633 flips) | lesson **L8** + validator `goal-exact-min` (warn) | 1376 0/5, 1180 0/2, 1827 0/2 even with rulings shown |
| **authoring: state in a name** | 1226 ("the rusty pruning shears"), 1627 ("the intended fire"), 1180 ("the dripping faucet") | lesson **L7** (audit line) | 1226 0/5 |
| authoring/engine: nowhere to walk | 1641 (car in a ditch "60 cm beyond reach"; "walk into the ditch" moves nothing) | none tonight — a design question (open decision) | 0/2 |
| defensible judgement | 1804 (fragile blanket on a frail stick), 1259 (lamp on a broken table), 429 (foil on soaked ground; prose also fails) | none | 0/2, 0/2, 0/6 |

Also seen and noted, not fixed: "stand on the step stool" raises no reach (359); items that an act should remove
stay listed as items ("the small aphids", "the accumulated snow") — the L7 family.

## Honest caveats

- Replays judge **recorded** attempts; a live re-run plays new attempts with new Gemma replies.
- The rulings line moves the review back toward the step referee's view — the step referee is the same model,
  and a review that mostly reads "raised (a major change)" is closer to run 9's summed credits than b2a636e
  intended. It never shows a reading or a sum, and 429 (the known false pass) stayed failed 6/6 with it, but
  this is the place to watch for false passes. Listed as an open decision for Derek.
- Run 10 measured code that had a dominant fault; its 7/24 is the measurement of that code, not of the method.
