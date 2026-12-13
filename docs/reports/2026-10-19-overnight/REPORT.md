# Overnight 2026-10-18 → 19: report

Written for Derek, the morning after. Spec: `docs/OVERNIGHT-LOOP.md`. Running state: `STATE.md`. Every number below
has a committed prediction before it (R0, R1, HO3 files here).

## The headline

**Held-out 3: 15 passes, 5 misses, stopped after 20 of 21 -- below the bar.** The target was 17 of the 21 playable
worlds (90% of prose's 18); after the 5th miss the best possible was 16, so the run stopped (Derek's rule). That is
**about 83-89% of prose** (15 or at most 16 of prose's 18), up from held-out 2's stop at 3 of 7 (~43%), and one or two
problems short of the line. The prediction was 16 of 21 with P(17) ~40%; it landed one under.

What that says: on fresh problems the engine now runs close to the tune-on rate (tuning2 ~88% of prose), instead of
far below it as held-out 2 did. The remaining gap is not one thing; on the tune-on pool it is the whole-attempt check
vetoing solves the reviews accepted (2084, 1887), a world-authoring class (water that is not an item: 541, 2104), and
run-to-run variance large enough to flip a problem between runs (1821, 1825). Held-out 3's own misses are not read.

## What the night did

1. **Authored two new sets** with GPT-6.1 Sol Max through ChatGPT (all 72 worlds valid on the first call), audited by
   the audit chair, and re-authored by lesson id for the three rounds the spec allows.
   - tuning2: 43 of 48 playable; **excluded 1052 1493 1961 351 843** (still failing; never hand-fixed).
   - heldout3: 21 of 24 playable; 3 not played (ids in `docs/world-audits.md`; prose solved all 3).
   - L7/L12 survived all three rounds on 4 of tuning2's 5 excluded worlds: the lesson text is not reaching the
     author for those problems. For you, not tonight.
2. **Prose baselines** (DeepInfra Gemma, 2 tries): tuning2 44 of 48, heldout3 21 of 24 (18 of the 21 playable).
3. **Baseline play of the tune-on pool (R0):** held-out-2 seven 5 of 7; tuning2 35 of 43 (30 of 38 + the 5 late
   worlds 5 of 5) -- about 88% of prose on tuning2.
4. **Diagnosed every miss** (`DIAGNOSES.md`) into world (a), engine/judge (b), Gemma's plan (c).
5. **Six fixes, all generic, all test-first, each replayed offline on the recorded attempt that exposed it:**

| fix | commit | problems | measured in R1 |
|---|---|---|---|
| tuning2 was refused by the held-out sign-off gate | 06d92e5 | all of tuning2 | (gate) |
| a thing carried on the named held tool is left at a beyond-reach place | b1eb4fd | 2084 | goal now holds; the whole-attempt check vetoes |
| X onto the thing resting on X is a swap, not would-loop | b50b116 | 1037, 1259, 1804 | 1037 **passes** (the prose plan now runs) |
| multi-target attach reports all it moved -- no join loop | d1faf37 | 1204 (a 25-min 100%-CPU hang) | 1204 **passes** |
| a held tool laid to reach a place, onto a thing in it, stays in hand | 536703f | 1887 | goal holds in all 4 attempts; check vetoes |
| a material's pieces tied to one of themselves form a chain | 6b36722 | 2168, 1850, 1804, 1821, 915 | chain forms; the shelter is judged not achieved |

6. **R1:** failures 4 of 10 (predicted 3): two passes are fixes (1204, 1037), two are variance (541, 1870).
   Regression 6 of 8 (predicted 7): both losses checked step by step and not caused by a fix -- no revert.
7. **Held-out 3, once,** on the final code (b8d91ee). Nothing fixed from it.

## Diagnoses by class (tune-on pool, 12 misses)

- **(b) engine -- fixed tonight:** 2084, 1037, 1204, 1887, 2168 (five mechanisms above).
- **(b) judge -- open:** the **whole-attempt check** is now the binding constraint on 2084 and 1887: the goal holds and
  the reviews say achieved, and the check votes the plan would not work. Prose split 1/2 on both, so the check may be
  right. A question for you, not something to tune at night.
- **(a) world:** 541 and 2104 -- **the water is not an item** (only a bottle's seal / an implied source), so pouring is
  flavour and every later use of "the water" fails. **Proposed lesson L14** (a substance the problem has the person pour
  or apply is its own item, inside its container), **not added**: a new lesson changes the ledger hash, which makes every
  audit stale and the play gate refuses every world, held-out 3 included. Needs a validator/audit line and a re-audit.
- **(c) Gemma's plan, prose fails too:** 422, 1870, 1363, 865 (1870 passed in R1 by variance).
- **Variance is large:** 1821 went miss / pass / miss on the same engine; 1825 miss then pass.

## Parked for you

- **Push:** nothing pushed. npc-minds is many commits ahead of 85c413c; run-dmcp bfdef6d and the three pointer commits
  (from before tonight) are still local.
- **L14** (above) and the whole-attempt-check question.
- **L7/L12 not reaching the author** on 4 of 5 excluded tuning2 worlds.
- **The 3 unplayed heldout3 worlds** and the 5 excluded tuning2 worlds: owner rulings or another authoring pass.
- `propOne` has the same moved-list shape as the 1204 hang (`moved: [target.id]`); no run reached it.
- A per-problem wall-clock watchdog in `runmiss.sh` would turn any future hang into a quick miss.
- Exposure log: one heldout3 goal entity name printed by an import warning (22:35); ChatGPT auto-titled the held-out
  re-author chats in the sidebar (a few words each). No problem text, world, quote or run log of held-out 3 was read;
  of the final run only its SCORE/STOP lines.
- Process lesson: plays run from the main checkout, so a fix committed mid-run reached R0b's later problems (noted in
  R0-PREDICTION.md). From then on fixes went to a worktree branch and merged between runs.
