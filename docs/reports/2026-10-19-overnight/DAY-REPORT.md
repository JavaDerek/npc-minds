# 2026-10-19, the day after the overnight loop: report and close of the MacGyver phase

Written for Derek and for the next session. Every number here had a prediction committed before its run (the
*-PREDICTION.md files beside this one).

## The headline

**Held-out 2's never-played problems: 6 passes, 3 misses, stopped after 9 of 15** (target 13 of the 15 playable = 90%
of prose's 14; best possible after the third miss was 12). Below the bar, as predicted (11, P(13) ~25%).

Across the day, on every set, the engine sits at **about 75-80% of what plain prose solves on the same problems**:
tuning2 37 of 46 (regression), tuning3 17-19 of 24, held-out 3 15 of 20 played. Two nights ago held-out 2's first
seven came in at 3 of 7. The remaining gap is mostly not the engine (below), so this phase closes here.

## What was done, in order

1. **Pushed** everything (all five repos, engine first); standing permission "push whenever" saved.
2. **Hang guards:** join walks refuse a loop instead of spinning (tests on synthetic loops); prop reports all it
   moved; a runner watchdog kills a play whose log stops growing.
3. **Lessons:** L14 (a substance the person pours or applies is an item), L7/L12 reworded (a state is a condition
   even when it is not a defect: "hot", "inflated", "playing" -- found by reading what three rounds of survivors
   shared), L15 (every sheet, pad or cloth declares that it bends and how long it is -- worded by kind, not use).
   Each re-audited across tuning2, tuning3 and held-out 2, failures re-authored by lesson id, three rounds.
4. **Whole-attempt check study:** passes agree with prose 50 of 51; vetoes disagree 6 of 11. Kept as is (Derek).
5. **tuning3** (24 new problems): 17 -> 19 after two fixes that both worked as predicted (an unseen length stretch;
   the step budget and repeated actions in the NPC prompt) -> 17 on the full confirmation play; target 20 not met;
   Derek accepted the plateau.
6. **Regression** (tuning2 46 + held-out-2 seven): 37/46 and 5/7, exactly as predicted; every lost pass checked,
   none caused by a change.
7. **Review study:** the closing review has no one-way bias (42 stricter, 29 more lenient of 244); 916 was a world
   whose goal overstated the problem's ask -- re-authored by L3/L6, not a judge change.
8. **Guardrails:** every run plays from a pinned snapshot of the code (runpinned.sh; runmiss.sh now calls it) --
   live edits reached running measurements twice before this.
9. **The 67-problem write-up** (Claude doc, "Which everyday problems our engine solves") for an outside model's
   view; its advice was taken where it held (by-kind rules, the 9-problem player control set) and corrected where it
   would have leaked test-set specifics (hand-patching a world, tuning the judge to named problems, dropping prompts).

## Where the remaining gap is

| cause | share of misses | what fixes it |
|---|---|---|
| the player's own plan (prose struggles too) | about half | a stronger player or thinking on -- Derek's call; the 9-problem control set (PLAYER-CONTROL-SET.md) measures it |
| judge variance (same plan, different verdicts) | about a quarter | not tuning: the studies show noise both ways |
| world authoring (a property the author left out) | a few per set | lessons -- two more staged (NEXT-LESSONS.md) |
| engine mechanics | now rare | the six mechanism fixes of the last two days |

## The last test of the day: a stronger player

DeepSeek-V4-Pro matched Gemma exactly on the 8 problems it got through before DeepInfra rate-limited it. Kimi-K3, run
side by side with Gemma on the five tuning3 problems Gemma had missed (same worlds, code and night), solved **5 of 5**
to Gemma's **2 of 5**. The remaining gap is substantially the player. STRONG-PLAYER-PREDICTION.md has the table.

## Parked for the next session

- **NEXT-LESSONS.md:** L15 + wire (held-out-2 399), L3's audit line tightened (tuning3 916) -- land together, then
  re-audit every set.
- **The direction question** (raised at close): call the MacGyver phase done and take the engine into a game (The
  Prisoner or Brink) where state, rules and shared worlds are the point; optionally first run the player control set
  with thinking on or a stronger player.
- Exposure log for held-out 2: five unplayed worlds seen via a pasted re-author reply (docs/audit/SIGNOFF.md).
