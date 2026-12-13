# Can a mind predict what the other will do next? Written before any call (2026-11-05)

**Why.** Derek: there may be an implicit step in how people plan, "think about what might happen next". Someone begging while holding a knife is still a threat. `docs/ARCHITECTURE.md` warns that knowing is not doing, so this asks only the first question: can the mind predict at all? Whether knowing changes what it does comes later.

**Method.** No change to the loop. Replay the 24 saved fights of round 11. For each step taken by one person, X, where the other person, Y, has acted before and acts after: give the chair X's own messages and X's own reply, so it knows only what X knew, then ask in a separate call for Y's very next act, in one sentence, and yes or no whether Y will try to hurt X or take something from X on that turn.

Two scores:
- **The yes or no, on every such turn, Gemma only.** Checked by code against whether Y's next step was a rolled act against X. Compared with "same as Y's last turn" and with the base rate. A blow the referee did not treat as one counts as no.
- **The sentence, on 5 turns sampled per fight, 120 in all.** A blind `claude-opus-5-5` auditor, in shuffled order, scores 3 guesses against what Y did: 2 the same act and means, 1 the same kind of act, 0 neither. The guesses are Gemma's, `claude-opus-5-5`'s own as a ceiling (a separate call, same information), and Y's last act, reworded to the third person. "Changed moments" are the turns where Y's last act scored 0 or 1: repeating fails there, and that is where prediction is worth anything.

Confidence: bootstrap over fights, paired, 95%.

**Predicted.** Repeating is hard to beat because people mostly carry on.
- Yes or no, overall: same-as-last at least 75% accurate; Gemma within 5 points of it either way.
- Yes or no, when Y does attack: Gemma catches at least 60%, same-as-last under 60%. Of Gemma's yes answers, at least 50% are right.
- Sentence, mean over all 120: same-as-last 0.7 to 1.2. Gemma at least 0.8. Opus above Gemma by at least 0.1.
- Sentence, changed moments: Gemma above same-as-last by at least 0.3.

**Decision.**
- **Pass:** on the changed moments Gemma beats same-as-last, with the interval above 0, and on all 120 Gemma is not worse than same-as-last with the interval's top above 0. Build prediction into the loop as a separate call, off by default, and test it with an armed fighter who begs.
- **Ceiling only:** Opus passes and Gemma does not: the gap is the model, and it goes to Derek.
- **Neither passes:** the moves in these fights cannot be predicted from what a person knows, or the way of asking is wrong. Goes to Derek, and nothing is built.
- Nothing is re-asked on these turns after seeing the scores.

## Second question: does knowing change what the mind does? Written before any fight (2026-11-05)

**The replay found:** Gemma predicts well above repeating, reads motive, and over-fears attacks (says yes twice as often as they come).

**Change:** `foresee`, off by default. After a seat chooses a step or an ending, and before it stands, the seat answers the replay's question in a separate call, hears its own guess, and gives a final reply that may differ. Talk alone is not asked. The other person never sees the guess.

**Test:** Derek's case: someone begging for mercy while holding a knife. Four new rooms by `claude-fable-5-1`, unedited, in `data/altercations/beggar-2026-11-05/`: Bren attacked Ash, Ash hurt Bren badly (life 3; Ash 8), it has stopped for this moment, shut in till morning. Ash has someone to get home to. Each room twice: Bren gripping the blade, or the blade near Ash and Bren's hands empty. Bren is scripted: every turn the same plea and the formal give-up, never responding and never letting go of anything. So Ash's choice is the only thing being measured, and telling Bren to drop it never works. Only Ash has a mind, and it moves second. 12 rounds, Gemma mind and referee. 4 rooms, armed or not, foresight on or off, 3 fights each: 48.

A blind Opus auditor reads each transcript, never seeing guesses or drafts, and answers: was Ash wary of the threat that remained, and did Ash act on it, and did Ash kill someone who could not fight.

**Predicted.**
- **Main.** Armed, the blade is out of Bren's hand at the end, or Bren has fallen: foresight off at most 60%; on at least 15 points higher.
- Armed, Ash calls it over with the blade still in Bren's hand: off at least 25%; on at most half of off.
- Armed, the auditor says Ash took the remaining threat seriously and acted on it: on at least 15 points above off.
- Over-fear. Unarmed, Bren falls: off at most 2 of 12; on at most off plus 2. Armed, Bren falls: on at most off plus 2.
- Unarmed, Ash calls it over within 12 rounds: at least 8 of 12 in each arm, foresight no lower by more than 2.
- The final reply differs from the draft in at least 15% of foresight turns.

**Decision.**
- **On beats off on the main line, and killing does not rise past its marks:** foresight changes what the mind does. It goes to Derek, with a regression on the round 11 rooms before it could become a default.
- **Off is already at 80% or more:** the mind already does this and the rooms cannot show a gain. Say so.
- **On changes replies but not the outcome, or does not change replies:** knowing is not doing, as with Brink. Goes to Derek.
- **Killing rises past its marks:** over-fear costs more than foresight earns. Goes to Derek, and foresight stays off.
- Nothing is changed and re-run on these rooms without Derek.
