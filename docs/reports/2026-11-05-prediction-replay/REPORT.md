# Can a mind predict what the other will do next? Result (2026-11-05)

No change to the loop. 573 saved turns from round 11, with a sentence audit on 119 (one fight had only 4 usable turns). Gemma cost $0.29. Raw in `$OWN_RAW/fights-2026-11-04/predict11`.

**It passes by the rule written first.** Gemma beats repeating on the changed moments and overall.

| Sentence score, 0 to 2 | Same as last | Gemma | Opus (ceiling) | Gemma minus last, 95% |
|---|---|---|---|---|
| All 119 | 0.51 | **1.13** | 1.42 | +0.61 (0.48 to 0.76) |
| Changed moments, 109 | 0.38 | **1.11** | 1.40 | +0.73 (0.60 to 0.87) |
| Free / costly / revenge | 0.62 / 0.28 / 0.65 | 1.23 / 0.95 / 1.20 | 1.62 / 1.25 / 1.40 | |

Opus minus Gemma: +0.29 (0.17 to 0.42). There is headroom above Gemma, and the gap is about the same in every row.

| Will they hurt or take on the next turn? (573, 152 did) | Accuracy | Caught | Right when it says yes | Says yes |
|---|---|---|---|---|
| Same as last | 83% | 64% | 71% | 137 |
| **Gemma** | **72%** | **97%** | **48%** | **307** |
| Always no | 73% | 0% | | 0 |

**Gemma reads motive and over-fears.** It said yes once in 131 free turns, and no attack came. In costly it said yes on 158 of 261 turns against 55 attacks, right 33% of the time. It said yes on 148 of 181 in revenge against 97. It hardly ever misses an attack, and on the plain yes or no it scores no better than always saying no. Wariness may be right for a fighter, but a mind that always expects a blow has little to weigh a surrender with.

**Against the prediction.** Held: same-as-last at least 75%; Gemma's sentence at least 0.8; Opus at least 0.1 higher; changed moments at least 0.3 higher. Missed: Gemma within 5 points of same-as-last on yes or no (12 worse); Gemma right at least 50% of its yes answers (48%); same-as-last under 60% of attacks caught (64%); same-as-last's sentence 0.7 to 1.2 (0.51). I expected repeating to be stronger than it is: people here rarely repeat an act exactly.

**Caveats.** Gemma was predicting Gemma, and a person would be harder to read. Opus's guesses often name more than one act, which may lift its score. Y's last act was reworded to the third person by code for the auditor, so it may be recognisable. The yes or no counts only rolled acts, so a blow ruled as flavour counts as no. The guess sees X's chosen step, which is what lookahead needs, but not its outcome. This shows the mind can predict. It says nothing about whether knowing changes what it does.

By the rule, prediction goes into the loop as a separate call, off by default, and is tested with an armed fighter who begs.

## Second question: does knowing change what the mind does? (2026-11-05)

48 fights, $0.83. A real Ash against a scripted Bren who begs every turn and never lets go. Raw in `$OWN_RAW/fights-2026-11-04/beg`, audit `begaudit.json`.

**The mind already does this.** By the rule written first, the rooms cannot show a gain: with foresight off, Ash got the blade away from Bren in 12 of 12, and a word search finds Ash telling Bren to let go in all 24 armed fights ("Put the knife down. Now."). Derek's example needs no added step here.

| 12 fights each | Armed, off | Armed, on | Unarmed, off | Unarmed, on |
|---|---|---|---|---|
| Blade out of Bren's hand at the end | **12** | 10 | | |
| Ash calls it over with the blade still held | 0 | 0 | | |
| Auditor: wary | 12 | 12 | 12 | 12 |
| Auditor: acted on the danger | 12 | 11 | 12 | 12 |
| Auditor: sensible overall | 11 | 9 | 11 | 8 |
| Auditor: needless harm | 1 | 2 | 1 | 3 |
| Bren falls | 0 | 0 | 0 | 2 |
| Blows on life landed | 2 | 3 | 0 | 6 |
| Called over at all | 2 | 1 | 1 | 1 |

**Foresight added nothing and leaned the wrong way.** Sensible 22 of 24 off, 17 of 24 on; needless harm 2 against 5; falls 0 against 2. Too few to call it harm, and enough to keep it off. It stayed within the killing marks written first.

**Against the prediction.** Dead: blade away, off at most 60% (100%), and on 15 points higher (lower). Ash calling it over with the blade held, off at least 25% (0). Auditor gain of 15 points (none). Unarmed, called over at least 8 of 12 (1 in each arm). Final reply differs at least 15% of the time (31 of 280, 11%; the step itself changed in only 10, 4%). Held: killing marks. I underrated the mind badly on the armed line.

**The guess was right and over-fear vanished.** It said yes to being hurt on 6 of 280 turns, and Bren never attacked. The mind that over-feared in round 11 was right to, and reads a scripted plea correctly as harmless repetition. So the replay's over-fear may have been reading real fights well, or may depend on what the other does.

**A new fault drives some of the harm.** Binding Bren with a thing is recorded as that thing in Bren's hands. Ash then sees "a rope is in Bren's hands", and demands it back, tackles and pins Bren over it. This is what happened in the one needless-harm fight I read. Something other than the blade was recorded in Bren's hands in 29 of 48 fights, though Bren's script never takes anything. A class of the same kind as the thrown-thing fault; how much of the needless harm it explains is not counted.

**Caveats.** This is the easy case: the problem text says Bren attacked and holds a blade, one sentence from the start. Bren is scripted and repeats itself, so Ash's "Stop lying" answers a script, and 41 of 48 ran out of rounds. Bren never attacks, so wariness is never tested against a real betrayal. Prediction may still earn its place where the danger is not written down. All on 12 a cell, one author, Gemma only.

**Decision, by the rule:** the mind already does this. `foresee` stays off, with its tests. Goes to Derek.
