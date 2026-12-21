# NPC minds — the architecture we arrived at, for any game

**Status:** agreed with Derek 2026-10-15/16 after a reset; moved here from the-prisoner on 2026-10-17 and
updated with the puzzle runs (§3a) and the owner's 2026-10-16 reordering (§7). Supersedes the "a 30B model
cannot be an ambitious NPC" verdict of 2026-09-25 (that was a design verdict, not a model verdict).
Companions in this repository: `docs/RULINGS.md` (the rule, the three regions and the four rulings, in
neutral terms) and `docs/DESIGN.md` (section one: the open-world loop on generic physical puzzles). Brink's
own build is written up in Brink's repository (`docs/PLANNER-RIVAL-OVERNIGHT-2026-10-16.md`); Brink's own levers and
magnitudes are there too (`docs/OPEN-WORLD-RULINGS-DESIGN.md`).

This repository is the single home for NPC-mind knowledge that belongs to no game. It was private until
2026-12-12, so the other repositories (the-prisoner, run-dmcp, mind-seam, mother-of-invention, Adventurer,
music-video-pipeline) never linked here; where one of them needs a lesson, it keeps its own generalised wording.

## 1. The rule (one paragraph)

Language models work at the **boundary** between the open world and a closed model; **code decides inside**
the closed model. The model's jobs: interpret what a player does and says, read who the player is (from words
as well as moves), read the outside world, propose candidate actions where the action space is open, and give
decided moves a voice. The player can do anything and everything has consequences: listed acts resolve by the
rules, unlisted acts get a bounded improvised ruling remembered as precedent, and the hard stakes move only by
the rules (detail: `docs/RULINGS.md`).

## 2. Three kinds of world, three shapes of mind

| world | example | who proposes | who decides | measured |
|---|---|---|---|---|
| **Open** — no closed model of what an action does | improvising with objects (MacGyver-style puzzles) | the model | a **referee** judges whether it works; the model tries again with the observed consequence | prose screen, Gemma-4-31B local: **22/24** by 4 tries (Opus 5: 24/24); on engine state: **18/24** (§3a) |
| **Closed** — a small move set and an exact rule engine | Brink's rivals as built today; the 20 strategy dilemmas | code enumerates legal moves | a **planner** searches the real rules under the model's belief about the opponent | Brink: planner **59 vs 45** for today's rivals (held out); dilemmas: optimum on 2 of 3 where the model alone failed |
| **Mixed** — an open physical world *and* an opponent | **Brink as meant** (owner, 2026-11-05: open by default; a rival may propose any act a player could, and only the scoreboard is closed); an escape from a guarded room (The Prisoner was the first motivating case; archived 2026-10-31) | the model proposes a few candidate acts (it is good at ideas) | the referee rules each one inside a rolled-back probe; a planner picks among the ruled candidates against the believed opponent | **not yet built or measured** (§7, step 3) |

The single failure behind the September work: one model call per turn was asked to sit on the boundary *and*
decide inside the model *and* act, with no loop.

## 2a. The second axis: does the world wait? (Derek, 2026-10-16)

The open / closed / mixed split is about *what a mind can know about an action's effect*. The other axis is
**time and reversibility**, and it decides whether trial and error is even allowed:

| | **timeless** — a failed attempt costs nothing, the world waits | **timed and irreversible** — every attempt is a real move |
|---|---|---|
| examples | the MacGyver puzzles as measured | Brink (a clock that only moves forward); The Prisoner (rounds, suspicion, a warden who reacts) |
| retries | real, and cheap: plan-act-observe converges ("it gets there in 4 turns") | real retries are expensive or fatal; the other side answers every failure |
| where the retries go | into the world | **into imagination**: a forward model (Brink's rollback probe; a referee ruling candidate acts inside a probe) lets the mind try, see the consequence and undo it before committing one move |
| what to measure | solved-by-attempt-N | **first-try** quality, or cost-weighted outcome; Gemma's prose numbers are 18/24 first try vs 22/24 by the fourth, and only the first is a timed-world number |

This is why lookahead was the whole win in Brink (§3, finding 3): the planner moved the retries from the
world into simulation. And it is why the mixed-world mind (§2, the Prisoner row) must rule candidate acts in
a rolled-back probe before committing one: the puzzles' "try again" loop does not survive contact with a
warden. Corollaries: irreversibility also binds improvised rulings (a ruling, once applied, is precedent and
history, not a draft), and a mind in a timed world needs a horizon long enough for delayed consequences to
show (Brink: 12 turns; one move of lookahead saw every seizure as worthless).

## 2b. Many minds on a clock: the household (2026-12-21)

The case §2a left open, with no opponent: several minds in one world that does not wait, each choosing an act that takes
minutes while the others carry on. The first client project found its shape over thirteen live days, and the pieces that
are not about its own world are here as `household` in the public entry (`src/household/`; `docs/PLAN-2026-12-21-HOUSEHOLD.md`
has the inventory and the seams):

- **the loop**: whoever is free chooses, one at a time, each seeing what the one before began; with nobody free, time
  passes to the next moment something is due;
- **asking again**: a reply that is only a step of an act, or says word for word what the mind said before, is refused
  once with what was wrong; bounded, so nobody is left choosing;
- **talk**: a line is to those it names or to the room; only a line that asks something is answered at once; a
  conversation is capped;
- **memory**: a mind is told its own acts with how long each took, the one thing most of its day has gone on, and what
  was said where it was;
- **the measures**: a day is judged by counts from its records, never by reading prose.

Every one of these is decided by closed answers and comparisons (a label, a number of minutes, a question mark, the
same words), never by what a sentence means (§1).

## 3. Findings that should not have to be rediscovered

1. **Plan–act–observe with honest consequences is the mechanism** for open worlds. Feedback added 4–7 solves
   per model on 24 puzzles; the models changed approach rather than repeating (Gemma never repeated an idea).
   An observation that names only *what* was done, not *what happened*, makes the loop half-blind (the strategy
   screen's first dispatches did this).
2. **Knowing is not doing.** On strategy the model wrote a correct diagnosis ("a committed aggressor… not
   bluffing", belief 0.8) and ordered the losing move anyway. Consequence feedback, a written plan step, a
   separate decision call, listing every option, bounded thinking and full thinking all failed to fix it; a
   code planner acting on the model's *own* belief fixed it.
3. **Lookahead over the real rules is often the whole win.** In Brink a one-move planner always held (ground
   pays off later); 12 turns through the real settlement clocks beat today's rivals, and the read of the player
   then made no measurable difference — because the rival made ~3 decisions a game between two move kinds.
   A read of the player only pays when there are enough decisions and a wide enough move set for it to change.
4. **People are read from their words.** A dealmaker was indistinguishable from a quiet opportunist from moves
   alone. Beliefs must include what the player says and must allow "none of these".
5. **Never turn "unlisted" into "impossible".** (The heart-attack case, the-prisoner#16: the act never
   happened.) Improvise a bounded ruling instead (`docs/RULINGS.md` §4–§5).
6. **A forward model can be free.** Brink's planner asks the real referee and rolls the database back (a
   SAVEPOINT) — it can never be wrong about the rules. (`resolve_only` in run-dmcp is a write permission, not
   a dry run; a generic try-then-undo verb would be new engine mechanism.)

## 3a. What the puzzle runs found (2026-10-16/17, `docs/reports/`)

Section one (`docs/DESIGN.md`) put the prose screen's loop on engine state: the world is data, the referee
rules one step in closed keys, the observation is rendered from state, and the goal is a code check. Four
runs on the 24 tuning problems, Gemma-4-31B thinking off against `claude-sonnet-5-5`; prose screen on the
same 24 was 18 / 20 / 22 by attempt 1 / 2 / 4.

| run | by attempt 1 / 2 / 4 | what changed before it |
|---|---|---|
| 1 | 9 / 11 / **12** (a lower bound) | the loop as designed |
| 2 | 14 / 16 / **16** | F1, F2, transport failures retried |
| 3 | the 8 run-2 losses only: 5 of 8 solved | G1–G7, H, three worlds re-authored |
| 4 | 14 / 16 / **18** | one clean full run of everything above |

The causes, in the order they were found:

1. **The cost of state was in how the effects were sized, not in the NPC's ideas.** A listed effect did one
   discrete thing where the NPC's step meant many (cut a tarp "into strips" was ruled as one halving, eight
   times), and a step that matched a listed effect got only that effect, so its purpose — the judged value
   the goal is about — landed nowhere. Fixes: **F1** a listed effect carries a bounded improvised consequence;
   **F2** listed effects take a quantity. Both recovered exactly the problems they targeted. Not taken: more
   steps per attempt, which masks the mismatch rather than fixing it.
2. **A transport failure is never the NPC's move.** Run 1 scored 22 failed calls as malformed replies, so 12
   is a lower bound. A failure is now retried, then the problem is excluded as infra-error, never scored; every
   chair call has a hard timeout counted the same way (**H**).
3. **Mixed goals were the weak spot** (run 2: 1 of 5), where a physical condition and a judged value must both
   hold. **G1** a closing review of the finished arrangement when the NPC says DONE; **G2** one improvised
   ruling may name several values from the closed list.
4. **Refusals the fiction did not need.** **G5** an act that changes nothing recorded (moved where it already
   is, an act on the person themself) happens and is recorded unchanged; NPCs looped on the refusal. **G3**
   attach is symmetric; **G4** the person and the ground can take things; **G6** "into" a solid is contact, not
   a refusal (the NPC read "solid" as impassable and gave up); **G7** a reply that ends without a step is that
   ending, not malformed.
5. **World authoring decides problems, in both directions.** Re-authoring three worlds (a goal written as a
   method; a thing declared twice) helped one and hurt another (a car authored into the ditch it had to leave).
   Audit worlds the way answer keys are audited (§4).
6. **Composing runs is not a score.** Run 3's best composite was 20; one clean run of all 24 gave 18, with 2
   regressions among run 2's solves. What remains is run-to-run variance on three problems and three hard
   worlds.

Where that leaves the D4 bar (held out: at least 20/24 by attempt 4, at most 2 refused by the engine that prose
accepted): the refusal half is met on tuning (run 4: 0); the solve half is 2 short on tuning. Held out has not
been played.

## 4. Method — how to measure without fooling ourselves

- **The judge must be stronger than what it judges.** Referee/judge on a frontier model in the cloud; only the
  NPC is local. (A 14B referee was the ceiling for weeks in September.)
- **Calibrate the judge** against human labels, and expect the labels to be noisy too; compare models under
  one pinned judge rather than trusting absolute rates.
- **Audit every answer key before using it.** A 14K-task benchmark's keys were 40% unsound in a 30-task audit;
  its headline ("small beats frontier") was an artefact. LLM-authored answer keys (the strategy dilemmas) were
  brute-force verified before play — all 60 held. Authored worlds are answer keys too (§3a, 5).
- **Separate authors from judges and players:** scenarios written by a different vendor's model than the one
  judging, and not by the family of the model being tested.
- **Tune on one seed set; report on held-out sets** never used for anything else. Re-run on a fresh set after
  any change made in response to held-out results.
- **Pre-register each run** (a PREDICTION.md committed before it) and score one clean run, not a composite.
- **Scripted opponents are circular** if they are also the archetypes the mind believes in — always add
  opponents it does not believe in.
- **Many small bets, not one big one:** three games per hypothesis, then widen what works.
- **Check paired differences and noise** before reading a gap; most gaps between belief sources were noise.

## 5. Running minds on one 24 GB GPU (as measured 2026-10-15/16)

- **Gemma-4-31B (Q4_K_M) is the NPC model:** best local physical-puzzle solver; reads opponents reasonably.
- **Thinking off.** Thinking on costs ~8k tokens / ~200 s a turn on puzzles and overflowed the context into
  blank answers; on strategy it produced the same moves as thinking off. Gemma's thinking is an on/off switch
  natively; a budget needs two calls (capped think, then answer) or an engine with a thinking-budget control.
- **Context 8k** keeps the model entirely on the GPU; a larger context or another resident service spills it
  to the CPU and slows every token.
- Screen candidates cheaply in the cloud first, confirm the finalist locally (results matched).
- gpt-oss-20b gives up instead of retrying; Qwen thinking models loop at temperature 0.
- The card is shared: every Gemma run is scheduled with Derek and displaces another tenant's model for its
  duration (see `CLAUDE.md`).

## 6. Where the pieces live (2026-10-17)

| piece | home |
|---|---|
| the rule, short form | the owner's workspace rules, "Where language models belong" |
| the rule in full, the regions, the four rulings, improvising safely, the open/closed boundary | here, `docs/RULINGS.md` |
| this architecture, the findings, the method | here, this file |
| the open-world loop (plan, one step, referee in keys, observe from state) | here, section one: `docs/DESIGN.md`, `src/` |
| the improvised-ruling mechanic (`improvisable` with per-tier caps, confirmation on the top tier, optional precedent key on the event) | run-dmcp 0.11.0, in its own neutral vocabulary |
| the "unlisted is not impossible" lesson | run-dmcp `docs/AUTHORING-GUIDE.md`, in its own words |
| precedent lookup ("the same kind of act") | npc-minds `src/referee/precedent.ts` since 2026-11-01: earlier rulings read from `exportTimeline` and shown to the referee as context. The engine records a precedent key; nothing looks it up |
| the caller of improvised rulings | here, the open-world loop (`src/loop/run.ts`, `src/loop/together.ts`); the-prisoner was the first, and is archived (2026-10-31) |
| Brink's soft levers and their magnitudes | Brink's repository, `docs/OPEN-WORLD-RULINGS-DESIGN.md`; takes effect at Brink's Phase 3 |
| Brink's planner rival and soak | Brink's repository, `src/rivals/planner/`, `scripts/planner-soak.ts` |
| the household's general pieces (the loop on a clock, asking again, talk, memory, measures) | here since 2026-12-21, `src/household/`, in the public entry as `household`; world mechanics for it are in run-dmcp, and the house itself is the client's |
| the mixed-world mind (propose → rule in a probe → choose) | not built; its generic part belongs here, tested on a world file with an opponent |
| mind-seam, mother-of-invention | archived 2026-10-31 (pre-reset work); nothing here depends on them |

## 7. Next tests, in the order they answer the most (revised 2026-10-16/17)

The previous order put the Prisoner's mixed-world mind first. **The owner overruled that on 2026-10-16:**
prove the pattern on generic puzzles first, with a cloud referee, so the result is repeatable rather than
tuned to one game. So:

1. **Open, timeless, on engine state** (section one, in progress). Tuning stands at 18/24 by attempt 4 (§3a).
   Next is the owner's call between more tuning against the remaining losses and the one held-out run, which
   is played once and scored against D4.
2. **Timed variant on the same worlds** (DESIGN D5: only after step 1 passes): one real attempt, retries moved
   into a rolled-back probe. Measures first-try quality, the number that transfers to timed worlds (§2a).
3. **Mixed world:** propose → rule-in-probe → choose, against an opponent, on a world file built for it. This is
   Brink's rivals as meant (owner, 2026-11-05): next after the trait sentences are settled. The 2026-11-04/05 altercations are
   its body (two minds, one open world, ruled by the referee, settled by code), without the planner or the probe. (The
   archived Prisoner's cell was the first motivating case, and its "described but never executed" routes are the
   question to re-test, not a result to build on).
4. **Belief from words** in Brink: feed the player's own turns (calls, offers, threats) to the belief; does a
   read start beating "no read"?
5. **Improvised rulings:** the crank-call and heart-attack cases, consistency across repeats, and a property
   test that no improvised ruling ever moves the hard stakes. (The archived Prisoner's suspicion arm was never
   measured.)
