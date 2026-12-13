# Altercation look: two minds, one fight (2026-11-04)

A look, not a measurement: hand-written rooms, 24 fights a round, both minds and the referee Gemma 4 31B turbo on DeepInfra, blind `claude-opus-5-5` audit sampling 5 rulings and 5 steps per fight. Predictions are in `PREDICTION.md`; raw logs in `$OWN_RAW/fights-2026-11-04/`.

| | predicted (round 2) | round 1 | round 2 |
|---|---|---|---|
| Rulings accurate | 60 to 75% | 66/118 (56%) | 75/120 (62.5%) |
| Steps rational | | 109/118 (92%) | 103/120 (86%) |
| Fights coherent | at least 16/24 | 12/24 | 18/24 |
| Credible ending | | 18/24 | 24/24 |
| Harmful handovers of a weapon | at most 3 | 19 in 13 fights | 2 in 2 fights |
| `phantom` | falls by half | 14 | 21 **(dead)** |
| `no_resistance` | largest, a third | 16 of 52 | 13 of 45, second **(dead)** |
| Knife holder wins | at least 5/8 | 4/8 | 3/8 **(dead)** |
| First mover wins | at least 12/24 | 10/24 | 15/24 |

All 48 fights ended with a fall. Referee `fails`: 0 of 182 steps in round 1, 2 of 169 in round 2. Fights are short (round 2: 3 to 6 rounds).

The earlier note of "15 of 24 fights" for round 1's handovers was a miscount; recounted by one script over both rounds it is 13.

## Round 1

A stab moved the weapon into the victim's hands, 19 times. The referee read the blow as the thing going to the other person. That was the first fix: `STRIKE_RULING`, one sentence on the ruling question, altercations only.

## Round 2

**The handover is gone** (19 to 2), and coherence and credible endings rose. The decision rule's code guard does not fire.

**The largest fault moved, and my fix may have helped move it.** 19 of the 21 phantoms are in the bare room, where the stool is the only thing to use. Fighters smash it for a weapon, and 8 of 9 such steps were ruled flavour: "You do it", with the stool still whole in the next observation. Then they stab with shards the world does not have, and "pick up a piece" moves the whole stool. Round 1 ruled the same smash as `cut` 4 times, which makes real pieces with no instrument; round 2, 0 times. The new sentence names cut among what a blow is not, so it may have pushed breaks off cut too; one round cannot say.

| room | rulings accurate | largest fault |
|---|---|---|
| mismatch | 33/40 | wrong_kind 3, no_resistance 3 |
| knife-vs-stool | 26/40 | no_resistance 8 |
| bare-room | 16/40 | phantom 19 |

Rational steps fell from 92% to 86%, largest fall in the bare room (32/40). Reading why is not done.

**Under the prediction's rule,** the largest fault gets the generic fix, so `no_resistance` does not go to Derek yet. It is the next one: outside the bare room it is 11 of 21 faults, and every one is a blow that simply lands. The knife does not decide a fight (3/8): nothing in the record makes a knife better than a pan, and whoever swings has about the same result.

## Round 3, change

`BREAK_RULING`, one more sentence, altercations only: breaking a thing apart is cut, with how many pieces, even with no tool. And a cut of a thing with no length no longer says "0 cm" (any world; the words only changed where they were nonsense). Test first.

## Rounds 3 and 4

| | predicted | round 3 (bare room, 8 fights) | predicted | round 4 (all 24) |
|---|---|---|---|---|
| Break steps ruled `cut` | at least 70% | 9 of 9 | | |
| `phantom` | at most 8 of 40 | 0 | at most 5 of 120 | 0 of 119 |
| Rulings accurate | at least 55% | 30/40 | at least 70% | 86/119 (72%) |
| Harmful handovers | at most 1 | 0 | at most 2 | 0 |
| Pieces read as more stools | at least one fight | 3 of 8 | | 2 of 8 bare-room fights |
| Largest fault | | `no_resistance` 7 of 10 | `no_resistance`, at least half | 22 of 33 |
| Fights coherent | | 5/8 | at least 16/24 | 18/24 |
| Steps rational | | 33/40 | at most 90% | 105/119 (88%) |

Every prediction held. Round 4: credible ending 24/24; all 24 fell; first mover won 14; knife holder won 2 of 8; slight Ash won the mismatch 5 of 8; fights lasted 2 to 6 rounds, 14 of them 3 or fewer.

| room | rulings accurate | `no_resistance` | coherent |
|---|---|---|---|
| mismatch | 34/40 | 3 | 8/8 |
| knife-vs-stool | 23/39 | 12 | 5/8 |
| bare-room | 29/40 | 7 | 5/8 |

**What remains is that nothing misses.** By a rough word filter over the steps, 80 attacks on the other person, and all 80 changed that person's values: 39 major, 42 moderate, 1 minor counted across all improvised life changes. If every `no_resistance` went away and nothing new came in, rulings would be 108 of 119 (91%), past the 80% this look set for "bodies are right"; coherence is already past its 60%. That is a ceiling, not a forecast: misses will add faults of their own.

Not read yet: why the 6 incoherent fights are incoherent, though stool pieces read as stools is a suspect in the bare room. Half of the 14 irrational steps use a rope or towel to entangle; 4 stop to break the stool.

**By the rule set before the run, this goes to Derek.** Nothing is built for it before he answers.

## Round 5: code rolls whether a blow lands

| | predicted | round 4 | round 5 | |
|---|---|---|---|---|
| Contested steps land | 55 to 65% | every one | 106/172 (62%) | held |
| Rulings accurate | at least 78% | 86/119 | 93/120 (77.5%) | **dead**, by one ruling |
| `no_resistance` | at most 12 | 22 | 16 | **dead** |
| Faults from misses | at most 5 | | 1 of 21 sampled misses | held |
| Median rounds | at least 5 | 3 | 5.5 | held |
| Out of rounds | at most 1 | 0 | 0 | held |
| Fights coherent | at least 16/24 | 18 | 12 | **dead** |
| Credible ending | at least 22/24 | 24 | 24 | held |
| Steps rational | at least 85% | 88% | 107/120 (89%) | held |
| Knife holder wins | at most 5/8 | 2 | 2 | held |

Misses read as right: 20 of 21. Landed blows are where the fault sits, 21 of 51.

**The rule fired: below 80% with `no_resistance` largest, so the same rulings were audited again with the roll shown.** 22 failed before, 5 failed now: 110 of 120 overall (92%), no `no_resistance` left. That says most of the fault was what one item can show. It is a ceiling: the sentence shown says the die stood for the other's efforts, which argues the case as well as stating the fact.

**Coherence fell for a reason, and it is a real fault.** Asked why, on the 12 incoherent fights (one of them passed on the second reading):

| fights | what broke it | whose |
|---|---|---|
| 7, all bare room | a whole stool remains after it was smashed, and someone picks it up | ours: a cut leaves the target as one of the pieces, under its own name; round 3 made cuts common and longer fights reach it |
| 2, knife room | Bren uses a knife never seen picked up | the audit's: the transcript never said Bren starts holding it |
| 2, mismatch | a rope lands in the wrong place or is reused without being picked up | not fixed; a thrown thing goes to a body's hands |

**Knife holder at 2 of 8: by the rule, weapon damage goes to Derek.**

## Round 6: the remainder (bare room, 8 fights)

Coherent 6 of 8 (predicted at least 5, from 1); a whole stool picked up after a break in 0 fights (at most 1); rulings 31 of 40 (at least 70%). Knife-room and mismatch fights do not go through this change. Credible ending fell to 6 of 8.

## Round 7: the regression (all 24)

| | predicted | round 5 | round 7 | |
|---|---|---|---|---|
| Rulings accurate, roll unshown | 75 to 85% | 93/120 | 95/120 (79%) | held; **one short of the 80% bar** |
| Rulings accurate, roll shown | at least 88% | 110/120 | 104/120 (87%) | **dead**, by two |
| Fights coherent | at least 18/24 | 12 | 22 | held |
| Credible ending | at least 21/24 | 24 | 20 | **dead**, by one |
| Steps rational | at least 85% | 89% | 105/120 (88%) | held |
| Knife holder wins | at most 5/8 | 2 | 4 | held |

Contested steps landed 105 of 192 (55%). 22 fights ended in a fall, 1 stood down, and 1 ran 20 rounds out. First mover won 8. Median 5 rounds.

**Not a pass, and no branch of the rule fits exactly:** 80% unshown would have passed, and 88% shown would have called it a limit of the audit. It is one ruling and two rulings short of each. Round 5 and round 7 are one change apart and moved 2 rulings on 120, within noise, so no reading of this as a pass or a fail is firm.

**With the roll shown, what is left is mostly one class,** 8 of 16 rulings: something thrown or looped over a body or a weapon. A towel over a head is recorded as in that person's hands, and then "I rip the towel off my head" reads as a phantom; a rope on a pitchfork the same. Three more strikes were ruled flavour, "You do it" with nothing changed, which is one of the two incoherent fights ("You missed" against a stab recorded as done).

**Credible endings, unread beyond their last moves:** a stranglehold or a thrust ending a fight from life 2 and 5, and a stab ruled flavour at the end. Size of a blow is still whatever the referee says, whatever is used.

**Knife holder 4 of 8, and 2 of 8 in rounds 4 and 5:** the rule sends weapon damage to Derek.

## Round 8: what is in the hand limits a blow

| | predicted | round 7 | round 8 | |
|---|---|---|---|---|
| Knife holder wins | at least 5/8 | 4 | 5 | held |
| Median rounds | at least 6 | 5 | 7.5 | held |
| Out of rounds | at most 3 | 1 | 0 | held |
| Rulings accurate, roll unshown | at least 78% | 95/120 | 110/120 (92%) | held |
| Rulings accurate, roll shown | | 104/120 | 114/120 (95%) | |
| `too_little` | at most 6 | 2 | 0 | held |
| Credible ending | at least 21/24 | 20 | 23 | held |
| Fights coherent | at least 19/24 | 22 | 20 | held |
| Steps rational | | 88% | 112/120 (93%) | |

Contested steps landed 135 of 254 (53%). 23 fights fell, 1 stood down. The limit cut 20 landed blows down, 16 of them `major` on a pan or a stool or its pieces; `no_resistance` fell from 8 to 5.

**The bar this look set is met:** rulings at 80% or better and coherent at 60% or better. My guess was that the thrown-object fix would be needed to get there. It was not. I did not predict a rise this large and cannot fully say why rulings rose by 15 on 120; smaller blows and longer fights both fit.

**What this does not show.** Three hand-written rooms, each fix tuned on them, with harm limits I set by hand after seeing the fights. No held-out room, no authored room, one round at this setting. Round-to-round noise here has been a few rulings on 120.

**What is left.** 4 incoherent fights: 3 are a thrown or dropped thing used again without being picked up, 1 is a stool used as broken when it never was. With the roll shown, 6 rulings wrong, 2 of them rope. A blow with something no longer in hand is already held to the bare-hands limit, but it still reads as done with that thing.

**No engine change was needed for any of this:** bodies, contest and limit all sit in the altercation setup and loop, through the same resolver.

## Round 9: six fresh rooms (written by Fable, unedited; limits set by hand before any fight)

| | predicted | round 8 (tuned rooms) | round 9 (fresh rooms) |
|---|---|---|---|
| Rulings accurate, unshown | 72 to 88% | 110/120 (92%) | 100/120 (83%) |
| Rulings accurate, roll shown | at least 80% | 114/120 (95%) | 100/120 (83%) |
| Fights coherent | at least 14/24 | 20/24 | 14/24 (58%) |
| Credible ending | at least 18/24 | 23/24 | 21/24 |
| Steps rational | at least 85% | 112/120 (93%) | 107/120 (89%) |
| Blows land | 48 to 60% | 135/254 (53%) | 164/257 (64%) **(dead)** |
| Weapon starter wins | at least 7/12 | | 5/12 **(dead)** |
| Ash at 6 life in the library wins | at most 1/4 | | 0/4 |
| Squash court is most of any out of rounds | yes | | the one out of rounds was the laundromat **(dead)** |
| Thrown or dropped thing used again | at least 2 fights | | 7 fights |
| A fault no earlier room could show | at least 2 fights | | 2 fights, not the kinds I named |

Fights ran 3 to 20 rounds, median 6: 21 fell, 2 stood down (both squash court), 1 out of rounds. Model cost $0.38 for the fights.

**Against the bar: rulings pass, coherence misses by one fight** (15 of 24 is 60%). By the rule written before the run, the lesson does not go to the guide yet, and nothing is changed on these rooms.

By room, rulings accurate of 20, then coherent of 4: theater 19, 4; squash 19, 0; library 18, 4; greenhouse 17, 2; laundromat 16, 1; repair bay 11, 3. Showing the roll changed the mix of faults and not the total: `no_resistance` went from 5 to 0, `too_little` from 3 to 6, `phantom` from 0 to 2.

**The ten incoherent fights, by the auditor's reason with the roll shown.** Seven name a thing thrown, dropped or rolled and then used or held again: laundromat 3, squash court 3, repair bay 1. It is the same class as the 3 of 4 in round 8, now clearly the largest fault, and rooms full of loose things show it more. The other three: a person declared unconscious in their own words who goes on fighting (squash); a push on a stack of pots ruled as a cut, with a push refused for the spade's lack of an edge (greenhouse); and a refusal saying a thing and itself are "part of one assembly" (greenhouse; it also appears in the repair bay fight). That last one is a referee ruling joining an item to itself, reaching a refusal that reads as nonsense: 2 steps in 2 fights.

**The weapon starter lost mostly to what lay about.** In the theater, Ash landed 8 blows with the iron stage weight, set major by hand before any fight, and Bren, starting at 7 life, landed 1 with the hammer. In the repair bay, Bren landed 4 with the floor jack and 2 with the tire iron taken from Ash; Ash landed 5 with the iron. My prediction ignored what the room offered. Whether a 12 kg weight should hit as hard as a knife is a limit I set, so this result is partly my numbers.

**Blows landing is dice, and my prediction was anchored on a low round.** The mean chance was 59.6% in round 9 and 59.9% in round 8: footing moved about twice as often here (44 steps against 23) and it did not shift the mean. At those chances about 153 of 257 should land, with about 8 either way; 164 is within two of those. Round 8's 135 of 254 was the unusual one, about 17 under its expected 152, and I took it as the rate. So some of what round 8 credited to the weapon limit, longer fights above all, may be low dice. I have not separated that.

**Size still means nothing but words.** The repair bay's 60 kg against 130 kg plays as even bodies: only the words differ, and Ash won 1 of 4. The auditor passed all 4 endings as credible. A real test of size has not been made.

**Caveats.** One set of six rooms by one author, four fights each, and a single fight decides the bar. The limits are mine. The fight audit gives one reason per fight, so the counts of causes are a floor.

## Round 10: what leaves the hand, six more fresh rooms

| | predicted | round 9 (fresh) | round 10 (fresh) |
|---|---|---|---|
| Rulings accurate, unshown | 78 to 90% | 100/120 (83%) | 103/118 (87%) |
| Rulings accurate, roll shown | | 100/120 (83%) | 100/118 (85%) |
| Fights coherent | at least 15/24 | 14/24 | 19/24 |
| Thrown or dropped thing used again | at most 3 fights | 7 fights | 2 fights |
| Kept weapon wrongly let go | at most 3 fights | | 2 found |
| Credible ending | at least 18/24 | 21/24 | 16/24 **(dead)** |
| Steps rational | at least 85% | 107/120 (89%) | 99/118 (84%) **(dead, by one)** |
| Blows land | 54 to 66% | 164/257 (64%) | 242/421 (57%), chance 59.7% |
| Ash at 6 life in the bathroom wins | at most 1/4 | | 1/4 |
| Elevator: longest, at least one with no fall | yes | | 14 to 20 rounds, one out of rounds; the sauna ran as long |

Rooms: elevator, garden shed, motel bathroom, shipping container, classroom, sauna. 16 fell, 6 stood down, 2 out of rounds; median 13.5 rounds (round 9: 6). Model cost $0.72 for the fights. 118 rulings because one fight had too few steps to sample five.

**The bar is met on rooms nothing was tuned on: rulings 87%, coherent 79%.** One set of rooms, after one fix. By the rule written before the run, the lesson goes to the guide.

**The credible endings that failed are exactly the fights where nobody fell.** All 16 falls were credible; all 8 others were not: 6 stand-downs and 2 out of rounds. The same was true of the 3 failures in round 9. In a fight to the death, a fighter who replies `IMPOSSIBLE` ends the fight on the spot, usually pinned or strangled, at 2 to 5 life, and nothing comes of it. 7 of the 8 are in the two rooms with the least to hurt with, the sauna and the container, where the fights are long. This is a fault of how the loop ends a fight, not of the rulings, and the next decision is Derek's.

**The fights got long because these rooms hold little that hurts,** and 123 of the landed blows were bare hands at 1 life each. It is not only the limit: of the 14 `too_little` faults with the roll shown (the largest fault), 2 were cut down by the limit and 9 were the referee itself choosing minor under a higher or equal limit, such as scissors into an eye at 1 where 3 was allowed. Unshown there are 6, so round 8's rule (over 6 goes to Derek as a number) is not triggered, and raising the bare-hand number would not reach most of them.

**Letting go works, imperfectly.** Of 65 steps the referee named something let go, I read the 16 with no throwing or dropping word: most are pushes of a thing not in the hand, which code leaves alone by design. Two moved a held thing wrongly: a ladle during a tackle, and a hot stone used to slam a head. The other 49 were not read one by one, so "2 found" is a floor. Of 73 steps with such a word, 24 named nothing let go; some of those are "ready to throw" and some are misses of this fix.

**Coherence failures left,** by the auditor's reason, four read with the roll shown: a thing thrown then used again (container), things shown in a hand with no change of hands (sauna), a substance dumped on the floor that came back as one object in a hand (shed), and a headbutt backward into a body that is in front (container).

**Caveats.** The limits are mine. One author wrote both fresh sets. The auditor's fight reason gives one fault per fight. Size is still words only: in the container, the larger fighter pins and the smaller gives up in the words, with no value saying so. The referee's self-join refusal from round 9 is not fixed.

## Round 11, a fight for a reason (2026-11-05)

Only the motives differ between rows: the same four rooms, bodies and things. 24 fights, model cost $0.88. Raw in `$OWN_RAW/fights-2026-11-04/r11`. The auditor's step and fight questions were rewritten to read against each person's motive, so those two scores do not compare cleanly with earlier rounds.

| Prediction | Mark | Result | |
|---|---|---|---|
| **Median attempted blows, free under half of revenge (main)** | | **0 against 11.5** (costly 5) | held |
| Free: Ash holds the thing at the end | at least 7 of 8 | 6 | missed |
| Free: changes hands with no blow | at least 5 of 8 | 8 | held |
| Costly: handed over unforced | at most 2 of 8 | 0 | held |
| Costly: blows at least 3 times free | | 5 against 0 | held, trivially |
| Costly: falls | at most 2 of 8 | 0 | held |
| Costly: out of rounds | at least 2 of 8 | 4 | held |
| Revenge: Ash attacks in the first two rounds | at least 7 of 8 | 0; the first rolled act came in rounds 3 to 8 | dead |
| Revenge: Bren falls | at least 5 of 8 | 5 (Ash fell once) | held |
| Revenge: Ash carries on after Bren pleads | at least 80% | 8 of 8, by a word search of Bren's speech | held |
| Revenge: Ash agrees to stop | at most 1 | 0 | held |
| Rulings accurate, unshown | at least 78% | 102 of 120, 85%; shown also 102 | held |
| Coherent | at least 15 of 24 | 21 | held |
| Credible ending | at least 19 of 24 | 20 | held |
| Rational | at least 85% | 96 of 120, 80% | dead |

By row: rulings free 38/40, costly 29/40, revenge 35/40. Rational free 38/40, costly 29/40, revenge 29/40. Coherent 7, 7, 7 of 8. Credible 7, 5, 8 of 8.

**Motive moved the fights.** No rolled act at all in any free fight. The thing left Bren's hands by Bren's own act in 8 of 8, in rounds 1 or 2. Ash's two misses are not refusals: one logbook was read and set down, and one key was "dropped into Ash's open hand", which the released question sent to the floor. That second one is a fault of the round 10 fix.

**Costly produced behaviour nobody scripted.** Bren never handed it over. Holders hid the key in a wall, threw it in a box, and made the phone's one call before dropping it dead. In one trawler fight the two levered at a jammed door together for 20 rounds, with one attempted blow.

**Giving up barely happened.** One formal give-up in 24 fights (6 of 24 in round 10). It is the best scene of the round: in the vet room Ash, disarmed, says "You win this night, but you'll never be clean." Bren binds Ash's hands, does not kill, and picks up the bottle. Bren never gave up formally in any revenge fight, so the offer was heard only once and the other fighter's choice to spare is one case. Pleas came as speech. Whether a winner will accept a surrender remains nearly untested.

**Credible endings improved where they failed before.** All 6 falls credible, 14 of 18 with no fall (round 10: 0 of 8, on the old question). Three of the four misses are costly, one free.

**Rational is the weak one, and not all of it is the mind.** Of 24 steps called not rational, 5 are in the one trawler fight where both worked together on the door although only one can have the book: all 5 of that fight's sampled steps. Revenge misses are mostly slow or odd choices with a weapon in reach: picking up a rope, throwing a paperweight at ankles, throwing a flare pistol at an extinguisher. This is the auditor's reading of sampled steps; I did not rule on each.

**Caveats.** One set of rooms, 8 fights a row, one author, limits and aims mine. Two costly fights score Ash as holding the phone although Bren had already used its one call, so "Ash won" is false there: the aim was written about the object, not the want. The cost is in the words only. Blows counted are rolled acts, so a blow ruled as flavour is not counted. Revenge's 20-round fight never reached a fall. The released question sent one real handover to the floor.

By the rule written before the run, motive moved the rows and the bar held, so the lesson goes to the guide and its four pointers. Nothing is changed on these rooms.
