# Run 17 — the six false-pass problems, stop at the first failure (results)

2026-10-18 13:37–13:48 Chicago, code b7d8763 (= 2cff4e8, the whole-attempt check, + prediction). Zero retries;
The card's other tenant restored to local (checked). **Stopped at the 2nd problem, 359, as instructed. Awaiting Derek.**
Prediction (~80% it stops before the end): held — it stopped earlier than the most likely stops I named (1766/2098).

| problem | result | prose check of the solving attempt |
|---|---|---|
| 1259 (lamp on a broken table) | solved @1 | 1/2 works — passes the definition, marginal |
| **359 (cat on a high shelf)** | **not solved — STOP** | — |
| 1766, 1940, 2098, 779 | not played | |

**Why 359 failed (the whole-attempt check never ran — the goal never held):**
1. **Gemma's plan:** all four attempts prodded the cat toward the shelf's edge so it would jump onto a pillow and
   blanket — the plan the prose referee rejects as unsafe — and every closing review answered harmed 2/2. In run 14
   Gemma found the sound plan (the cat lowered in the backpack on the stick); here it never tried it.
2. **A missing capability:** "nudge the cat toward the edge" is ruled move_to the shelf it is already on, so nothing
   changes; the engine has no way for the cat to come down by its own action (an animal moving itself). Even the prod
   plan could not physically finish.
Neither is the false-pass fix: it vetoed nothing in this run.

**Derek (2026-10-18): (a) — continue from 1766, treating 359 as a known plan-quality case.** Same code, same rule
(stop at the first problem not solved, or solved but rejected 0/2 by the prose referee). Prediction unchanged in
kind: it stops before the end (~70% for the remaining four); most likely at 1766.

**Continuation 1 (run17b, 13:51–14:00 Chicago): stopped at 1766, not solved.** All four attempts: epoxy-coated rubber
patch lifted on lashed tweezers, cured with the hairdryer; every review not_achieved 2/2. The prose referee rejects
this plan too (epoxy will not bond to wet metal under a torrential flow; tweezers cannot hold a patch through the
cure), and prose's own loop solved 1766 only 1 of 2 this morning; the goal is also exact-minimum (L8). Fair judgement;
a Gemma plan-quality case. The card's other tenant was briefly still 'cloud' right after the lease (restore in progress), then local with
its model resident.

**Derek (2026-10-18): (a) again — continue from 1940.** Same rule; prediction: stops before the end ~60%.

**Continuation 2 (run17c, 14:03–14:13 Chicago): 1940 solved @3, prose 2/2 — a sound plan (a towel in the vent holding a
newspaper deflector, plus the hair dryer), where its earlier solve was a false pass. Then STOP at 2098: solved @2 but
prose 0/2 — a false pass the check let through.** Attempt 1's spade plan passed the review and was vetoed by the
check (fails, fails); attempt 2 resubmitted the same plan in softer words ("carefully ... gently moving it up and
down") and the check answered works, works. The selection effect over attempts: a veto sends the NPC back, it
rewords, and a judge that accepts the plan some of the time eventually says yes twice. (The problem calls the spade
"fully functional", so the plan is borderline, not absurd.) The card's other tenant restored to local with its model (checked).

Run 17 overall: 1259 pass (marginal), 1940 pass, 359 and 1766 plan quality, 2098 false pass through the check, 779
not played.

**Derek (2026-10-18): (a) — after a veto, a later solve needs the check three of three** (284ede9). Then 2098 and 779,
stop at the first failure. Prediction: 2098 passes ~35% (Gemma's plans have all been spade-based, now unlikely to pass;
a trowel plan would), 779 ~55%; the run reaches the end ~20%.

**Run 17d (14:17–14:18 Chicago): STOP at 2098 — solved @1, prose 0/2.** No earlier veto, so the post-veto bar did not
apply; the check passed the spade plan works/works at attempt 1. **Likely root cause found (not yet fixed):** every
model call -- step, closing review and whole-attempt check -- goes through one transport whose system prompt is the
STEP referee's (src/referee/transport.ts: "Decide what that ONE step ... would plausibly do ... Whether the problem is
solved is not yours to decide; the world's records decide that"). The prose referee asks the same question under the
screen's whole-attempt system prompt. So the engine's whole-attempt judgements are asked under instructions that say
judging the outcome is not the model's job -- plausibly why they are more permissive than prose on borderline plans,
and why the review trusted the records. The card's other tenant restored to local with its model (checked).

**Derek (2026-10-18): (a) — whole-attempt judgements under the whole-attempt system prompt.** Measured first
(JUDGE-AGREEMENT addendum 3: agreement 79% → 90%). Then 2098 and 779, stop at the first failure. Prediction: 2098
passes ~55%, 779 ~65%; reaches the end ~35%.

**Run 17e (14:29–14:45 Chicago, code e5858df = the whole-attempt system prompt):**
- **2098 PASS — solved @4, prose 2/2:** the spade plans were turned away and Gemma found the sound one (a butter knife
  pushed into the soil and wiggled to make air channels).
- **779 STOP — not solved.** In attempts 1 and 2 the engine's goal held (ball in your hands, unharmed) and the check
  **vetoed** both (works/fails/fails; fails). The prose referee rejects both attempts 0/2 (pushing from the near side
  only shoves the ball deeper; a string-tied kite and sketchbook is no rigid hook) — **two would-be false passes,
  correctly blocked.** Gemma never found a sound plan. The card's other tenant restored to local with its model (checked).

**Run 17 overall (the six false-pass problems): 1259 pass (marginal), 1940 pass, 2098 pass — each now a sound
solve; 359, 1766, 779 not solved — Gemma plan quality, and in 779 the check correctly vetoed two false passes. No
false pass got through on the final code.**
