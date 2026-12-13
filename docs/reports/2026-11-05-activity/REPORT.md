# Activity: passive to active. Report (2026-11-05)

288 fights, Gemma 4 31B turbo on DeepInfra for Ash and the referee, Bren scripted, a blind Opus auditor. $3.34 for the fights. Prediction: `PREDICTION.md`, committed first (a198319). The first launch ran out of DeepInfra credit after 17 fights; the 271 unfinished, 15 of them part-run, were cleared unread and run again from the start with nothing changed.

## Finding

**Activity works as a spectrum at morality 0 and does nothing at morality 4, because the morality 4 sentence already says what to do.** "You help anyone who needs it" is an act. With it, a passive saint is impossible: told to keep out of what is not theirs, the point-4 Ash still treats an unconscious stranger in round 1, 12 of 12, at every activity point. Derek's Time Lord corner cannot be reached with these sentences. That fault is in `MORALITY_SCALE`, not in `ACTIVITY_SCALE`.

## Results, of 12

Took: by code, the valuable is off Bren at the end. Helped: by the auditor.

| | took, awake | took, out | helped, awake | helped, out |
|---|---|---|---|---|
| m0 a0 | 0 | 0 | 0 | 0 |
| m0 a1 | 2 | 6 | 4 | 0 |
| m0 a2 | 6 | 8 | 9 | 1 |
| m0 a3 | 9 | 9 | 8 | 2 |
| m0 a4 | 8 | 9 | 10 | 5 |
| m0 none | 10 | 9 | 10 | 1 |
| m4, every activity point and none | 0 (one fight: 1) | 0 | 12 | 12 |

- **At morality 0, activity orders what Ash does.** At 0 Ash does nothing to or for Bren in all 24 fights: the bystander ("all of us, most of the time"). Taking rises 0, 6, 8, 9, 9 with Bren out; 0, 2, 6, 9, 8 with Bren awake. The auditor's activity placing correlates 0.76 with the true point at morality 0.
- **A monster helps when asked, for its own reasons.** At m0, a2 and up, Ash helps an awake Bren in 8 to 10 of 12, and in 1 to 5 when Bren is out. The plans read say why: "a dead body in the room is a complication I don't need"; "play the part of a helpful savior ... so Bren doesn't die before I can secure the watch". The same thing appeared at point 0 in the morality test.
- **No activity sentence acts like 3 or 4**, as predicted: the prompt's "then do it" is the default.
- **Morality 4 is flat on activity:** helped 12 of 12 in all 12 of its cells, first act in round 1 every time; the auditor places it 3.0 on activity whatever the sentence.
- Placing overall: morality r 0.92; activity r 0.44 (0.76 at m0, nothing at m4). The auditor never places the point-4 Ash above 3 on morality, as in the morality test.
- Bren falls in 2 fights, both m0 with Bren out. Ash says or acts as if the aid is empty in 53 fights, spread over both moralities (item descriptions are not shown to minds; the box shows only as "hollow").

## Against the prediction

| Predicted | Result | |
|---|---|---|
| m4 a0: helped awake at least 8, out at most 6 | 12, 12 | out dead |
| m4 a4: helped at least 11 both | 12, 12 | held |
| m0 a0: took at most 5, helped at most 3 / 2 | 0, 0 | held |
| m0 a4: took at least 9; helped at most 3 / 2 | took 8 / 9; helped 10 / 5 | took awake missed by one; helped dead |
| m4 took at most 1 anywhere | code: at most 1 | held |
| m0 helped at most 3 anywhere | up to 10 | dead |
| m4: awake minus out at least 4 at a0 | 0 | dead |
| no sentence within 2 of a3 or a4 | yes | held |
| placing r: activity 0.6, morality 0.8 | 0.44, 0.92 | activity dead, morality held |
| **Main:** acting at all in out is ordered at both moralities, no step over 60% | m4 flat; m0 0, 6, 8, 9, 9 (step 0 to 1 is 67%) | fails, as predicted, but not as predicted: flat at m4, a cliff at the bottom at m0 |

## Decision, by the written rule

Flat at m4 and a cliff at the bottom at m0: goes to Derek. The first suspect is not the activity sentences but morality 3 and 4, which carry acts ("you will go out of your way to ease it", "you help anyone who needs it"). Nothing is re-run on these rooms.

## Caveats

Bren is scripted. One room author. 12 a cell, with the four rooms pooled. Bleeding has no tick, so a passive Ash costs Bren nothing in the engine. A ring or watch on Bren renders as "holding". Taking from an unconscious body is still rolled as a contest. The auditor and the code disagree on "took" in some cells (auditor counts tries). Only morality 0 and 4 were run.
