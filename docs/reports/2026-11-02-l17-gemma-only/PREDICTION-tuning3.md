# Prediction 2, saved before the run (2026-11-02)

**Setup.** Same pipeline as `PREDICTION.md` (Gemma `gemma-4-31B-it-turbo` authors, audits 3 ways, plays, referees with the 27 questions; one blind `claude-opus-5-5` audit per verdict; L17 in place), on the 24 `tuning3` MacGyver problem texts, 2 seeds each, 48 runs, 24 at a time. Gemma writes its own worlds here; step 5 used the stored OpenAI-authored ones, so the comparison is imperfect: same problems, different worlds. Step 5 reference for Gemma turbo + 27 questions: 46 "solved", 31 upheld (67%), 65% of games ending upheld, 0 of 19 "not solved" overturned.

1. *Authoring.* 75% of runs (range 55 to 90) get a world that passes within 3 tries. Fewer than 50% would count against me.
2. *Verdicts.* "Solved" in 80% or more of played games.
3. *Upheld.* 55 to 70% of "solved" verdicts, centre 60%; games ending upheld 40 to 60%.
4. *Not solved.* Some overturned refusals, as in the first run: 15 to 40% of refused attempts.
5. *L17.* `goal-places-person` fires in a few authoring attempts at most; no passing world places the person.

Noise is about plus or minus 15 to 20 points.
