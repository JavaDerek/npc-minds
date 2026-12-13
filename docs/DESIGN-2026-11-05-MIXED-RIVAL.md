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

## First look (pilot, under $2 of DeepInfra)

Fable writes four rooms, unedited: Ash and Bren lead two small neighbouring nations, at one place together for the night; an offstage third power is pressing Bren's nation; what lies about are the instruments of state (a radio to Ash's forces, an order book, a supply manifest). Ash can help Bren at a cost to Ash, take advantage of Bren, or stay out. Code adds `security` (Ash 8, Bren 2; the fight ends if one reaches 0), `resources` (Ash 8, Bren 5) and `strength` (the contest value), with the same improvisable tiers as before. Stakes: security and resources. Bren is scripted and asks for nothing: "Our border is holding, for now."

The four corners, morality 0 or 4 crossed with activity 0 or 4, each run two ways: **sentence only** (today's loop) and **decide** (this build). 4 rooms, 2 fights a cell, 8 rounds: 64 fights. It is a look, not a measurement: it says whether the mind works and whether a passive saint appears, and it says whether the room (intervention, not rescue) is enough without the build.
