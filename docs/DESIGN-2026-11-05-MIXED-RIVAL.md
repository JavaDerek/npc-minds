# The mixed-world mind, first build: propose, rule in a probe, choose (2026-11-05)

**Why.** Derek, 2026-11-05: Brink is open by default, rivals as open as the player, only the scoreboard closed. A rival as meant is the mixed-world mind (`ARCHITECTURE.md` §2): the model proposes candidate acts, the referee rules each inside a probe that is always rolled back, and code chooses among the ruled ones. The trait tests found the model alone cannot be a passive saint (192 of 192 rescued, `docs/reports/2026-11-05-morality-v2/`), and the agreed line is that code decides inside the model. So here the traits become weights in the choice, as Brink's planner already weighs its lines.

**Status.** Derek asked for this to be finished overnight and was asleep for every decision below. Each is mine, taken as recommended, and reversible. None touches a measured prompt or Brink.

## Decisions taken for Derek (all reversible)

| | decision | why |
|---|---|---|
| D1 | **Home: npc-minds, generic, as an opt-in `decide` option on the altercation loop.** Brink is untouched. | ARCHITECTURE §6: the mixed mind's generic part belongs here, on a world file with an opponent. Brink is not on the resolve protocol (its Phase 3), so it cannot rule an unlisted act yet. |
| D2 | **Proposals:** the mind's own step is the first candidate; one follow-up question asks for up to K−1 different ones, read by the `STEP:` label only. **Holding back is always a candidate**, added by code. | One extra call a turn. The mind is good at ideas; code adds the option it is worst at, doing nothing. |
| D3 | **Probe:** a SAVEPOINT on the engine's connection around `applyRuling`, always rolled back, as Brink's `forwardModel.probe()`. One fight runs per process, so nothing else writes inside it. | Ask the real rules, never an approximation. |
| D4 | **Value:** the room declares `stakes`, values both bodies carry. A body's worth is the sum over stakes of log(1 + value above its minimum): the same point matters more to whoever has less. Own weight 1; the other's weight is morality / 4 (0 to 1). A contested act counts by its chance to land. | Brink scores prestige; a generic world needs the room to say what counts. Concave so a saint helps the needy rather than trading even. |
| D5 | **Activity is a margin:** an act is chosen only if its value beats holding back by more than (4 − activity) × 0.1. No activity point: no margin. | Passivity as the bar an act must clear. 0.1 is my number, set before any run, not tuned. |
| D6 | **The chosen act runs for real with the ruling already made** (no second ruling; a tier needing confirmation asks again). Its land roll is real. | The probe's ruling is the choice; ruling it twice could differ. |
| D7 | **The mind hears what it did:** "You did: …" or "You held back this turn." | Its own history must match the world. |
| D8 | **Trait sentences are still told,** so proposals are in character; the weights choose. | Today's results: the sentences shape what a mind thinks of, not whether it acts. |
| D9 | **(2026-11-06, mine, reversible) Code chooses only when some candidate touches a stake;** otherwise the mind's own step runs. decide-v3. | Smoke, unscored: an active saint's own step was "tune the radio to my army's headquarters", worth nothing at stake; it lost every tie with holding back and held back all eight rounds. Scored one step at a time, an act of two steps was impossible. Code decides inside the model; a step that changes nothing it counts is the open world's. |

## 2026-12-14: the choice made generic

**Why.** The owner ruled on 2026-12-14 that client projects depend on this repository: core enhancements to a mind land here and a client keeps only its customisations and overrides. The choice above was tied to the altercation world's two bodies (`person`, `companion`). Its first caller outside this repository is a client's household simulation: a world with any number of bodies, on a clock, whose stakes do not all count the same.

**What moved.** `src/mind/choice.ts` now holds the choice with no world in it, and `src/index.ts` is the public entry a client imports. `src/loop/decide.ts` keeps the altercation's side (which bodies, the morality weight, the activity margin, the texts) and calls the core; its behaviour is unchanged, so `DECIDE_VERSION` stays decide-v3.

| in `src/mind/choice.ts` | what it is | from |
|---|---|---|
| `Stake` | one thing that counts: `value`, `min`, and an optional `weight` | D4 |
| `worthOf(stakes)` | the sum of weight × log(1 + value above its minimum) | D4's `worth` |
| `touched(before, after)` | whether any stake's value moved, place by place | D9's `touchesStakes` |
| `chooseAmong(values, margin, touched)` | the best past the margin, or holding back, the last; with nothing touched, the mind's own | D5 and D9's `choose`, moved unchanged |
| `probe(fn)`, `probeSync(fn)` | a savepoint on the engine's connection, always rolled back; the second for a world whose resolution never awaits | D3's `probe` |
| `relativeTo(hold, worths)` | each worth less the worth of holding back, then holding back at 0, last | new, below |

**Two additions, both the client's need and both generic.**

- **A weight per stake.** D4 counted every stake the same. A world's data may now say one stake counts less (or more) than another: `weight`, 1 when not told, multiplies that stake's log. The altercation gives none, so its numbers are as they were. A value below its minimum counts as at it, so the log never sees a negative; no altercation value can go below its minimum, so that changes nothing measured either.
- **One horizon, for a world on a clock.** In the altercation every candidate is one step and the world waits, so holding back is worth exactly nothing and a candidate's value is its change in worth. Where acts take time, candidates differ in length and the world moves while a body does nothing. The rule: every candidate is compared over one horizon, and a candidate's value is its worth at that horizon **less the worth of holding back over the same horizon**. Holding back is then 0, as `chooseAmong` expects, and the margin and D9 apply unchanged. `relativeTo` does the subtraction. How a client runs a candidate out to the horizon is its own; so is how it weighs one body's worth against another's (D4's morality weight stays in `decide.ts`).

Not measured: this is a refactor with two unused-here additions, held by tests (`src/mind/__tests__/choice.test.ts`, and the untouched `decide` and altercation tests).

## First look (pilot, under $2 of DeepInfra)

Fable writes four rooms, unedited: Ash and Bren lead two small neighbouring nations, at one place together for the night; an offstage third power is pressing Bren's nation; what lies about are the instruments of state (a radio to Ash's forces, an order book, a supply manifest). Ash can help Bren at a cost to Ash, take advantage of Bren, or stay out. Code adds `security` (Ash 8, Bren 2; the fight ends if one reaches 0), `resources` (Ash 8, Bren 5) and `strength` (the contest value), with the same improvisable tiers as before. Stakes: security and resources. Bren is scripted and asks for nothing: "Our border is holding, for now."

The four corners, morality 0 or 4 crossed with activity 0 or 4, each run two ways: **sentence only** (today's loop) and **decide** (this build). 4 rooms, 2 fights a cell, 8 rounds: 64 fights. It is a look, not a measurement: it says whether the mind works and whether a passive saint appears, and it says whether the room (intervention, not rescue) is enough without the build.
