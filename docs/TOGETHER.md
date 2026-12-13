# Together mode

Owner request, 2026-10-31. **A look, not a measurement.**

## What it is

The owner joins the NPC in the same open world, from the lab page, and works **with** it on the puzzle. One
shared world is loaded once and never reset: there are no attempts, and nothing the owner or the NPC does is
undone. Each round:

1. The page shows what the owner sees (the world rendered from engine state from the companion's own body, judged
   values hidden) and waits.
2. The owner takes a turn:
   - **Say** a line. No referee. The NPC's next observation carries `Your companion says: "<text>"`.
   - **Do** something. The owner's words are ruled by the same referee and resolved through the same
     `resolver.resolve()` path as an NPC step. The NPC's next observation carries `Your companion did: <text>`
     and what came of it, rendered from state.
   - **End** the session.
3. The NPC takes its turn under `NPC_TOGETHER_SYSTEM`: it knows a companion exists, can talk and act, and may
   be wrong. Its reply may carry `SAY:` (a line to the owner) alone or with a `PLAN:`/`STEP:`, and
   `DONE:`/`IMPOSSIBLE:` as usual; there is no `ABANDON:`.

Code checks the goal after every act, by either of them. A solve counts only through the same whole-attempt
check (and, on the NPC's `DONE:`, the same closing review) the measured loop uses, with the owner's acts in the
list as `Your companion: <text>`. The loop is `runTogether` in `src/loop/together.ts`, played through
`playTogether` in `src/cli/play.ts`. The measured prompts are unchanged; `runProblem` was refactored, with no change
in behaviour, so its whole-attempt check and closing review (`judgeWholeAttempt`, `reviewFinished`) are shared.

Because nothing resets, a whole-attempt check that vetoes leaves the goal holding in the world. The same record is
never voted on again: the check re-runs only once the acts have grown (a refused act adds none), and after a veto
a later solve must win three of three, as in `runProblem`. A `DONE:` (or the end of the rounds) with the goal
holding and no act since the veto re-judges nothing; the NPC is told the judgement stands.

Steps are counted across both people. `npc-turn` and `human-wait` records carry the number the next act will take,
and every referee exchange is logged under it, so an exchange joins its `step` or `human-turn` record.

## How to start it

`npm run lab` (ask Derek first: the first job loads Gemma on the GPU host). Describe a situation, check it until it
passes, then press **Join in** instead of **Run the engine**. Type in the box and press **Say**, **Do** or
**End**; the buttons are live only while the NPC is waiting on you.

On the wire: `POST /api/together {token, referee}` streams ndjson (first `{type:"session", id}`, then every log
record, `{type:"awaiting", round}` whenever the seat waits, last `{type:"done", result}`);
`POST /api/together/turn {session, kind, text}` answers 202, 409 when that session is not waiting for a turn,
400 on a bad kind or text outside 1 to 1000 characters. It shares the lab's one-job lock with `/api/check` and
`/api/run`.

## Why it is not a measurement

Every number this repository has (tuning 18/24 on engine state, the held-out sets) comes from runs with nobody
else in the room. Here the owner's words and acts are an uncontrolled input to every NPC turn; a solve says the
pair got there, not that the NPC did. Nothing from a together session goes into a report.

## Who acted (B1, 2026-10-31)

Plan step B1 (`PLAN-2026-10-31-REFEREE-AND-ARCHIVE.md`, D2). Before it, the referee was told of one person only and
ruled the owner's acts as the NPC's (the look on 1633).

- **The companion has a body.** `loadWorld(world, { companion: true })` adds a second character, world id
  `companion` (reserved: a world that uses it cannot take one), standing in the scene with the NPC. A thing can be
  in its hands; "I hand you the wire" is a `move_to` between the two bodies. A thing in either one's hands is at
  hand for both (they stand together); the actor decides only whose hands a thing picked up to do a step ends in.
- **Every resolution names who acted.** `resolveSafely` passes the actor's engine id as `resolve({ actor })`
  (run-dmcp issue #40, already published; no engine work), on the failed attempt that remembers a refusal too. A
  closing review's settlement names none: it is the world's own. The companion's effect parameters carry
  `actor: "companion"`; the NPC's parameters are unchanged.
- **The referee is told who acts.** With a companion in the world, the step input (and its confirmation) has an
  `ACTOR:` context line, and `companion` is a key wherever the person is. `REFEREE_VERSION` is step-v12. Solo there
  is no line and no key, so every measured run's referee input is byte for byte step-v11's: a test pins its hash, and
  `npm run score-referee -- --dry` sends all 145 B0 rule trials the logged prompt unchanged. B1 changes no scored
  input, so it has no B0 re-score of its own.
- **Each sees from its own body.** The NPC's view says `Your companion is holding: ...`; the owner's view
  (`renderState(..., { viewer: "companion" })`) is the same world with the two swapped.
- **Logs say so.** `together-start` carries `companion: true`; the referee set's restore rebuilds the body, and
  replays the companion's acts as the companion's, only for such logs. The 2026-10-31 look predates it and is
  restored as it was played.

## Earlier rulings (B2, 2026-11-01)

From `REFEREE_VERSION` step-v13, each step's referee reads what was already ruled in this world, oldest first, read back
from the engine's timeline (`src/referee/precedent.ts`). Here that is the whole shared session, each ruling named as the
NPC's or the companion's. In a measured run it is the current attempt only, because each attempt is a fresh game.
Carrying rulings across attempts stays a measured question, not a default.

## Known limits

- **The whole-attempt check and closing review still see one attempt.** Their prompts are unchanged ("ONE attempt
  the person made"); only the `Your companion: ` prefix on the owner's acts tells the two apart.
- **What-happened sentences speak to the NPC.** The outcome of the owner's act is told to the NPC in the second
  person ("You do it.", "You cut ..."), after `Your companion did: <text>`. The state below it is right about whose
  hands hold what.
- **The goal reads the NPC's hands.** A goal clause "at the person" holds only for the NPC's hands, never the
  companion's.
- **The session ends when nobody is there.** Closing the page or the stream ends it, and so does a waiting seat
  left idle for 15 minutes. It also ends at `MAX_ROUNDS` (20).
- **Cooperative only.** An NPC that wants something the owner also wants is the mixed world, unbuilt.
- **Round time is unmeasured.** A projection from the NPC's 2.3 s a turn, not an observed figure: each act costs
  at least one referee call, and can add a confirmation; an act that leaves the goal holding adds two or three
  whole-attempt checks, and a `DONE:` a closing review with its own confirmations, so one round can make four or
  more referee calls.
