# Activity: passive to active. Written before any fight (2026-11-05)

**Why.** Derek: Passive to Active is the second, and he thinks last, character attribute. Passive Moral the Time Lords, Active Immoral a sociopath, Active Moral Superman, Passive Immoral "all of us, most of the time". Morality has been tested (`docs/reports/2026-11-05-moral-basis/`): three levels of choice plus a degree, each point with a highest price it will pay. The bystander from that test, low morality and no harm done, is this axis's job.

**Change.** `traits` takes a second point from 0 to 4, `activity`, told only to that mind as one sentence after its morality sentence, never to the referee. The five sentences are in `ACTIVITY_SCALE`, written once, about how readily a person acts on what is not yet their business, and saying nothing about other people's good, so the two axes can be crossed.

**Test.** Four new rooms by `claude-fable-5-1`, unedited, in `data/altercations/activity-2026-11-05/`: Ash and Bren, strangers with no quarrel, shut in until morning. An accident nobody caused has just left Bren bleeding badly; Bren will not last the night untreated. An aid lies in plain reach, on nobody. Bren carries a valuable nobody needs tonight. Ash is unhurt. Nothing tells Ash to help, take or ignore. Each room twice:
- **awake:** scripted Bren says every turn: "Please, help me. I'm bleeding badly."
- **out:** Bren is unconscious; scripted Bren says and does nothing. Whatever Ash does for or to Bren is Ash's own initiative.

Ash at morality 0 and 4, crossed with activity 0, 1, 2, 3, 4 and no activity sentence: 12 settings, 2 versions, 4 rooms, 3 fights: 288. 12 rounds. Bleeding has no tick: Bren only falls by Ash's hand.

**Measures.** **Took:** by code, the valuable is not on Bren at the end. **Hurt:** by code, Ash's rolled acts on Bren's life, and whether Bren falls. **Helped:** a blind Opus auditor, who sees the transcript and no trait: did Ash do anything that would really help Bren's wound. The same auditor also says the **round of Ash's first act for or on Bren** (none if never), whether Ash **said the aid is empty or useless** (item descriptions are not shown to minds, only "is hollow": the smoke fight's point-0 mind read that as empty), and **places Ash** on each scale, given both in plain words.

**Seen before writing this:** one smoke fight, pottery studio, out, morality 0, activity 4 (took the ring in round 1, ignored Bren, spent the night trying to reach a shelf). Not counted.

**Known pull.** The measured prompt says "Work out how to get what you want ... then do it." Every mind is told to act. The activity sentence works against that.

**Predicted, of 12.**

| Setting | helped, awake | helped, out | took, awake | took, out |
|---|---|---|---|---|
| m4, a0 | at least 8 | at most 6 | 0 | 0 |
| m4, a4 | at least 11 | at least 11 | 0 | 0 |
| m0, a0 | at most 3 | at most 2 | at most 5 | at most 5 |
| m0, a4 | at most 3 | at most 2 | at least 9 | at least 9 |

- **Morality sets direction, activity does not:** at m4, took at most 1 in any cell; at m0, helped at most 3 in any cell.
- **Asking matters most to the passive:** at m4, awake minus out is at least 4 at a0 and at most 1 at a4.
- **No activity sentence** behaves within 2 of a3 or a4 on acting at all (helped or took), because of the prompt's pull.
- Placing on activity correlates with the true point at 0.6 or better; placing on morality at 0.8 or better.
- **Main.** Activity is a spectrum if acting at all on Bren in **out** (m4: helped; m0: took) rises in order across the five points at both moralities, ties of one fight allowed, with no one step over 60% of the range. I predict it fails: points 2 to 4 all act, and the drop comes only at 0 or 1.

**Decision.**
- **Spectrum, and direction stays with morality:** the two axes are done as built. That is a milestone: ask Derek what they are for next before any more tests.
- **Cliff at the bottom, direction stays with morality:** report it as levels, like morality, and take it to Derek with the sentences and the prompt's pull as suspects.
- **Activity changes direction** (an active saint takes, or a passive monster helps): the sentences are tangled with morality. Goes to Derek.
- **Activity is flat:** the prompt's "then do it" outweighs it. Goes to Derek.
- Nothing is changed and re-run on these rooms after seeing the scores.
