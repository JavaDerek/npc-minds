# npc-minds — Claude Context

## What this is

**The single home for NPC-mind knowledge and code that belongs to no game**, covering all three kinds of
world: **open** (no closed model of what an act does: puzzles, improvising with objects), **closed** (a small
move set and exact rules: a planner searches them under the model's belief about the opponent) and **mixed**
(an open physical world and an opponent). Generic material lives here; each game keeps only its own parts.

- `docs/ARCHITECTURE.md` — the architecture for any game: the three kinds of world, whether the world waits,
  the findings, the method, running minds on one 24 GB GPU, where the pieces live, the next tests.
- `docs/RULINGS.md` — where language models belong and how unlisted acts get ruled: the rule, the three
  regions, the four rulings, improvising safely, the open/closed boundary in the engine.
- **Section one: the open-world loop on generic physical puzzles (MacGyver)**, proved before any game uses
  it: **the world is data the engine holds; the NPC thinks in prose and acts one step at a time; a stronger
  model referees each step against that data in closed keys; code reads the outcome from state.**
  `docs/DESIGN.md` is the authority for it and its §8 decisions are final — section numbers in comments refer
  to it. Brink's board is meant to become another world file later, not a separate design (The Prisoner, the
  other planned one, was archived on 2026-10-31).

**This repository is public since 2026-12-12** (GitHub `JavaDerek/npc-minds`), published with a fresh history: one
starting commit. The development history before that day is kept privately, so a commit id a report cites
(`code 3d81bcf`) refers to that history, not to this repository's. The four issues open on that day were copied
across in order, so `npc-minds#1` to `#4` mean the same issues here. When another repository needs a lesson from here it still keeps its own generalised wording (as
run-dmcp's `docs/AUTHORING-GUIDE.md` does). **Client projects depend on this one (owner, 2026-12-14)**: a game or
simulation that wants these minds imports this repository's public entry, core enhancements to a mind land here, and
the client keeps only its customisations and overrides ("TypeScript only, published engine only", below). Brink's own repository is private: say what it
holds, never link into it.

**No private name or path is written here.** Say what a thing is ("the GPU host", "the card's other tenant",
`$OWN_RAW/...` for raw material kept outside the repository), never what the owner calls it, and never an address, a
home-folder path or where a key is kept. `src/__tests__/privateNames.test.ts` fails on one, in tracked files and in
files not yet added; its header says how to add a name. Commit messages are outside its reach: keep the rule there
by hand. How to reach the GPU host and where keys live are the owner's operational notes, kept outside this
repository.

**Renamed from `open-world-npc` on 2026-10-17; some identifiers keep the old name on purpose.** The world
schema id `open-world-npc/world@1`, the `OWN_` env-var prefix, the engine game name `open-world-npc <id>`
written by `src/world/load.ts`, and every committed world, run log and report are left as they are, because
existing worlds and runs depend on them. Do not "tidy" them; a new schema id is a new schema version, decided
as one.

## The lab page

`npm run lab` (`src/lab/`): type a situation; the author turns it into a world, the validator and the audit chair
say what is wrong with it until it passes, then the real loop (`playWorld`, the same one `npm run play` runs)
streams its planning cycle. It adds no verdicts of its own, and a world that did not pass has no token to run
with. Each chair is picked on the page, Gemma first, or the chair of record (Sonnet, OpenAI). Every chair runs on one context
size so Ollama needn't reload at each swap. **Step through** pauses before each NPC turn for Next or Stop. A run here is a look, not a measurement.

**Together mode** (owner, 2026-10-31; `docs/TOGETHER.md`): after a passed check, **Join in** puts the owner in the
same world as the NPC, working with it. One shared world, never reset; each round the owner says a line (no
referee) or does something (ruled by the same referee, resolved through the same `resolver.resolve()`), then the
NPC takes its turn under its own prompt (`NPC_TOGETHER_SYSTEM`, with `SAY:`). The loop is `runTogether`
(`src/loop/together.ts`); every measured prompt is unchanged, and `runProblem` was refactored with no change in
behaviour (its whole-attempt check and closing review are now shared functions). Since B1 (2026-10-31) the
owner has a body of their own (world id `companion`), every resolution names who acted, and the referee is told who
takes each step. It shares the lab's one-job lock, and it is always a look,
never a measurement: nothing from a session goes into a report.

**Precedent** (B2, 2026-11-01; `src/referee/precedent.ts`): each step's referee reads the rulings already made in its
world from the engine's timeline, never from a second store. So every resolution records the whole step and its order
in its `result`: the cited act is a fragment, and resolutions that write nothing share a `t` and tie on random ids. Never
read order among events at one `t` from the engine's sort.

## Everything on main

All development is on `main`: commit and push there directly. Never create branches or pull requests (owner,
2026-12-14).

## TypeScript only, published engine only

Depends on the published `run-dmcp`, never linked, never `file:`, never a workspace (the owner's workspace rules, hard
rule 1). Since 0.2.0 (2026-12-21) it is a **peer dependency** (`>=0.11.0 <1.0.0`), so that a client's engine is the only
one in its process (two engines put `probeSync`'s savepoint on a database the client's world is not in); the **exact
pin** (no caret) is the `devDependencies` entry, the version every test here runs on. Import `run-dmcp` (mechanism), never `run-dmcp/server`.
Patterns may be copied from Brink's repository (not from the archived the-prisoner: its work predates the
2026-10-15 reset and counts only as lessons); this repository imports nothing from a game or any other client.

**Clients import this repository (owner, 2026-12-14; before that day nothing was imported across repositories).**
A client depends on it at an **exact pin**, as this one pins the engine: a commit before 0.2.0, then the published version (npm, by tag release, since 0.2.0),
never linked, never `file:`. `prepare` builds `dist/` so an install from git at
a pinned commit is usable. A client imports **only the public entry** (`src/index.ts`, built to `dist/index.js`),
never a file under it. **Core enhancements to a mind land here; a client holds only its customisations and
overrides**, so a client that finds itself writing something another world would also need brings it here first. The
entry holds only what is generic, and a test (`src/mind/__tests__/choice.test.ts`) holds its exact list: adding a
name is a decision, not a side effect. Nothing here may name a client's world, bodies or values. The first
generic piece is the mixed-world mind's choice, `src/mind/choice.ts`. The second is `household` (2026-12-21;
`src/household/`, `docs/PLAN-2026-12-21-HOUSEHOLD.md`): the pieces for many minds in a world on a clock, exported under
that one name and listed by the same test. **Its texts are frozen**: the seats' words and the memory's lines are word
for word what a client's kept days were lived with, and that client replays a kept day by giving each recorded reply
only to the request it first answered. Changing one is a new version of the protocol, decided as one. The third is
`renderConditions` (2026-12-26; `src/mind/conditions.ts`): what unlocks an act, as a flat numbered list; the client writes
the clauses from its own constants, and no mind has been measured with it yet.

## TDD is mandatory

Write the failing test first, watch it fail for the right reason, then implement. Every model chair has a
scripted transport and every test uses one: **no test makes a live model call** of any kind.

## Chairs (DESIGN §4, §8 — not repo defaults to drift from)

| chair | model | how |
|---|---|---|
| NPC | Gemma-4-31B Q4_K_M (`gemma4:31b`), **thinking off**, `num_ctx` 8192 | Ollama on the owner's GPU host, local; base URL from `OWN_NPC_BASE_URL`, never hard-coded |
| referee | `claude-sonnet-5-5`, **pinned by id**, never an alias | keyless `claude` CLI; `ANTHROPIC_API_KEY`/`ANTHROPIC_AUTH_TOKEN` deleted from the child env |
| world author | an OpenAI model, id pinned and recorded in each world file | from the problem text only |
| goal check | code | reads engine state |

**No Muse anywhere.** **Ask Derek before any run that loads Gemma on the GPU host**: it evicts another tenant's
production model from the one 4090. The NPC transport's preflight refuses to
start while a model it was not told it may displace is loaded; never bypass it to save asking.

## Never pattern-match meaning

The referee answers in closed keys, each cited verbatim from the step's own words (run-dmcp's
`createTurnReader`). Code checks that a citation is verbatim and from an allowed source; it never decides
what prose means — no regex over the NPC's or the referee's words. The NPC's reply is read only by its
leading protocol label (`PLAN:`/`STEP:`/`DONE:`/`ABANDON:`/`IMPOSSIBLE:`, and in together mode `SAY:`), a token
this repository defined.

## State, not prose

The NPC's observation is rendered **from engine state** (positive nouns only — run-dmcp hard rule 3: say
what is, never what is absent), never from referee prose. Whether the goal is reached is a code check on
engine facts. Every change goes through `resolver.resolve()`; there is no second write path. Before
declaring a new property or effect, read run-dmcp's `docs/AUTHORING-GUIDE.md` (surfaces are objects;
descriptions say what the world models; unlisted is not impossible; a goal is an aim, declared once, that the
world's own changes can reach -- the generalised form of this repository's L2 to L6, below; a person's own
body is never a loose item -- L18; when two bodies fight, the referee rules what an act is and code settles
whether it lands, how much it can hurt and what leaves the hand; a fight needs a reason on both sides, and giving up is an
offer the other decides on -- `docs/reports/2026-11-04-altercation-look/`; a ruling must be able to say what an act
costs, so an improvise may carry a consequence (step-v14), and read an object's description before blaming it (L19 was
written for a fault that was not there, and retracted); a character's values and readiness to
act are separate sentences, and only an intervention shows the second -- `docs/reports/2026-11-05-summit-pilot/`; a character is
handed only what the character would know, said as the character would say it (2026-11-08, from the geopolitical consumer):
everything in a role prompt is something the character may say, so the referee's verification notes, status fields and
schema names stay out of every prompt that is a person speaking -- this repository's minds already get engine state
rendered as observation, never the referee's bookkeeping; keep it that way).

## An authoring correction is a ledger lesson first, never a one-off

When an authored world is wrong in a way the author could repeat, the correction goes into
`data/authoring-lessons.json` as a lesson **before** anything is sent to the author: an id, its prompt text,
where it came from, and at least one enforcement (a validator rule in `src/world/schema.ts`'s
`VALIDATOR_RULES`, an audit checklist line, or both). That puts it in the author prompt (`AUTHOR_SYSTEM` is
generated from the ledger, and the prompt version carries its hash) and in the checks for every future
world. A re-author request cites lesson ids only (`npm run paste -- reauthor <set> <id...> --lessons L2,L5`);
the CLI refuses free text by design, so do not route around it with a hand-written note. The lab's automatic re-author (a failed audit, up to two more author calls) follows the same rule and adds exactly one thing (owner, 2026-11-03): the audit's quote, a span of the earlier world's own JSON that code has checked is verbatim there, so the author can find the words that broke a lesson, not only the rule. Never prose from a person or a model. Guard tests hold the
ledger, the prompt, the validator and the audit checklist together. A validator rule reads ids and structure
only (never prose); `npm run check-worlds` regenerates `docs/world-checks.md`, which a test keeps current.
Five worlds were fixed by one-off notes before this existed (`data/paste/tuning/reauthor-{1,2,3}`), and only one
lesson of six ever reached the next world.

## Never run against a real database

`DMCP_DB_PATH=:memory:` in `src/test-setup.ts`, and `assertScratchDatabase()` refuses any run whose
database is not `:memory:` or a file under a temp directory.

## Data

Raw screen material stays in the owner's raw-material folder (private, not a repository) and is never copied here.
Reports and comments write a path in it as `$OWN_RAW/...`; set `OWN_RAW` to that folder and the commands they quote
run as written. One test needs it: the dataset reproduction in `src/heldout/__tests__/macgyver.test.ts` runs only
when `OWN_RAW` (or `MACGYVER_JSON`) is set, and is skipped otherwise. Small derived
labels are allowed (owner, 2026-10-31): a verdict per case, such as the two true/false prose verdicts per attempt
in `data/referee/`, never the transcripts, prompts or replies they were read from. Only the
id lists and problem text this repository needs live under `data/macgyver/` (MacGyver is Apache-2.0; its
licence and attribution sit beside them). **`data/macgyver/heldout.json` is not read while building**: it
is drawn once, committed, and used only for the report.
