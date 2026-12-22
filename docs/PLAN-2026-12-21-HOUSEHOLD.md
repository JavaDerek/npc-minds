# Plan, 2026-12-21: the household, a world on a clock with many minds

**Status (2026-12-21):** the general pieces are built and tested here (`src/household/`, 62 scripted tests, and the entry's list held by its test) and are in
the public entry as `household`. **Not pushed and not published yet.** Both wait on one gate: the first client's
held-out day (a date and seed it never tuned on) has to bear the shape out. Whoever runs that day decides; if it does
not hold, this stays unpublished and the reason is written here.

**Why.** The first client project of this repository (owner, 2026-12-14) is a household simulation, called "the farm"
below: a few people at home, each a mind, choosing what to do through a day that runs on a clock. It was written
before this repository was public and is this repository's pattern written a second time: a mind says in prose what it
does next, a second seat rules that in closed keys, run-dmcp resolves it, and the next observation is rendered from
engine state. Thirteen live days found a set of fixes that are about minds on a clock and not about that client's
house. They belong here, so the next world on a clock does not find them again.

**What a household is, as a kind of world.** `ARCHITECTURE.md` §2 has three kinds by who proposes and who decides, and
§2a asks whether the world waits. The household is the case §2a left open: **many minds, no opponent, and a world that
does not wait.** Each mind's act takes minutes; the others carry on meanwhile; a mind chooses again when its act ends,
or sooner when something reaches it (a line said to it). There is no goal to check. What is judged is the day: whether
it reads as a day, counted from the records.

## 1. The line between the three homes

Decided by the owner on 2026-12-20: **general mind pieces live here; world mechanics live in run-dmcp; the client
keeps only what is about its own world.** Applied:

| what | home | why |
|---|---|---|
| who chooses next, how time passes, the bounds on one choice | here, `src/household/clock.ts` | about any world on a clock |
| asking again after a reply that breaks a rule | here, `ask.ts`, `choice.ts` | about any seat read by labels |
| the seats' words for a person at home and how replies are read | here, `protocol.ts` | the protocol is this repository's token set (`CLAUDE.md`, "Never pattern-match meaning") |
| who a line is to, who hears it, answering at once, the cap | here, `talk.ts` | about any minds that talk |
| what a mind is told of its own day and of what was said | here, `memory.ts` | the observation's memory, rendered from records |
| the measures of a day that are about minds | here, `measures.ts` | counted from records by closed keys |
| choosing in code over one horizon | here, `choose.ts`, on `src/mind/choice.ts` | the header rule of `choice.ts`, "Worlds on a clock", made a function |
| a scripted seat | here, `seat.ts` | every chair has a scripted transport |
| cutting a lasting act short, who heard what, needs that move over time, places and ways, a fixed stock, sizes, saving a world | run-dmcp (0.12.0 to 0.15.0) | world mechanics; already moved, with the farm as first caller |
| the house, what can be drawn, the second seat's lists, the people, their needs and wants in words, pets, callers, the sky | the client | its own world |

## 2. The inventory: each module of the farm

`moves` is what is general and is now here; `stays` is the client's own. Line counts are the farm's at the commit this
was read from (its `farm/src/`, 6,140 lines of JavaScript in 24 modules).

| farm module | moves here | stays in the client |
|---|---|---|
| `day.js` (500) | the loop (`runOnClock`), the bounds (`IDLE`, `UNREADABLE`, `STEP_REFUSALS`, `REPEAT_REFUSALS`, `MOST_ASKED`, `CONVERSATION`), the seed of each request (`seedFor`), the choice asked again (`askChoice`), the other acts asked for (`otherActs`), an answer asked again (`askAnswer`), who hears a line (`hearers`), the conversation's queue and cap (`converse`) | beginning a run from a night's sleep; staging each candidate and asking the second seat again; what is recorded of an act; what lands (callers, rings, pets, who is back); the notices that are of its world (in the way, a knock, a ring, a want) |
| `mind.js` (248) | `MIND_SYSTEM`, `NAMED_RULE`, `LABELS`, `mindMessages`, `readMind`, `onlyAStep`, `askAgainMessages`, `sayAgainMessages`, `wordsOf`, `asks`, `saidBefore`, `addressed`, `REPLY_SYSTEM`, `replyMessages`, `readReply`; the label reader itself (`readLabelled`, `spoken`); being told of something (`toldSystem`, `toldMessages`) | which things someone is told of (waiting on them, a knock, a ring) as sentences from its state; being asked for a thing one holds (`WANT_SYSTEM`, `readWant`, built on `readLabelled`) |
| `observe.js` (425) | the clock in words (`clock`, `clockWords`, `dayWords`, `WEEKDAYS`, `hoursWords`), one's own acts of today (`doneToday`, `tookWords`, `doing`), most of the day on one thing (`mostOfDay`, `mostOfDayLine`, `MOST_OF_DAY`), what was said (`talkMemory`, `talkLines`, `REMEMBERED`, `HEARD`, the "to you" mark) | everything said of the world: who one is, how each need reads, the rooms and what is in them, things of one's own, the door, calls, pets, the sky, who was in the way, and the order of the whole observation |
| `report.js` (320) | `dayMeasures`: choices, unreadable, refused, cut short, said, the lines asked at once (asked, said, stopped), lines said again | every count about drawing, staging, meals, stock, the door, calls, pets, wants, waiting; the page itself |
| `choose.js` (98) | the one horizon (`chooseOverHorizon`), the question (`alternativesQuestion`), reading it (`readAlternatives`), `sameAct`, `CANDIDATES` | what a person's stakes are (`stakesOf`); living its engine forward with nobody choosing (`liveOn`) |
| `models.js` (104) | `scriptedSeat` | the Ollama seat and its preflight (it names a server); `replaySeats` (it reads the client's own turn record) |
| `inway.js` (61) | nothing yet | waiting for a place: spells and how each was settled. A candidate (section 5) |
| `motives.js` (318) | nothing yet | motivations as state. A candidate (section 5) |
| `mechanics.js` (488), `world.js` (394), `engine.js` (32), `spots.js` (77), `sizes.js` (60), `carry.js` (71) | nothing: world mechanics, whose general parts went to run-dmcp | the client's world on the engine |
| `stage.js` (227), `vocabulary.js` (231), `worlds.js` (311), `sort.js` (76), `serve.js` (165) | nothing | the second seat's lists and checks, what the house offers, the worlds a kept day is replayed in, sorting, serving a run |
| `door.js` (54), `phone.js` (113), `pets.js` (165), `sky.js` (48), `own.js` (61) | nothing | schedules and tables of its world |

## 3. The interfaces between the two

A client imports `household` from the public entry and nothing under it. The seams:

- **`ClockWorld`** (`clock.ts`): `now`, `settle?`, `free`, `nextMoment`, `pass`, `turn`, `turns`. The client implements
  it over its engine state; `runOnClock(world, { until, maxTurns })` drives it. The loop never sees a person, an act or
  a state, only ids and minutes.
- **`Seat`** (`types.ts`): `(request: { messages, format?, temperature?, seed? }) => Promise<{ text, meta? }>`. The
  client brings its own live transport; `scriptedSeat` is the scripted one.
- **`Act`** (`types.ts`): the record of an act or of a line said outside one (`who`, `start`, `end`, and the closed keys
  `line`, `say`, `to`, `room`, `motion`, `refused`, `unreadable`, `step`, `for`, `stops`, `cutShortBy`, `n`). Everything
  else on a record is the client's and is carried untouched. Memory and measures read only these.
- **`Rule<R>` and `askAgain`** (`ask.ts`): a rule is a limit and a function from a read reply to the messages that ask
  again, or null. `askChoice` and `askAnswer` are `askAgain` with the household's rules; a client with a rule of its own
  calls `askAgain` directly.
- **`converse(first, { cap, canAnswer, answer, stop })`** (`talk.ts`): the client says who can answer just now and
  records each answer; the queue, the question mark and the cap are here.
- **`chooseOverHorizon({ now, candidates, begin, liveTo, stakes })`** (`choose.ts`): the client begins a candidate in
  its engine, lives the engine forward and reads its stakes; the probe, the horizon, the worth and the pick are here.
- **Words the client parameterises**: `toldSystem(happened)` for a notice of its own world; `mostOfDay(acts, t, { resting })`
  for what its world counts as rest; `dayMeasures(acts, { counted })` for lines it counts elsewhere.

**The texts are frozen.** `MIND_SYSTEM`, `REPLY_SYSTEM`, the ask-again sentences and the memory's lines are word for
word what the client's kept days were lived with, because it replays a kept day by giving each recorded reply only to
the request it first answered. A change to any of them is a new version of the protocol, decided as one (as the world
schema id is, `CLAUDE.md`).

## 4. run-dmcp becomes a peer dependency

Until now this repository pinned run-dmcp exactly as a dependency. A client that pins a newer engine then has two
engines in one process, and `probeSync` here opens its savepoint on a database the client's world is not in (the farm
worked around it with an `overrides` entry). From 0.2.0: `peerDependencies: { "run-dmcp": ">=0.11.0 <1.0.0" }`, and the
exact pin moves to `devDependencies` (0.15.0, what the full suite is run on). The client's engine is then the only one.

## 5. What is deliberately not moved yet

- **Motivations as state** (`motives.js`): pulls that grow and rest, what comes due, naming what presses most. General
  in idea, but what meets a motivation is closed keys of the client's second seat. It moves when a second world needs it.
- **Waiting for a place settled by the minds** (`inway.js`, and the notices in `day.js`): the spells and how each was
  settled are general; the places are the engine's and the words are the client's. Lived on two days only.
- **Replaying a kept day from its record** (`replaySeats`): general in idea; bound to the client's record of a turn.
- **A household on the engine as a world file here.** This repository's own tests run the pieces over plain records
  (`src/household/__tests__/day.test.ts`, a scripted morning for two). A world file with rooms and people on run-dmcp
  would duplicate the client's `world.js` and `mechanics.js`, which the owner placed in run-dmcp and the client.

## 6. Steps once the gate passes

1. Push `main` here. Publish 0.2.0 to npm by hand the first time, then by tag (README, "Releasing"); `"private": true` is already out.
2. In the client: pin `npc-minds` at `0.2.0` exactly, drop its `overrides`, apply the change that shrinks its modules
   onto `household`, run its tests and replay its kept days to identical reports.
3. If the gate fails: nothing is pushed; the reason goes at the top of this file.

## 7. How it was checked before the gate (2026-12-21)

- Here: `npm run test:run`, `npm run typecheck`, `npm run lint` on run-dmcp 0.15.0.
- In the client, against this repository packed as it would be published (`npm pack`, installed from the file, never
  linked, and not committed there): its own test suite unchanged, one engine in `node_modules` with no `overrides`, and
  its three latest kept days replayed with no model to byte-identical reports. A replay gives each recorded reply only to
  the request it first answered, so it also proves every text here is word for word what those days were lived with.

## 8. Two optional additions for a client with days in its memory (2026-12-22, before 0.2.0 is published)

The client's world `week` (days one after another) needed two things the first cut lacked. Both are optional and change nothing
for a client that does not pass them, and no text changed:

- `since` on `saidBefore`, `askChoice`, `askAnswer` and `otherActs`: only a line said at that minute or later counts as said
  before ("Good morning" said yesterday is not refused today).
- `when` on `talkLines`: how a line's time is worded (default the clock), so a client can say "yesterday" or the weekday.

- `afterFor` on `alternativesQuestion`: a line a client adds after FOR (its STEP line, #111), so the question stays one text.

The probe counter the client keeps while it weighs candidates stays in the client, around `chooseOverHorizon`.
