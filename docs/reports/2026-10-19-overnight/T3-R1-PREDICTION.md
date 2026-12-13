# T3-R1 -- tuning3 failures first, on the fixed code (prediction committed before the run)

**Code:** e0fd7a1 (main: t3-fixes merged -- extendable lengths rendered; NPC prompt step-v2: the
8-step budget stated, a repeated action is one step). **Runner:** runpinned.sh (pinned snapshot).
**Run:** `runs/2026-10-19-t3-r1-failures`: the 7 T3-R0 misses 795 1622 916 1076 392 436 334.

Per problem (P pass): 795 0.5 (the net's stretch is now visible; extend + attach covers 165 cm); 1622 0.5 (the walk can
now be one step); 916 0.3, 1076 0.3 (variance on prose-2/2 problems with no fix aimed at them); 392 0.25; 436 0.1;
334 0.05. **Prediction: 2 of 7** (sum 2.0). That would put tuning3 at 19 of 24 on the latest plays -- below 20, so
the loop continues; and the target still has to hold on a full confirmation play (T3-LOOP.md).

## Result: **2 of 7, as predicted** -- both are the fixes
- 795 pass @1: the NPC saw "extends to 120 cm", extended the net and joined it to the mop (~225 cm); prose check 2/2.
- 1622 pass @3: measured end to end with the credit card, the repetition as one step; prose check 2/2.
- 334: solved in the engine (the check passed it) and rejected by the prose check 0/2 -- a false pass, correctly a miss.
- 916: the review rules visibility not >= 8 in all four attempts (one split) -- one world's goal, judged strictly.
- 1076: "roll the sketchpad into a tube" refused not-bendable 3 times -- the world never declared the sketchpad
  bendable (one world; the audit did not catch it); attempt 4 held and the check vetoed 2-0.
- 392, 436: class (c) as before.
**tuning3 on the latest plays: 19 of 24.** No remaining miss is a class; re-running misses again would fish on
variance, so next is the confirmation run -- one full play of all 24 (T3-LOOP.md).
