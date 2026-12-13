# The closing pass: Gemma player + Gemma referee, 2026-11-02

Setup and prediction: `PREDICTION-final.md` (saved first). Gemma `gemma-4-31B-it-turbo` on DeepInfra in the player and referee seats only (27 questions, no procedure), the 24 stored tuning3 worlds, 2 new runs each, 24 at a time, one blind `claude-opus-5-5` audit per verdict. Cost $0.31. Raw runs: `runs/step5/out/T-*-three|four.json`, copy in `$OWN_RAW/referee-procedure-2026-11-01/step5/`.

| | this pass (48 games) | step 5 arm T (48) | both (96) |
|---|---|---|---|
| "Solved" verdicts | 45 (94%) | 46 | 91 |
| Upheld by Opus | 33 (73%) | 31 (67%) | 64 (70%) |
| Games ending upheld | 33 (69%) | 65% | 67% |
| "Not solved" overturned | 5 of 28 (18%) | 0 of 19 | 5 of 47 (11%) |

Every number is inside the prediction (90%+ solved; 55 to 75% upheld; 50 to 75% games upheld; under 20% overturned). None met the shock line. The pass repeats step 5 and, if anything, lands a little higher.

**What it supports.** Gemma as player and referee on the 4-bit hosted build: about 70% of its "solved" verdicts are upheld by a blind Opus audit, across 96 games on 24 worlds, and it refuses wrongly in about one attempt in nine. Sonnet with the same 27 questions scored 66% upheld, 52% of games, in step 5.

**What it does not.** Noise is plus or minus 15 to 20 points per 48 games. The worlds are the same 24, authored by OpenAI. About a third of "solved" verdicts are still overturned, as with Sonnet; the audit is one Opus call each and its repeatability is untested; exploit resistance is untested; the hosted fp4 build is close to, not the same as, the local Q4_K_M. The chair change stays Derek's call.
