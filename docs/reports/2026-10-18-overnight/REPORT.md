# Overnight 2026-10-18 — morning report

Session 00:30–06:45 Chicago. Gemma ran only through GPU custody (four leases); after every lease the card's other tenant was back on local
with its model resident (checked each time). Zero transport retries all night. Everything is committed and
pushed on `main` (npc-minds). Detail per run: `R10-*`, `R11-*`, `R12-*`, `HO-*` beside this file.

## 1. Scoreboards (every run pre-registered; prediction vs result)

| run | what | prediction (by attempt 4) | result by 1 / 2 / 4 | verdict |
|---|---|---|---|---|
| 10 | tuning, all 24, code as left at 00:30 | 13 / 19 (band 16–22) | **3 / 5 / 7** | dead — announced during the run |
| 11 | tuning, run 10's 17 failures, fixed code | 9 of 17 (band 7–12) | **6 / 7 / 7 of 17** | point missed, band held at floor |
| 12 | **tuning, all 24, final code (clean)** | 14 (band 11–17) | **9 / 12 / 14** | held exactly |
| HO | **held-out, all 24, once, final code** | 13 (band 9–17); D4 bar not met | **9 / 10 / 13** | held exactly |

Context: prose screen on tuning 18 / 20 / 22; run 9 (yesterday, before the seven late changes) 20 / 22 / 24.
Engine refused where prose accepted (tuning, run 12): **0** (D4 allows 2). **D4's solve bar (≥ 20/24 held-out) is
not met: 13.** Prose on the 11 held-out failures: **19 of 22 runs solved** (2 runs each).

## 2. What changed and why (all generic, test-first, each from a TUNING failure)

The night's one big finding: **the closing review was judging a snapshot it had been blinded to.** Yesterday's two
sound changes — judged goals settled only by a whole-result review (a5d8f96) and the review never seeing the judged
value (b2a636e) — combined so that wherever the value *was* the outcome (a window's opening, a fire's burning), the
review saw nothing that said anything had happened, and cited an incidental sentence. Run 10 fell to 7/24.

| fix | commit | from | what |
|---|---|---|---|
| A | 6e80103 | 652 (and 10 more) | the review's records end with the steps' **rulings** on the withheld values — direction and tier, never a reading, a sum, or Gemma's words |
| B | 6e5ff80 | 1402 | withholding follows a cut piece's origin (the review cited "piece 1 … upright support 0") |
| C | 691ee19 | 630 | a thing at hand put in **by hand** is held while it reaches in (the corer went wholly into the apple, out of reach) |
| D | 6dd0f80 | 359 | "X at the scene" holds when X is held (the cat, down in a backpack, in your hands) |
| F | f8f3c9f | 1850 | a thing with no declared length can still be cut |
| majority | 229451b | 1633 | the review is settled by the majority of up to three blind answers (same records drew achieved 3/8, confirm 1/3) — replaces review AND confirmation |
| L7 | 0a86e47 | 1226, 1627 | lesson: a name never states a condition an act can change ("the rusty pruning shears", "the intended fire") — audit line |
| L8 | 9e575d6 | 1376, 1180, 1827 | lesson + validator `goal-exact-min` (warn): no aim to bring a value down to exactly 0 — L6's mirror |
| L9 | f0a2b68 | 1850 | lesson: anything that could reach or span declares a length (the stakes reached 0 cm) — audit line |

How fixes were checked before spending GPU: `$OWN_RAW/npc-minds-runners/rereview.mts` replays a recorded
attempt exactly (Gemma's and the step referee's recorded replies, zero divergence) on new code and sends only the
closing review to the live referee. It predicted run 11 to within two problems. 429 (the known false pass) stayed
failed in every replay and every live run.

## 3. Held-out failures, diagnosed (not fixed — HO-RESULTS.md)

| cause | problems | prose (2 runs) |
|---|---|---|
| **tier anchoring** — the review reads one "minor"/"moderate" ruling as short of a high threshold | 2094, 1576, 457, 1836, 1901 | 10/10 |
| exact-minimum aim (L8) | 1756, 1766 | 3/4 |
| state in a name (L7) | 1644 | 2/2 |
| method in the goal (L3) | 1613 | 1/2 |
| aim that is knowledge ("condition assessed") | 866 | 2/2 |
| no consequence ruled on the decisive arrangement | 526 | 1/2 |

**The honest reading:** the remaining gap is the engine's judgement of judged goals, not the problems and not
Gemma. Fix A gave the review back its evidence, but its evidence is now the step referee's tier word, and the
review treats a tier as a measure. Yesterday the engine was more lenient than prose (summed credits, 429); tonight
it is stricter. 22 of the 24 held-out goals are judged values, so this decides most of the score.

## 4. Worlds that need re-authoring (your ChatGPT paste; cite lesson ids only)

- **Tuning:** 1376, 1180, 1253, 1633, 1827, 1890, 1641 (L8 — all trip `goal-exact-min`; 1890 solved anyway);
  1226, 1627, 1180 (L7 names: "rusty", "intended fire", "dripping faucet");
  1850 (L9: stake lengths); 1583, 1827 (L7 family: "the small aphids", "the accumulated snow" stay listed as items);
  1641 (D4 below — or L-new if you choose the authoring route).
- **Held-out (do not re-author before a fresh held-out draw is decided — D6):** 1756, 1766 (L8), 1644 (L7),
  1613 (L3).
- `npm run check-worlds` now shows 7 tuning and 2 held-out worlds tripping L8.

## 5. Decisions for you

**D1 — What should the closing review see?** (decides most of the held-out gap) — **MEASURED the next morning, see
JUDGE-AGREEMENT.md: agreement with the prose referee on 81 tuning attempts was tier 54%, (b) 59%, acts 70%
(prose vs itself 93%). Recommendation changed to (c)-done-safely: the review sees the steps that happened, and Gemma's
own observation withholds judged readings so its words carry none.**
- a) Keep tonight's rulings line (direction + tier). Accept the strictness; fix through authoring.
- b) **Rulings line without the tier word** (just "step 4 raised the window's opening"), so a single ruling is
  evidence that something happened, not a measure of how much. *(my recommendation: smallest change aimed at the
  measured cause; replays can test it on tonight's logs with no GPU)*
- c) Also show the act words the referee cited for each ruling (Gemma's prose, which can quote numbers — reverses
  part of b2a636e).
- d) Go back to step credits meeting judged goals (run 9's regime; known false pass 429).

**D2 — Keep the majority-of-three review?**
- a) **Keep** *(recommended: symmetric, and it never opened a false pass on 429)*
- b) Back to review + one confirmation (stricter; a 50/50 plan passes 25%).

**D3 — Re-author the listed tuning worlds under L7/L8/L9?**
- a) **Yes, the tuning list in §4 now** *(recommended)*; b) only the L8 seven; c) none — measure as is.

**D4 — 1641's "nowhere to walk" (car in a ditch 60 cm beyond reach; walking there moves nothing)?**
- a) Engine: let the person move to a place the world marks walkable (a schema field; places stay beyond reach otherwise).
- b) **Authoring lesson only: distance is for what walking cannot close** *(recommended for now — one world needs it)*
- c) Leave it.

**D5 — "Stand on X to raise reach" (359's step stool)?**
- a) Build it (a step-up adds the thing's height to reach); b) **not yet — no failure depended on it tonight** *(recommended)*

**D6 — Held-out from here?** Tonight's held-out run is spent: any change made because of it (D1 especially) is
tuned on it.
- a) **Draw a fresh held-out set (new seed) before the next held-out score** *(recommended — DESIGN §4's rule)*
- b) Re-use this set once more after D1, and say so in the report.

## 6. Step back (one line, as asked)

Tonight's number moved from 7 to 14 on tuning and landed at 13 held-out, but the prose loop still solves the held-out
failures; the question worth Derek's morning is D1 (what a judged goal's review is allowed to see), not more
iterations on these 48 worlds.


---

## 7. Daytime addendum (2026-10-18, Derek away; Gemma via GPU custody on the same terms)

Derek's morning choices: build one judge one view, including withholding judged readings from Gemma's own view;
run Gemma today; reuse held-out once (tuned-on). Revised definition of perfect: **solved, and the prose referee
accepts the solving attempt** (the engine judges like prose and loses only what prose loses).

**What changed (each measured offline first on 87 recorded TUNING attempts against the prose referee; prose agrees
with itself 93%):**

| change | commit | agreement with prose |
|---|---|---|
| overnight final (rulings with tier words) | 6e80103 | 54% |
| review sees the steps that happened; nobody sees judged readings | 40cd326 | 70% |
| review asks the prose referee's own question and standard | 18ca9ec | 74% (false passes 24 → 13 of 162) |
| review sees measurements, not authored condition scores | 3a3988b | 78% |
| no tier = smallest declared tier, not a refusal | 431c458 | (live fix: 1627) |

**Live tuning runs:**

| run | what | raw by 4 | prose-agreed |
|---|---|---|---|
| 13 | run 12's 10 failures, 40cd326 | 6 of 10 | 6 of 6 solves sound |
| 14 | clean 24, 18ca9ec | 17 | 13–14 (3 false passes) |
| 15 | run 14's 7 losses + 3 false passes, 3a3988b | 3 of 10 | 3 of 3 sound |
| **16** | **clean 24, 431c458 (final)** | **17** | **15** |

Remaining tuning gaps (run 16): Derek — 1641 (walking), 1850 (stake lengths); engine agrees with prose that Gemma's
plan fails — 429, 1402, 1804 (NPC plan search, not the judge); marginal — 1226, 1633; per-step feasibility leniency
of the STEP referee — false passes 1259, 359. New open decision **D7**: a fit check on insert (a place entered through
an opening of declared width; the problem's "too narrow" made a measurement) — schema + authoring lesson.

**Held-out, second and last play (TUNED-ON, HO2-RESULTS.md): 16 / 20 / 21 raw; 17 / 24 solved-and-prose-agreed**
(first play, overnight code: 13 raw). Four solves are false passes by the prose referee, all one class — the step
referee accepted a step the problem's own constraint or an item's plain size rules out (epoxy on a wet roof, a
wrapper as a rigid joint, a spade in a pot, the too-weak kite string). The raw count crosses D4's 20, but tuned-on and
with 4 false passes it is **not met** honestly. The set is retired; the next held-out score needs a fresh draw.

**What would move the number next (decisions for Derek):**
- **D7 — false passes.** Every false pass of the day (tuning 1259, 359, 1890, 915; held-out 1766, 1940, 2098, 779)
  is a step the problem's own words rule out, accepted and then passed by the review. **Correction to my first
  draft:** the step referee already has the prose standard's failure clause word for word ("breaks a constraint
  stated in the problem"), so re-wording it is not the fix. The likelier cause is selection: a review that wrongly
  passes ~7% of attempts offline gets up to four attempts per problem, each with a majority of three, so the solves
  that come out are enriched for its errors (4 of 21 held-out solves, 19%). Options: (a) a stricter bar for the
  deciding vote on a later attempt, or a confirmation by the prose referee's whole-attempt judgement before a solve
  counts (measured offline first); (b) a fit check on insert with declared widths (schema + authoring lesson) for the
  size cases; (c) accept and report solved-and-prose-agreed as the score. *(recommended: c now, a measured next)*
- **D3 — re-author** the tuning list (§4) plus 1627 (L5: the battery's charge as a fixed score).
- **D4 — 1641 walking**, **L9 — 1850 lengths**: unchanged.
- **D6 — draw a fresh held-out set** before quoting any held-out number again. *(recommended)*
