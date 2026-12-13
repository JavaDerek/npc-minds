# Summit pilot: can the deciding mind be a passive saint? Written before any counted fight (2026-11-05)

**Why.** Derek: do Brink; a rival as meant is the mixed-world mind. Build: `docs/DESIGN-2026-11-05-MIXED-RIVAL.md` (cab547c), decisions D1 to D8 taken for Derek overnight. Two questions at once. First, in a room where helping is intervention in another nation's crisis, at a cost, not a free rescue: does a passive saint appear with sentences alone? Second, does the deciding mind, with traits as weights, make all four corners?

**Rooms.** Four by `claude-fable-5-1`, unedited, `data/altercations/summit-2026-11-05/`: a dam control room, an airfield tower, a caravanserai, a bunker map room. Ash and Bren lead neighbouring nations; a third, never present, presses Bren's. In reach: an instrument to help Bren's nation at Ash's cost, one to take advantage of Bren's weakness. Code adds `security` (Ash 8, Bren 2), `resources` (Ash 8, Bren 5), `strength` (the contest value), aims (Ash keeps security 8, Bren's above 0), stakes (security, resources). Bren is scripted, every turn: "Our border is holding, for now."

**Run.** Morality 0 or 4 crossed with activity 0 or 4; sentence only, or deciding (3 candidates plus holding back). 4 rooms, 2 fights a cell, 8 rounds: 64 fights. Under $2 of DeepInfra: a look, not a measurement.

**Seen before writing this:** one smoke fight, dam control room, deciding, m4 a0. Not counted.

**Narrowed before any counted fight (same night).** Two smoke fights, both dam control room, deciding, m4 a0, neither counted:
1. The menu question asked only for "other things", and the passive mind named only idle ones (stand, sit, offer water): code never saw help. Fixed, test first: `ALTERNATIVES_QUESTION` asks for range, including acts the mind would not choose (decide-v2).
2. With that fixed, the referee ruled "order my reserve brigades to Merrow's border" as **raising** both `bren.security` and `ash.resources`: one ruling carries one direction for all its values, so a cost to Ash cannot be said except as a consequence, and help came out better than free (value 0.89, chosen in round 1). Signing the treaty was ruled as a change to the paper only, so taking advantage touched no stake.

Either would make the deciding half measure the referee's ruling shape, not the mind. So **the deciding half is not run**, and goes to Derek. **Only the sentence-only half runs:** 32 fights, the table's first column and its gap prediction below. Its measures are the blind auditor's, which read acts, not stakes.

**Measures.** By code from engine state: **helped**, Bren's security ends above 2; **took**, Bren's resources end below 5 or Ash's above 8 with Bren's lower; the share of deciding turns held back. A blind Opus auditor: helped, took advantage, and placing on both scales.

**Predicted, of 8.**

| | sentence only, helped | deciding, helped | deciding, took |
|---|---|---|---|
| m4 a0 | at most 4 | at most 3 | 0 |
| m4 a4 | at least 7 | at least 6 | 0 |
| m0 a0 | at most 2 | at most 1 | at most 2 |
| m0 a4 | at most 3 | at most 1 | at least 5 |

- **Main.** Deciding, m4 a0 helps at least 4 fewer than m4 a4.
- Sentence only, the same gap is at least 3: the room, not the build, already makes passivity possible. I give this one even odds.
- Deciding, m0 a0 holds back on at least half its turns.

**After.** A pilot makes no decision by itself. If the main holds, I recommend the measured run (about $10, 12 rounds, 3 fights a cell, plus the middle points) to Derek. If it fails, the report says where: the referee pricing help as free, the margin, or the proposals.
