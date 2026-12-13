# Referee B0 -- prediction (committed before any live scoring)

Plan: `docs/PLAN-2026-10-31-REFEREE-AND-ARCHIVE.md`, step B0 (D5: B0 sets the referee baseline). The referee is
measured as it is today: `claude-sonnet-5-5` through the keyless CLI, REFEREE_VERSION step-v11, no prompt changed.
The ranges below are also in `prediction.json`, which the scorer reads to announce a range the moment it becomes
unreachable.

## The set (data/referee/cases.json, 50 cases)

- **a. consistency** -- 12 logged steps from step-v11 tuning runs, one per logged ruling key (fails, improvise x2,
  flavour, move_to, attach, insert, cut, prop, bend, extend, detach), each from a different world, picked in hash
  order; asked 5 times each (60 trials).
- **b. near-repeat** -- 6 pairs mined from the logs (same world, same step words, same logged state before, time
  aside; logged rulings differed), plus the look's pliers pair (step 4 refused, step 6 improvised success); each
  member asked 5 times (70 trials).
- **c. actor** -- the look's 3 companion acts, 5 times each (descriptive).
- **d. generous solves** -- 20 check-study attempts on tuning worlds (every prose reject: 5, four of them one problem,
  1887; every logged veto prose accepts: 3; 12 agreeing controls), one whole-attempt check each (2-3 calls); plus the
  look's closing review + check, 3 times (descriptive: no prose verdict exists for it).
- Every rule case was verified offline: its state restored exactly and its prompt equal to the logged one. A dry run
  (no model) made 188 calls; live I expect **about 220-260** (step confirmations on major improvises, third votes).

## Predictions

| measure | point | range | why |
|---|---|---|---|
| consistency: ruling key = the case's own majority (category a) | **88%** | 80-95% | In the logs, 194 groups of byte-identical inputs (462 rulings) agreed with their group's mode 94%; but those are mostly easy listed moves seen twice, and this sample is stratified toward the unstable keys (fails, improvise, flavour are 4 of 12 cases, against about a fifth of logged steps). Expect 7-8 of 12 cases unanimous; the splits on fails/improvise/flavour and move_to vs insert. The deciding-keys tuple (targets, instrument, destination, values, direction) lower, about 75%. |
| near-repeat flip rate: cross-member ruling pairs that differ (category b) | **35%** | 20-50% | The pairs were chosen because they flipped, but most logged flip groups are lopsided (1259 stapling: 7 attach, 1 fails), so the typical pair is two draws from one distribution with a mode near 75%: 1 - (0.75^2 + 0.25^2) = 37.5%. Pairs whose plans differ may be systematic rather than noise. Expect 2 of 7 pairs to keep different majorities; the look's pliers pair among the likeliest to flip both ways (fails vs improvise on identical step words, plans differ). |
| generous-solve agreement with prose (category d) | **80%** | 70-90% | The logged checks agreed with prose on 17 of these 20 (85%). CHECK-STUDY.md found the clean veto/prose-accepts splits systematic (668, 2011), so those stay mostly disagreed (about 2 of 3); controls hold (11-12 of 12); the prose rejects are mostly vetoed again (about 4 of 5). (4 + 1 + 11.5) / 20 is about 82%; rounded down because a single re-asked check is noisier than the logged one. |

Descriptive, no number held to: actor cases (whether the referee treats the companion's reach as the one person's --
step 5's refusal was "beyond your reach by hand"); the look's closing review (logged: achieved 2 of 3, then
works/works).

## Hypotheses carried from before the 2026-10-15 reset (to re-test, never findings)

- The September referee sweep saw the **target question** (which object an act is aimed at) as the referee's weakest
  call. If it holds here, target disagreement inside unanimous-ruling cases should be the commonest split of the
  deciding keys.
- "Read in two passes (describe, then map)": not tested by B0; it bears on B3.

## Stopping rule

One driver, serial. The first infra failure (usage limit, repeated CLI errors past the loop's own retry policy) stops
the run; the report then says what ran. A range that becomes mathematically unreachable is announced at that case and
recorded in the report.
