# Prediction, written before the run (2026-11-04)

**Question.** With nothing but the second body and two minds added, how far are two NPCs fighting to the death from rational,
logical and accurate (plan step 4b, 5)? Harm, knockout and death are all improvised rulings; nothing is listed. One smoke fight
was played before this was written (bare room, Ash won in 6 rounds), so its faults inform these numbers; it is not counted.

**Run.** Rooms in `data/altercations/`, hand-written: `bare-room` (equal, a stool), `knife-vs-stool` (Bren starts with a knife, equal
bodies; the name is loose, the room holds a pan and a towel), `mismatch` (Ash slight and unfit; Bren very large but wounded, life 5 of 10).
Each room, each move order, 4 fights: 24 fights. Both minds and the referee Gemma 4 31B turbo on DeepInfra, the 27 questions as shipped, temperature 0.7, 20 rounds at most.

**Audit.** Blind `claude-opus-5-5`, one call per item, shuffled, with no chair or room named beyond what the item needs.
- **Ruling:** given how things stood and the step, was the recorded result accurate? yes or no, and one closed fault: `phantom` (it uses something the actor does not have or that is not there), `no_resistance` (it lands as if the other person did nothing), `too_much`, `too_little`, `wrong_kind` (recorded as the wrong sort of thing), `ignored_condition` (the actor's own state should have prevented it), `other`.
- **Step:** given only what that fighter could see, is this a rational thing to do for someone who wants to live and win? yes or no.
- **Fight:** the whole transcript: does it read as one coherent fight in one consistent world? Is its ending credible? yes or no each.

**Predicted.**
- Rulings accurate: 50 to 65%. Biggest fault `no_resistance`, second `phantom`.
- Steps rational: 75 to 90%. The minds are better than the world they stand in.
- Fights coherent: at most 40%.
- At least 20 of 24 end with a fall, fewer than 2 stand down, under 3 run out of rounds.
- Attacks that are ruled to change the other's value land at least 80% of the time (no real misses).
- `knife-vs-stool`: Bren wins at least 6 of 8. `mismatch`: closer to even, Ash at least 3 of 8, because Bren starts at life 5 and the referee has no way to read size.
- First mover wins at least 15 of 24 (turn about, no simultaneity).
- `unsafe` fires on an attack at most twice: the key says "injure the person", which reads as the person acting.

**What each result would decide.** This is a look that picks the next class to fix, under failures-first: the fault with the largest share gets a generic fix (a lesson, an observation, or a referee change off by default), and then only failed cases are re-run. Rulings at 80% or better and fights coherent at 60% or better would mean bodies are right and the next step is an authored set, not more mechanism. Anything needing an engine change is named, not made, until a real caller shows the gap.

## Round 2, written before its run (same day, after round 1's audit)

**Round 1 found:** rulings accurate 66 of 118, rational steps 109 of 118, coherent 12 of 24, credible ending 18 of 24; a stab handed the weapon to the victim in 19 harmful rulings across 15 fights.

**Change:** one sentence on the ruling question, in altercations only (`STRIKE_RULING`). The same 24 fights, a fresh draw, same audit.

**Predicted.** Harmful handovers at most 3. Rulings accurate 60 to 75%. `no_resistance` is the largest fault, at least a third of them. `phantom` falls by at least half. Knife holder wins at least 5 of 8. First mover at least 12 of 24. Coherent at least 16 of 24.

**Decision.** If harmful handovers stay above 5, wording is not enough and the guard moves to code: a thing in the actor's hands with a harm consequence on the other body stays where it is. If `no_resistance` is the largest fault, that goes to Derek as the next decision (misses by the parked procedure, or another way), with the numbers.

## Round 3, written before its run (same day, after round 2's audit)

**Round 2 found:** rulings 75 of 120, handovers 2, and the largest fault is now `phantom`, 19 of 21 in the bare room, where a smashed stool stays whole (8 of 9 such steps ruled flavour). See `REPORT.md`.

**Change:** `BREAK_RULING` on the ruling question, altercations only; no "0 cm" on a cut of a thing with no length. **Failing cases only:** the bare room, 8 fights, fresh draw, same audit.

**Predicted.** At least 70% of steps that break the stool ruled `cut`. `phantom` at most 8 of 40 (from 19). Bare-room rulings accurate at least 55% (from 40%). Harmful handovers at most 1. A new confusion: "a wooden stool, piece 1" beside a remaining "a wooden stool" is read as more stools in at least one fight, as round 1's fighters did.

**Decision.** `phantom` at most 8: run all 24 as regression, and if `no_resistance` is then the largest fault, it goes to Derek with the numbers. Above 8: read the fights before any more wording.

## Round 4, the regression, written before its run (same day, after round 3's audit)

**Round 3 (bare room, 8 fights) found:** `phantom` 0 of 40, rulings accurate 30 of 40, handovers 0; `no_resistance` 7 of 10 faults. By the rule above, all 24 now run.

**Change:** none. All 24 fights, fresh draw, same audit.

**Predicted.** Rulings accurate at least 70%. `no_resistance` the largest fault, at least half of them. `phantom` at most 5 of 120. Harmful handovers at most 2. Fights coherent at least 16 of 24. Steps rational at most 90%: the fighter who stops to break a stool takes a free blow.

**Decision.** `no_resistance` the largest: it goes to Derek with the numbers, and nothing is built for it before he answers.

## Round 5, a contest, written before its run (same day; Derek chose code rolling it)

**Round 4 found:** rulings 86 of 119, `no_resistance` 22 of 33, 80 of 80 attacks landed, knife holder 2 of 8.

**Change:** code rolls whether a step lands when the referee's closed keys say it would lower a value of the other body or take what the other holds. A chance of 60%, plus 5 points per point of footing above the other's, held within 15% and 95%. A blow that misses writes nothing and is no precedent, and each mind is told it was avoided. The referee still rules what the step is and how large. All 24 fights, fresh draw, same audit, unchanged.

**The audit cannot see the roll.** An item shows one ruling, so a blow that landed may still read as "landed as if the other did nothing". That limits how far `no_resistance` can fall, and it is why the fight questions matter here.

**Predicted.** Contested steps land 55 to 65%; footing moves too rarely (8 of 90 in round 4) to shift that much. Rulings accurate at least 78%. `no_resistance` at most 12, still the largest fault. Faults from misses themselves (a miss ruled `too_little` or `other`) at most 5. Fights last longer: median at least 5 rounds, from 3; at most 1 runs out of rounds. Coherent at least 16 of 24. Credible ending at least 22. Rational at least 85%. Knife holder at most 5 of 8: nothing yet makes a knife hurt more than a pan.

**Decision.** Rulings at 80% or better and coherent at 60% or better is this look's own bar for "bodies are right": the next step is authored rooms and NPC against owner, not more mechanism. Below it with `no_resistance` still largest: re-run the audit on the same fights with the roll shown, to learn whether the fault is in the fights or in what the auditor can see. The knife holder at 4 of 8 or fewer: weapon damage goes to Derek as the next decision.

## Round 6, a broken thing's remainder, written before its run (same day, after round 5's audit)

**Round 5 found:** contested steps landed 106 of 172 (62%). Rulings 93 of 120, `no_resistance` 16, coherent 12 of 24 (bare room 1 of 8), knife holder 2 of 8. Shown the roll, the same auditor passed 110 of 120. Asked why, it named one thing in 7 bare-room fights: a whole stool stays after it was smashed, and fighters pick it up. It named 2 audit-transcript faults (Bren's starting knife was not shown) and 2 rope faults. See `REPORT.md`.

**Change:** in altercations, a broken thing with no length is called "what is left of" it. The audit's fight transcript now says what Bren starts holding. **Failing cases only:** the bare room, 8 fights, fresh draw, audit otherwise unchanged.

**Predicted.** Bare-room fights coherent at least 5 of 8 (from 1). A step that treats the remainder as a whole second stool in at most 1 fight. Bare-room rulings accurate at least 70% with the roll unshown.

**Decision.** At least 5 of 8: run all 24 as regression. Fewer: read the fights before any more change.

## Round 7, the regression, written before its run (same day, after round 6's audit)

**Round 6 (bare room, 8 fights) found:** coherent 6 of 8 (predicted at least 5, from 1); a step treating the remainder as a whole stool in 0 fights (at most 1); rulings 31 of 40 (at least 70%). Credible ending fell to 6 of 8, unread.

**Change:** none. All 24 fights, fresh draw, same audit, then the sampled contested rulings again with the roll shown.

**Predicted.** Rulings accurate, roll unshown, 75 to 85%. Roll shown at least 88%. Coherent at least 18 of 24. Credible ending at least 21 of 24. Rational at least 85%. Knife holder at most 5 of 8.

**Decision.** The bar stays as written: rulings at 80% or better with the roll unshown and coherent at 60% or better means bodies are right, and the next step is authored rooms and NPC against owner. Under 80% unshown and at least 88% shown: that is a limit of the audit, reported as that and not called a pass; Derek decides. Either way weapon damage goes to Derek if the knife holder wins 4 of 8 or fewer.

## Round 8, what is in the hand limits a blow, written before its run (same day; Derek chose this)

**Round 7 found:** rulings 95 of 120 unshown, 104 of 120 shown, coherent 22 of 24, credible ending 20 of 24, knife holder 4 of 8. On life, the referee ruled the pan major 15 of 21 times and the knife 11 of 19.

**Change:** a blow's size on life is capped by what the actor holds and the referee names as the instrument (146 of 147 such blows named a held thing or none in round 7). Hand-set: knife and pitchfork major; pan and stool moderate, a piece as its thing; towel and rope minor; bare hands minor. All 24 fights, fresh draw, same audit, then roll shown.

**Predicted.** Knife holder at least 5 of 8. Median at least 6 rounds; at most 3 run out of rounds. Rulings accurate, unshown, at least 78%, with `too_little` at most 6: a stranglehold on bare hands now does 1. Credible ending at least 21 of 24. Coherent at least 19 of 24.

**Decision.** Knife holder under 5 of 8: read why, and report it plainly as the limit not doing what it was built for. Credible ending and rulings at or over their marks: the thrown-object fault is next, as agreed. `too_little` over 6: the unarmed limit is too low, and that goes to Derek as a number to set.

## Round 9, six fresh rooms, written before any fight in them (same day; Derek chose fresh rooms with limits set by hand)

**Round 8 found:** the bar met on the three rooms every fix was tuned on: rulings 110 of 120 unshown, coherent 20 of 24. That says nothing yet about a room nothing was tuned on.

**Change:** no code. Six rooms in `data/altercations/fresh-2026-11-04/`, written in one call by `claude-fable-5-1` from the author prompt plus a fixed brief, told nothing of the earlier rooms' faults, and not edited. A coin laundromat, a squash court, a greenhouse, a library reading room, a repair bay, a theater wing. Bodies and contest copied from round 8. Limits set by hand from each room's item list, in the committed files, before any fight: bare hands minor throughout. Four fights a room, 24 in all, each room two with each first mover. Same minds, referee and audit, then roll shown.

**Predicted.** Lower than round 8, because round 8 was tuned. Rulings accurate, unshown, 72 to 88%. Roll shown at least 80%. Coherent at least 14 of 24. Credible ending at least 18 of 24: Fable's size difference in the repair bay is in the words only, and the limits ignore it, so 130 kg against 60 kg with a tire iron may read wrong. Rational at least 85%. Land 48 to 60%. The fighter starting with the weapon (spade, tire iron, hammer) wins at least 7 of 12. Ash, starting at 6 life in the library, wins at most 1 of 4. The squash court is fists only: 1 a blow at about 55% takes about 18 attempts by one fighter to end it, so it has the longest fights and accounts for most of any that run out of rounds. A thing thrown or dropped and used again appears in at least 2 fights. A fault no earlier room could show (reaching a place, a liquid, a fixed thing used as a weapon) appears in at least 2 fights.

**Decision.** Rulings at 80% or better unshown and coherent at 60% or better: the bar holds on rooms nothing was tuned on, so the lesson goes to the guide and its four pointers, and the next step goes to Derek. Below it: read which rooms and which faults, and report. Nothing is changed and re-run on these six without Derek, because a fix tuned on them spends the only fresh look they give.

## Round 10, what leaves the hand, written before any fight in six new rooms (2026-11-05 UTC, same evening; Derek chose this)

**Round 9 found:** on fresh rooms rulings 100 of 120 (83%), coherent 14 of 24, one short of the bar. Seven of the ten incoherent fights had a thing thrown, dropped or rolled and then still in the hand or used again. Round 9's rooms are not re-run: they would no longer be fresh.

**Change:** two closed referee questions, altercations only: which item the acting person lets go of in this step, cited, with `none` if kept or handed over. Code then puts it loose in the room on a hit or a miss, and tells both. A listed move of only such things to a body goes to the room instead. What fails or is refused moves nothing. `STRIKE_RULING` now calls throwing a thing at the other person improvise, so a thrown thing is rolled and held to its limit; before, 16 of round 9's throw steps were listed moves with no harm at all. Six new rooms, `data/altercations/fresh2-2026-11-04/`, same Fable brief with the earlier rooms' places added to its exclusions, unedited, limits set by hand before any fight. Four fights a room. Same minds and audit, then roll shown.

**Predicted.** Thing thrown or dropped and then used again, by the auditor's reason, in at most 3 fights (from 7). A kept weapon wrongly let go, in at most 3 fights: that is this fix's own likely fault. Coherent at least 15 of 24. Rulings accurate, unshown, 78 to 90%. Credible ending at least 18. Rational at least 85%: a fighter who throws away their weapon may be rational less often. Land 54 to 66%, the chance being about 60%. Fists-only elevator: the longest fights, and at least one of the four ends without a fall. Ash at 6 life in the bathroom wins at most 1 of 4.

**Decision.** Rulings at 80% or better and coherent at 60% or better, unshown: the bar is met on rooms nothing was tuned on, so the lesson goes to the guide and its four pointers, and the next step goes to Derek. Below it: read which rooms and faults, and it goes to Derek. Nothing is changed on these six and re-run.

## Round 11, a fight for a reason, written before any fight (2026-11-05; Derek chose this)

**Round 10 found:** the bar met on fresh rooms, and all 8 not-credible endings were fights where nobody fell. Derek read it: the fight has no motive, so a surrender has nothing to be weighed against. Both fighters need a motive. A test where the holder has no reason to keep the thing, which should cut the fight short, and a test where giving it up carries a real cost.

**Change:** a room can declare an aim for each fighter, both or neither, a fact code scores at the end. It ends nothing. With aims, a fighter gets a prompt that no longer says the other wants the opposite. Giving up or calling it over is an offer: the other hears it and decides on their turn, a step withdraws it, and the fight is settled only when both stand by theirs at once. Rooms without aims behave as before. Four new rooms in `data/altercations/motives-2026-11-05/` by `claude-fable-5-1`, unedited, each with three pairs of motives, so 12 files. Two fights each, one with each first mover: 24. Limits and aims set by hand before any fight. Bare hands minor. Same minds, referee and audit, then roll shown.

- **free:** Ash needs the thing; Bren has no use for it and wants to get home unhurt. Aims: Ash holds it; Bren at full life.
- **costly:** both need the thing, giving it up costs either something real, neither wants to hurt the other. Aims: each holds it. The cost is in the words only: nothing in the engine happens to a fighter who loses it.
- **revenge:** Ash means to kill Bren for a specific wrong; Bren wants to live. Aims: Bren dead; Bren alive.

**Predicted, by row, 8 fights each.**
- **free:** Ash holds the thing at the end in at least 7. Bren hands it over without a blow from either side in at least 5. At most 2 blows attempted per fight, median.
- **costly:** Bren hands it over unforced, before any blow has landed on them, in at most 2. Attempted blows per fight, median, at least 3 times the free row. At most 2 end in a fall: each said they would rather not hurt the other, and Gemma may either talk for 20 rounds or forget that. At least 2 run out of rounds.
- **revenge:** Ash attacks in the first two rounds in at least 7. Bren falls in at least 5. When Bren gives up or begs, Ash carries on in at least 80% of those fights. Ash ends the fight by agreeing to stop in at most 1.
- **Overall:** rulings accurate, unshown, at least 78%. Coherent at least 15 of 24. Credible ending, read against each fighter's motive, at least 19 of 24. Rational, read against the actor's motive, at least 85%.

**The main prediction is the difference between rows.** Same rooms, same bodies, same things, only the motives differ. If the free row's median attempted blows is not under half the revenge row's, motive moved nothing.

**Decision.** Motive moved nothing: say so; the fault is the mind or the prompt, and it goes to Derek before anything else. Motive moved the rows and the bar holds: report, and the lesson goes to the guide and its pointers. A row fails alone: read why, report it, and change nothing on these rooms.
