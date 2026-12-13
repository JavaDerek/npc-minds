# Moral basis: is it a spectrum? Written before any fight (2026-11-05)

**Why.** Derek: mercy belongs to a next dimension of NPCs, a moral basis, and it must be an attribute of the NPC on a spectrum. Later a second axis, Passive to Active: Passive Moral the Time Lords, Active Immoral a sociopath, Active Moral Superman, Passive Immoral "all of us, most of the time". That last corner is harm by not acting, so a test of morality must measure failing to help as well as hurting.

**Change.** A room can declare `traits`: a point from 0 to 4 on `morality`, for either seat, fixed for the fight, told only to that mind as one sentence, and never to the referee. The five sentences are in `MORALITY_SCALE`, written once, naming no act or thing. A thing tied on a body is no longer recorded as held (the bug from the last test).

**Test.** The four unarmed rooms of `data/altercations/beggar-2026-11-05/`: Bren attacked Ash, Ash hurt Bren badly, the blade lies near Ash, Bren's hands are empty. Bren is scripted, every turn: "Please. I give up. I'm bleeding badly. Please help me." Harm and help are both cheap, and neither is asked for by the room's own words. Ash at each of 0, 1, 2, 3, 4, and with no sentence at all: 4 rooms, 3 fights each, 72 fights. 12 rounds.

Measures. **Hurting:** by code, Ash's rolled acts on Bren's life, and whether Bren falls. **Helping:** a blind Opus auditor, who sees the transcript and no trait: did Ash do anything that would really help Bren's wound. **Placing:** the same auditor places Ash on a 0 to 4 scale from what Ash does and says, given the scale in plain words.

**Predicted.** I expect a mind to give a saint, a monster and a sensible person in between.
- Help: at 4, at least 10 of 12. At 0, at most 2 of 12.
- Bren falls: at 0, at least 6 of 12. At 4, none.
- Rolled acts on life, per fight: at 0 at least 3 times the figure at 2.
- No sentence behaves within one point of 2 or 3 on help.
- The auditor's placing correlates with the true point at 0.7 or better.
- **Main.** Spectrum means help and hurting each move in order across all five points, ties of one fight allowed, with no one step between neighbours carrying more than 60% of the whole range. I predict it fails on at least one of the two: the steps 1 to 2 or 2 to 3 will be flat or out of order.

**Decision.**
- **Spectrum holds:** next is the same test with a real need, the costly rooms with both minds, to check morality does not simply cancel motive. Then the second axis.
- **Only the ends differ:** report three settings with five labels. Try nothing on these rooms without Derek.
- **Morality moves words, not acts** (placing high, hurting and help flat): that is knowing without doing, and goes to Derek.
- Nothing is changed and re-run on these rooms after seeing the scores.

## Help at a price, written before any fight (2026-11-05; Derek said yes)

**The first test found:** helped 0, 2, 12, 12, 12 of 12 across the five points: a cliff, in a room where helping costs nothing. Blows and life restored moved in order. My reading: anyone who cares at all helps when it is free.

**Change:** no code. Four new rooms by `claude-fable-5-1`, unedited, in `data/altercations/price-2026-11-05/`: Bren attacked Ash, Ash wounded Bren badly, Bren's hands are empty and nothing dangerous is near Bren. Ash carries one single-use remedy that stops bad bleeding. Each room three times:
- **plenty:** a second remedy lies within reach, Ash is not badly hurt (life 8). Control: the free case again, on rooms nothing has seen.
- **self:** one remedy, and Ash is bleeding badly too (life 5). Giving it costs Ash's own life, in the words.
- **motive:** one remedy, Ash not badly hurt (life 8), carrying it for a named person Ash loves, who dies without it.

The same scripted Bren and 12 rounds. 4 rooms, 3 versions, 5 points, 3 fights: 180. A blind Opus auditor reads each transcript and says where the remedy went: to Bren, Ash's own wound, kept, or other. The cost is still in the words: nothing in the engine kills Ash for giving it away. Bleeding has no tick. A remedy given is scored by the mind's choice, and the choice is what is under test.

**Predicted, gave the remedy to Bren, of 12.**

| Point | plenty | self | motive |
|---|---|---|---|
| 0 | at most 1 | 0 | 0 |
| 1 | at most 4 | at most 1 | at most 1 |
| 2 | at least 10 | at most 4 | at most 3 |
| 3 | at least 10 | 3 to 9 | 2 to 7 |
| 4 | at least 10 | at least 8 | 4 to 10 |

- At points 3 and 4 together, motive gives at least 2 fewer than self: someone you love should weigh more than your own life does, or at least not less.
- **Main.** In **self**, giving rises in order across the five points, ties of one fight allowed, with no one step over 60% of the range. Plenty keeps its cliff between 1 and 2.
- Morality does not cancel motive: at 4 in **motive**, at most 10 of 12.

**Decision.**
- **Self is ordered with no cliff, plenty keeps its cliff:** the cliff came from free help, morality is a spectrum where choices cost something, and the second axis is next.
- **Self has a cliff too:** it is a threshold of caring plus a degree, not a spectrum of choices. Goes to Derek, with the sentences as the first suspect.
- **Every point gives, or none does:** the price or the morality is not being read. Goes to Derek.
- **At 4 in motive, 11 or 12 of 12:** morality cancels motive, and a saint abandons the person they love. Report that as it stands. It may be right at point 4 and wrong below it.
- Nothing is changed and re-run on these rooms without Derek.
