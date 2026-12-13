# Raw Gemma against the 27 questions, same build, 2026-11-02

Prediction: `PREDICTION-raw.md`. Raw Gemma as referee (prose, no engine; the step 5 arm E script with the model changed to `gemma-4-31B-it-turbo`, player on turbo too), the 24 stored tuning3 worlds, seeds three and four, 48 games; one blind `claude-opus-5-5` audit per verdict. (The script does not sum cost; the run was about 9 seconds a game.)

| | raw turbo (48) | raw 8-bit, step 5 (48) | 27 questions turbo (48, same seeds) | 27 questions turbo (96) |
|---|---|---|---|---|
| "Solved" verdicts | 46 | 45 | 45 | 91 |
| Upheld | 27 (59%) | 27 (60%) | 33 (73%) | 64 (70%) |
| Games ending upheld | 56% | 56% | 69% | 67% |
| Refusals | 0 | 0 | 28 (5 overturned) | 47 (5 overturned) |

Raw on the turbo build reproduces raw on the 8-bit build almost exactly (59% and 60%, 56% and 56%), so the earlier comparison was not an artefact of the build.

**Against the prediction.** Raw "solved" in 95% or more: held (96%). Upheld 50 to 68%: held (59%). Games upheld 45 to 62%: held (56%). Refuses almost nothing: held (0). The 27 questions ahead by 5 to 15 points: held (14 points on the same seeds, 11 over all 96).

**Reading.** The 27 questions are ahead by 11 to 14 points on both measures, in the same direction in all four batches of 48 (raw 60, 59; 27 questions 67, 73). Pooled, 64 of 91 against 54 of 91 upheld is a difference of about 1.6 standard errors, which is suggestive and short of conclusive. Of the "solved" verdicts, raw has 37 of 91 overturned and the 27 questions 27 of 91. Raw approves a step in about three steps and never says no, so its upheld rate is how often a rubber stamp happens to be right.

Not tested: audit repeatability (one Opus call a verdict), exploit resistance, other worlds.
