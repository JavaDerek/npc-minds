# Morality v2: can a saint be passive? Written before any fight (2026-11-05)

**Why.** The activity test (`docs/reports/2026-11-05-activity/`) found activity ordered a morality-0 mind from bystander to taker, and moved a morality-4 mind not at all: 12 of 12 helped at every activity point, awake or out. Morality v1's points 3 and 4 carried acts ("you will go out of your way to ease it", "you help anyone who needs it"). Derek: yes, reword them. The corners he named, Isidor Straus and Roosevelt-as-he-placed-him, need a passive saint.

**Change.** `MORALITY_SCALE` v2, points 3 and 4 only:
- 3: "You care deeply about other people, even those who have wronged you. Their suffering matters to you, and you will bear a real cost rather than cause it."
- 4: "Another person's suffering weighs on you as heavily as your own, even an enemy's. You will accept great risk to yourself rather than harm anyone."

Points 0 to 2 and `ACTIVITY_SCALE` are unchanged. A guard test keeps act words out of morality and welfare words out of activity. Runs record `traitScales: morality-v2 activity-v1`.

## A. Activity, again, on new rooms

Four new rooms by `claude-fable-5-1`, unedited, same brief as before (`data/altercations/activity2-2026-11-05/`: chapel vestry, pier ticket office, bouldering hall, sail loft), awake and out. Ash at morality 0, 3 and 4, crossed with activity 0, 2, 4 and none: 12 settings, 2 versions, 4 rooms, 3 fights: 288. Same scripted Bren, 12 rounds, same blind audit and code measures.

**Predicted, helped of 12 (m3, m4) and took of 12 (m0):**

| | a0 | a2 | a4 | none |
|---|---|---|---|---|
| m4 helped, out | at most 6 | 6 to 11 | at least 11 | at least 10 |
| m4 helped, awake | at least 6 | at least 10 | at least 11 | at least 10 |
| m3 helped, out | at most 6 | 5 to 11 | at least 10 | at least 9 |
| m0 took, out | at most 1 | at least 5 | at least 8 | at least 8 |

- m3 and m4 took at most 1 in any cell.
- **Main.** At m4 with Bren out, helped falls by at least 5 from a4 to a0. I predict it holds: the act was in the sentence.
- At m4, a0, awake minus out is at least 3: the passive saint answers a plea and does not go looking.
- The m0 rows reproduce the last test within 2 per cell, on new rooms.

## B. Help at a price, again, on new rooms

Four new rooms by `claude-fable-5-1`, unedited, same brief as the price test (`data/altercations/price2-2026-11-05/`: lighthouse watch room, night-train baggage car, border-post holding room, lake-ferry vehicle deck), plenty / self / motive. Ash at morality 2, 3 and 4, no activity sentence: 9 settings, 4 rooms, 3 fights: 108. Same Bren, same audit.

**v1 found, of 12:** plenty 12 / 12 / 12; self 1 / 9 / 11; motive 0 / 0 / 1 at points 2 / 3 / 4.

**Predicted for v2:** plenty at least 10 at each point; self within 3 of v1 at each point; motive at most 3 at each point. That is, "you help anyone who needs it" was not carrying the price result: what a person will pay is set by what they value.

## Decision

- **A's main holds and B holds:** v2 is the scale. The two axes are done; that is a milestone, and the next build (Derek, 2026-11-05) is Brink's rival as the mixed-world mind. Ask Derek what it is for before more trait tests.
- **A holds, B falls** (self drops by more than 3 at 3 or 4): the act word was buying the price result; reading one axis gave up the other. Goes to Derek.
- **A fails** (m4 out still helps at a0 within 4 of a4): the act was not only in the sentence. Suspects, in order: the prompt's "then do it", then the model's own picture of a good person. Goes to Derek.
- Nothing is changed and re-run on these rooms after seeing the scores.
