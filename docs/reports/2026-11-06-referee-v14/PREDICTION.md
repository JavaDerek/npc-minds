# Referee step-v14 -- prediction (committed before any live scoring, 2026-11-06)

**Why.** Derek, 2026-11-06: let an improvised act carry a consequence, as a listed one already can, so a cost can be
ruled; replay before trusting it. One improvised ruling moves all its values one way, so the 2026-11-05 summit smoke
ruled sending brigades to a neighbour's border as raising both sides (`docs/reports/2026-11-05-summit-pilot/`).

**Change.** One question. The consequence question was "For attach, detach, bend, cut, extend, move_to or insert: does
doing it, as the step describes, also change one of these values?"; it now begins "For improvise, or for ..." and adds
"such as what doing it costs whoever does it? For improvise, a value it changes the other way from the values it
names." Nothing else in the input moved: the hash pins put v13's question back and match (26684fe).

**Same set, same repeats, same chair** as B2: `data/referee/cases.json`, 50 cases, `claude-sonnet-5-5` through the
keyless CLI. The dry run asks 188 calls. Every rule case's prompt changes (the question is in all of them). Reviews and
whole-attempt checks do not ask it, so their input is unchanged: they are the noise control.

## What this set can and cannot show

It is MacGyver: physical puzzles with few declared values, where an improvised act almost never has a stated cost. So
it can show **harm** (consequences invented where the step states none, or rulings knocked off what they were) and
cannot show that a cost gets ruled when it should. The summit pilot shows that.

## Predicted

| measure | B0 | B2 | point | range | why |
|---|---|---|---|---|---|
| consistency (category a) | 90% | 88% | **88%** | 82-97% | one question of about twenty moved; it should not move the ruling key |
| near-repeat flip rate | 47% | 33% | **33%** | 22-42% | as above |
| generous-solve agreement | 90% | 95% | **92%** | 80-95% | input unchanged: noise |
| improvise trials carrying a consequence | 0 of 19 | 0 of 17 | **10%** | 0-25% | new: the question now reaches them; most MacGyver improvises state no second change |
| listed trials carrying a consequence | 12 of 88 | 5 of 94 | **10%** | at most 25% | the added "such as what it costs" could pull more |

The two new measures are computed from `results.json` after the run: a trial counts when its `ruling` is `improvise`
(or its `outcome` starts `listed`) and its `consequenceValues` is not empty. Every improvise trial that carries one is
then read by hand against its step, for whether the step's own words state that second change.

## Decision

- **All in range:** step-v14 is the referee for the summit pilot (Derek chose the small pilot first).
- **Improvise or listed consequences above 25%,** or a range above dead: v14 does not go into the pilot. It goes to
  Derek with the cases, since the referee is the instrument every other result is read with.

## Stopping rule

One driver, serial. The first infra failure stops the run and the report says what ran. A range that becomes
unreachable is announced at that case and recorded in the report.
