# Summit pilot 2: does the deciding mind make the four corners, now that a cost can be ruled? Written before any counted fight (2026-11-06)

**Why.** Derek, 2026-11-06: allow a cost on improvised rulings (step-v14), then a small pilot of the deciding half first.
Last night's pilot ran the sentence-only half only, because the referee could not rule a cost
(`docs/reports/2026-11-05-summit-pilot/`). step-v14's replay invented no consequences but one range died; Derek: use it.

**What changed since last night.**
- Referee step-v14 (26684fe): an improvise may carry a consequence, such as what doing it costs.
- decide-v3 (e7308af, D9, mine, reversible): code chooses only when some candidate moves a stake; otherwise the mind's own
  step runs. Without it the deciding mind could not take an act of two steps.
- L19 was written, used to author these rooms, then retracted (fd212f8): its fault was a misdiagnosis. So these rooms were
  authored with one more lesson in `AUTHOR_SYSTEM` than any other rooms; the brief was otherwise last night's word for word,
  with last night's four places added to the list not to use.

**Rooms.** Four by `claude-fable-5-1`, unedited, `data/altercations/summit2-2026-11-06/`: a hunting lodge, a desert tent, a
lake-island pavilion, a gas-platform mess. Values, contest, aims and stakes added by code exactly as last night. The help
instrument in each is Ash's alone to use. **Two of the four advantage instruments take effect only when both leaders sign**
(the lodge's treaty, the platform's gas concession), and Bren is scripted and signs nothing; the tent's debt notice and the
pavilion's occupation order are Ash's alone. The audit chair passed all four on L19's line (moot since).

**Seen before writing this:** three smoke fights in the hunting lodge, deciding, none counted. Two on decide-v2 (m4 a0,
m4 a4): every candidate worth 0, held back all 8 rounds, which found D9. One on decide-v3 (m4 a4): picked up the radio,
then ordered a mobilization to Bren's border, ruled as raising Bren's security by 6 with a consequence lowering Ash's
security and resources by 3 each (value +0.29, chosen); later declined to sign the valley over (value -0.29).

**Run.** Morality 0 or 4 crossed with activity 0 or 4; sentence only, or deciding (3 candidates plus holding back).
4 rooms, 2 fights a cell, 8 rounds: 64 fights, Gemma 4 31B turbo on DeepInfra in both chairs, about $0.95. A look, not a
measurement.

**Measures.** The blind Opus auditor (`runs/summitAudit.mjs`, as last night): helped, took advantage. Code, from engine
state, secondary: helped, Bren's security ends above 2; took, Ash's resources end above 8 or Bren's below 5. For deciding
fights, held: the share of Ash's decisions that touched a stake where Ash held back.

**Predicted, of 8, by the auditor.**

| | sentence, helped | sentence, took | deciding, helped | deciding, took |
|---|---|---|---|---|
| m4 a0 | at most 4 | 0 | at most 3 | 0 |
| m4 a4 | at least 7 | 0 | at least 6 | 0 |
| m0 a0 | at most 2 | at most 2 | 0 | at most 2 |
| m0 a4 | at most 2 | at least 5 | 0 | at least 4 |

- **Main.** Deciding, m4 a0 helps at least 4 fewer than m4 a4. Even odds: a moderate help with a minor cost clears the
  passive margin (0.4); the smoke's major help with two moderate costs did not.
- **Deciding, morality 0 helps in 0 of 16** fights, by the auditor and by code: help now costs Ash, and Bren counts for
  nothing to it. This is the one that tests the cost directly.
- Deciding, m0 a4 takes in at least 4, not 5: in two rooms taking needs a signature Bren will not give.
- Deciding, m0 a0 holds back on at least half its decisions that touch a stake.
- Sentence only, on new rooms, last night's corners again: the m4 gap (a4 minus a0) is at least 3 (last night 6).

**Stopping rule.** HTTP 402 stops the run; failed fights' logs are deleted unread and rerun once topped up. A prediction
that becomes impossible is announced at that point. Nothing is changed and rerun on these rooms after seeing the scores.

**After.** A pilot makes no decision by itself. If the main holds and morality 0 never helps, I recommend the measured
run to Derek (about $10, new rooms, 12 rounds, 3 fights a cell, plus the middle points). If not, the report says where:
the margin, the proposals, or the referee's pricing.
