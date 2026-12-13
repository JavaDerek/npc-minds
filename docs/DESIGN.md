# Section one: MacGyver on the engine — the repeatable open-world NPC pattern

**Where this sits:** npc-minds is the home for NPC-mind work that belongs to no game, across open, closed and
mixed worlds (`docs/ARCHITECTURE.md`; the rulings are `docs/RULINGS.md`). This document is its first section,
the open world on generic physical puzzles. Its decisions (§8) are unchanged by the repository's wider scope.

**Status:** design, 2026-10-16; all §8 decisions answered by Derek the same day. Nothing built yet.
**Why now:** Derek's correction of 2026-10-16: prove the pattern on generic puzzles before any game, with a
cloud referee, so we end up with something repeatable rather than tuned to The Prisoner. This replaces
the order in the architecture doc's §7 (then `the-prisoner/docs/NPC-MINDS-ARCHITECTURE.md`, now
`docs/ARCHITECTURE.md` here), which put the Prisoner first.

## 1. What we already know, and what we don't

The 2026-10-15 screen (raw material in `$OWN_RAW/2026-10-15-npc-screens/screen/`, private, not a repo) ran 24 solvable,
unconventional MacGyver problems with **prose in, prose out**: the NPC described an attempt, a pinned
Claude referee (`claude-sonnet-5-5`, prompt v2, "sensible practical person") said whether it worked and
narrated what happened, and the NPC got up to 4 tries. Local Gemma-4-31B, thinking off: **18 / 20 / 22 of
24 solved by attempts 1 / 2 / 4**; Opus 5 got 24.

What that does **not** show: whether the NPC still succeeds once the world is **state** instead of a
referee's paragraph. A game needs that state to persist, so that other characters can see it, rules can
read it and the next turn starts from it. The screen never ran through the engine, so it isn't yet a
pattern any game could reuse. This design is the step that turns it into one.

## 2. The pattern, in one paragraph

**The world is data the engine holds; the NPC thinks in prose and acts one operation at a time; a stronger
model referees each operation against that data; code reads the outcome from state.** Concretely: the NPC
writes a plan in prose (it is good at ideas), then commits ONE concrete step as an intent. The referee rules
that step against the declared world: a listed effect, an improvised ruling on a declared-improvisable
property, flavour, or an attempt that cannot work and fails visibly. The engine resolves it through its one
write path. The NPC's next observation is **rendered from the engine's state**, not the referee's prose, and
whether the goal is reached is a **code check on state**. Repeat until solved, the NPC says impossible, or
the attempt budget runs out.

## 3. A problem as an engine world

Each MacGyver problem becomes a world file:

- **Entities:** the person, each listed item, and the things the problem is about (the vent, the key card).
- **Declared properties per item:** generic physical properties that matter for improvising, such as
  length, rigidity, bendable, sticky, cutting edge, hollow, attached-to and location. They are authored from
  the **problem text only, never from a solution**, so the world doesn't leak its own answer.
- **Goal:** a declared condition on state (for example, the key card's location is the person), checked by
  code. The engine already has declared conditions (`conditions_at`, run-dmcp#41).
- **Improvisable:** which properties may receive bounded improvised rulings (0.11.0), so a use the author
  didn't anticipate can still land somewhere.

The key risk is the authoring step. If the declared properties are too narrow, solutions that worked in
prose get refused, and we'd be measuring the author rather than the NPC. Two guards:
- **Count it directly:** an engine-refused-but-prose-accepted rate (§6).
- **Audit before use:** every world gets audited before play, the same way every answer key does
  (`docs/ARCHITECTURE.md` §4).

## 4. Chairs (fixed by Derek's decisions; listed so nobody inherits a repo default)

| chair | model | where |
|---|---|---|
| NPC (plan + one step) | **Gemma-4-31B** Q4_K_M, thinking off, ctx 8k | the GPU host, local |
| referee (rules each step) | **Claude**, pinned by id (screen used `claude-sonnet-5-5`), keyless CLI | cloud |
| world author | a **third family**: neither Claude (the judge) nor Gemma (the player) | cloud |
| goal check | **code** | engine |

The GPU host is shared with another tenant, whose production model is resident. Gemma replaces it on the card, so
every run has to be scheduled with Derek or wait until the other tenant has moved to the cloud. We don't evict a
production model silently.

## 5. The loop (timeless world first)

```
observe(state)  ->  NPC: prose plan + ONE intent
intent          ->  referee (Claude): ruling in keys + cited words
ruling          ->  engine resolve (listed / improvised / flavour / failed attempt)
state           ->  goal check (code)  ->  solved? else next turn, up to the budget
```

The budget is per attempt, not per step. An attempt can take several steps (bend the hanger, tape it to the
selfie stick, lower it), and it ends when the NPC declares it done or abandons it. That keeps the screen's
"solved by attempt N" comparable.

## 6. How we will know (pre-registered before any run)

- **Primary:** solved by attempt 1 / 2 / 4 on the engine, against the screen's 18 / 20 / 22.
  "Reproduces" means within noise, so the bar should be no more than 2 below at attempt 4. The exact
  number is D4.
- **The cost of state:** problems the prose referee solved that the engine path refuses, each one labelled
  by which layer would fix it: world authoring, the effect vocabulary, the referee or the NPC.
- **Held out:** the 24 screen problems are now the **tuning set**. The report uses a fresh,
  never-touched sample of MacGyver's solvable unconventional problems, drawn by seed before anything is
  built.
- **First-try** is reported alongside, because it is the number that transfers to timed worlds (§2a of the
  architecture doc).
- The referee is calibrated once more against MacGyver's human labels (the screen's calibration harness
  exists), and the same pinned referee is used for every arm.

## 7. What this becomes afterwards

If it reproduces, the loop is the reusable thing:
- **Timed variant:** the same worlds with one real attempt and retries moved into imagination (rule a
  candidate step in a rolled-back probe first). That is the bridge to the Prisoner and Brink, which are
  both timed.
- **Game content:** the Prisoner's cell and Brink's board are then just two more world files with an
  opponent added, not separate designs.

## 8. Decisions (answered by Derek, 2026-10-16)

- **D1 home:** this repo (named `open-world-npc` until 2026-10-17, now `npc-minds`), a small TypeScript
  consumer of the **published** run-dmcp at an exact pin, like the others. It belongs to no game. The owner's
  workspace rules list it.
- **D2 how the referee changes the world:** a small fixed vocabulary of **generic physical effects**
  (attach, detach, bend, cut, extend, move-to, insert…), plus **bounded improvised rulings** on
  declared-improvisable properties (run-dmcp 0.11.0).
- **D3 world author:** an **OpenAI model**, working from the problem text only, with a sample audited by
  hand before use. The exact model id is pinned and recorded with each world.
- **D4 success bar:** on held-out problems, **at least 20/24 solved by attempt 4**, with **at most 2**
  problems refused by the engine that the prose referee accepted.
- **D5 first scope:** **timeless only.** The timed variant (one real attempt, retries in a rolled-back
  probe) comes only after this passes.

Chairs (§4) as confirmed by Derek: NPC = Gemma-4-31B local, thinking off; referee = `claude-sonnet-5-5`
pinned by id, keyless CLI; author = an OpenAI model; goal = code. No Muse anywhere. Every Gemma run needs
the 4090 freed by its other tenant, so ask Derek before each one.

### Step-1 follow-ups (answered by Derek, 2026-10-16)

- **Attempts:** each of the 4 attempts starts from a freshly loaded world (timeless), with at most 8 steps per
  attempt. Kept.
- **Improvisable goal values are allowed in puzzles.** The authoring guide's rule that values deciding the
  outcome are never improvisable protects an opponent's stakes from moving by a ruling. In a puzzle, the
  referee's judgement is the point (the leaking vase: no listed effect seals a leak). This should become a
  stated exception in run-dmcp's `docs/AUTHORING-GUIDE.md` once the pattern has been measured.
- **Author model:** `gpt-5.5-2026-04-23`, a dated snapshot pinned by id.
- **Audit:** Derek audits **6 of the 24** authored held-out worlds by hand before any play, each shown with
  its problem text beside it and anything that looks like a leaked solution flagged.

### After tuning run 1 (Derek, 2026-10-17)

Run 1 scored 12/24 by attempt 4 against prose's 22 (`docs/reports/2026-10-16-tuning-1/RESULTS.md`). The losses
were in the effects layer, so two fixes go in before run 2, on the tuning set only:
- **F1:** a step may carry a listed effect **and** a bounded improvised consequence on a declared improvisable
  value.
- **F2:** listed effects take a quantity (cut into N pieces, attach several), so one prose step is one ruling.

Not taken: F3 (more steps per attempt), because it masks the mismatch rather than fixing it.

### Authoring lessons become a ledger (2026-10-17)

Five times during tuning a faulty world was fixed by a one-off re-author note pasted to the author
(`data/paste/tuning/reauthor-1` to `reauthor-3`), and each note fixed that one world only. Of the six lessons
those notes and the draft-1 batch taught, only one (a goal must be reachable) had become a validator rule and
a prompt line; the other five were never applied to the next world. Derek caught it. The fix, on the §3
authoring step:

- **`data/authoring-lessons.json` is the one home for an authoring lesson** (L1 to L6). Each records its
  prompt text, its source (problem ids, date) and how it is enforced: a validator rule, an audit checklist
  line on every audit page, or both.
- **The author prompt is generated from it.** `AUTHOR_SYSTEM` is the base text plus every lesson; the
  version is `draft-3` plus the ledger's hash, so a world's provenance says which lessons it was authored
  under.
- **New validator rules, structural only** (never prose): a goal already true as loaded is refused, and an
  item and a place sharing an id is refused (L3, L2); a goal at an improvisable value's exact maximum, and an
  `all` goal judging two values on one entity or more than two in all, are warnings (L6), because each is
  usually a fault but can be the honest aim. `docs/world-checks.md` lists which current worlds trip them:
  none is refused, and 27 of 48 warn. Run 4 solved 8 of the 11 warned tuning worlds, which is why these stay
  warnings and do not become refusals.
- **A re-author request cites lesson ids only** (`npm run paste -- reauthor`), and a new correction enters
  the ledger first. The worlds already authored stay as they are; the new prompt applies from the next one.
