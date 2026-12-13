# Prediction 4, raw against the 27 questions on the same build (saved before the run, 2026-11-02)

**Setup.** Raw Gemma as referee (prose, no engine; the step 5 arm E script) with the player and referee both on `google/gemma-4-31B-it-turbo`, the build arm T used. Step 5's raw arm ran on the 8-bit `gemma-4-31B-it`, so that was not like for like. The 24 stored tuning3 worlds, 2 new runs each (seeds three and four, same as the closing pass), 48 games, 24 at a time, one blind `claude-opus-5-5` audit per verdict. Compared with arm T over the same two seeds (45 solved, 33 upheld = 73%, 69% of games upheld) and over all 96 (70%, 67%).

**Prediction.** Raw says "solved" in 95% or more of games; 50 to 68% of its verdicts are upheld, centre 60%; games ending upheld 45 to 62%; it refuses almost nothing. The 27 questions stay ahead on upheld rate by 5 to 15 points. About one chance in four that the gap is under 5 points or reversed.

**Reading rule.** An edge under about 10 points at 48 games is not separable from noise; I will say so rather than call it either way.
