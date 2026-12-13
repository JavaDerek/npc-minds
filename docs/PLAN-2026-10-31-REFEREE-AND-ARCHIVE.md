# Plan, 2026-10-31: archive the pre-reset repos, then serve the referee its problem

**Status (2026-11-01):** D1–D5 approved as recommended.
- **Part A is DONE.** The three repos are archived on GitHub, and their issues and run-dmcp#43 are closed. The
  folders are in the local archive, and the workspace rules, brink and npc-minds docs are updated.
- **B0 is DONE** (`docs/reports/2026-10-31-referee-b0/REPORT.md`):
  - consistency 90%;
  - flip rate on near-repeat pairs 47%;
  - agreement with the prose referee on solves 90%, with no false passes.

  **Key finding:** the referee rules on the NPC's *plan* over the world's records. In the look's pliers pair,
  state and step words are identical and only the plan differs: "fails" 5 of 5 against success 4 of 5.
  So B3 must take the plan out of the referee's input, or frame it as the actor's claim that the records can
  contradict.
- **B1 is DONE** (2026-10-31, `docs/TOGETHER.md` "Who acted"): the companion has a body at load, every resolution
  names its actor, and the referee's step input says who acts. `REFEREE_VERSION` step-v12. Solo input is byte for
  byte step-v11's (a hash test; the dry scorer sends all 145 B0 rule trials their logged prompt), so B1 has no B0
  re-score of its own: the instrument every measured number used is unchanged.
- **B2 is DONE** (2026-11-01, `docs/reports/2026-11-01-referee-b2/REPORT.md`), with **no engine change**:
  `exportTimeline` and each resolution's recorded `result` are enough, once npc-minds records the whole step, its order
  and what it was aimed at. `REFEREE_VERSION` step-v13. In a world with no rulings the input is unchanged.
  - Scored against B0: consistency 88%, flip 33%, generous agreement 95%, all inside the ranges.
  - The named p7 prediction died (at least 80% predicted, 0% measured): the pair measure compares a fresh ruling with
    one anchored on the logged copy of it, so it cannot test precedent.
  - About 40% of the flip drop is noise, from pairs whose prompts did not change. Rulings got steadier only where the
    prompt moved (89% to 94%, controls 84% to 82%). Steadier is not shown to be more correct: a first ruling can now
    stick, and the set cannot detect over-anchoring.
  - Until B3 chooses the entities a step uses, the referee reads every earlier ruling in the world, not only those on
    the step's things. `readPrecedents(loaded, { entities })` is ready for B3.
- **B3 may be replaced (2026-11-01):** `docs/DESIGN-2026-11-01-REFEREE-PROCEDURE.md` proposes the referee as a procedure,
  and Derek accepted it after red team, with kill criteria set (5 points, 60 seconds, $0.25). Steps 1 to 4 of its build are done, in the loop
  behind an option, off by default. Code reads judged numbers under this option, and retries are built. Second look: four worlds, two seeds, 4 of 8 solved (the two easy worlds).
- **Step 5 first pass (2026-11-02):** of referee-declared solves the blind audit approved: procedure 50%, raw Gemma 60%, today's 27 questions on Gemma 71%. Not shown better, with or without the blind review (54%); the option stays off. Today's Sonnet: 66%. Gemma on today's questions at least matched it, inside the noise.
- **Next:** `docs/HANDOFF-2026-11-02-REFEREE.md`. B3 stands replaced unless the first real test says otherwise. Every referee change is re-scored with `npm run score-referee` against B0.

**Where it comes from.**
- Derek, 2026-10-31: nothing from before the 2026-10-15 reset counts as good work. It is useful only for
  lessons about what not to do, and for the odd piece that might help a referee.
- The together-mode example run (2026-10-31, 1633, solved in 5 rounds) showed three referee failures:
  - it ruled the companion's acts as if the NPC took them;
  - the same act was refused in round 3 and succeeded in round 4, with nothing changed in between;
  - it ruled a generous solve.
- The diagnosis, agreed with Derek: the NPC improved because we served it the problem on a platter. The
  referee got only guardrails on its output (closed keys, citations, bounds, votes), and almost nothing on
  its input.

**The split, agreed:** run-dmcp is the DM's notes (state, timeline, bounds, precedent records), and the
judging lives here in npc-minds. No new repo. No rename for now: the 2026-10-17 rename already left
identifiers frozen.

## Part A — archive the-prisoner, mother-of-invention and mind-seam

All three are public on GitHub. Archiving is reversible (`gh repo unarchive`). Nothing is unpublished on npm:
a published version is immutable, so anything pinned to it keeps installing.

### What depends on what (checked 2026-10-31)

| repo | depended on by | open issues | local state |
|---|---|---|---|
| the-prisoner | nothing | 11 | **1 uncommitted deletion** (`checkpoints/2026-09-23-oneact-lab/oneact-data.json`; the three others first listed here were Brink's, misread from adjacent output; corrected 2026-10-31) |
| mother-of-invention | the-prisoner only (`0.1.2`) | 1 | clean |
| mind-seam | the-prisoner (`0.5.0`) **and Brink (`0.5.0`)**, brink's rival mind: `Mind`, `Proposal`, `SILENT_MIND`, `scriptedMind`, `createLocalMind`, `coerceProposal` | 1 | clean |
| run-dmcp | — | #43 "opt-in reports of misread intents" waits on a Prisoner human game; #44 is unrelated | clean |

### Steps (each in its own repository, as root rule 3 requires)

**A1. the-prisoner**
- Settle its one uncommitted deletion (D3: discarded, i.e. the file restored, 2026-10-31).
- Add an "Archived 2026-xx-xx" note at the top of the README.
- Close its 11 issues with the comment "archived, superseded".
- Archive the repo.
- The note is public, so it must not name npc-minds or any private path. Wording: *"Superseded. The
  approach here (one model call per turn, with no loop) was replaced; this repository is kept read-only as a
  record."*

**A2. mother-of-invention**
- Same README note, close its 1 issue, archive.

**A3. mind-seam** depends on D1.
- Recommended: archive it, and brink stays on the published `mind-seam@0.5.0` exactly as now. That is zero
  code change.
- brink's CLAUDE.md (line ~302) then says the package is frozen and archived, not shared infrastructure.

**A4. run-dmcp**
- Close #43 with a pointer to this decision.
- Check `engineVocabulary.test.ts` and CLAUDE.md for the-prisoner as a named consumer, and reword what the
  archive makes untrue. The engine's admission test still holds without it: npc-minds is now a real caller of
  `createTurnReader`, `createResolver`, `improvisedRulingMechanic` and `evaluateConditions`.

**A5. The owner's workspace rules** (a file outside every repository; edited in place)
- Change "eight repositories" to the five active ones, plus an "Archived" note.
- Remove the-prisoner from the consumer list, and drop mind-seam's and mother-of-invention's paragraphs.
- Change the authoring-guide "five homes" to four: drop `the-prisoner/CLAUDE.md`.
- Hard rule 2 loses the checkpoint runner. It keeps Adventurer's loader.

**A6. Local folders:** move the three folders out of the workspace to a local archive folder (D4), so the editor and
every session stop reading them as live.

**A7. Docs that point at them** need rewording:
- Brink's repository: `CLAUDE.md`, `docs/C4.md`, `docs/OPEN-WORLD-RULINGS-DESIGN.md`;
- npc-minds: `CLAUDE.md`, `docs/ARCHITECTURE.md` (the "mixed world: The Prisoner" row and §7 step 3),
  `docs/DESIGN.md`.

  Comments in npc-minds' source saying a pattern was copied from the-prisoner stay: they are provenance.

**A8. Memory:** the Prisoner memories are already marked history (`pre-oct-15-work-presumed-bad`). Retire the
ones that now say only "start here" for a dead repo.

**Mined before archiving, as candidates to RE-TEST, never as findings:**
- the September referee sweep's observation that the target question (which object an act is aimed at) was
  the referee's weakest call;
- the "read in two passes (describe, then map)" idea.

Both bear directly on B3 below. They are listed in B0's prediction as hypotheses.

## Part B — serve the referee its problem

### What exists already (correcting the 2026-10-31 conversation)

- **Who acted: the engine already has it.** `resolve({ …, actor })` (issue #40) records `actor` on the
  resolution's causes. npc-minds never passes it, and the world has one person entity, so the companion has
  no id to pass. **No engine work.**
- **Precedent: stored, never read.** `improvised.ts` says it outright: *"`precedentKey` is stored only.
  Finding an earlier ruling with the same key, and reusing it, is a later step and not built here."* Listed
  effects and failures carry no precedent key at all. So a useful precedent is "earlier rulings that touched
  these entities", not just matching keys.
- **Relevant facts: code cannot choose them.** Deciding which entities a step touches is reading its
  meaning, which CLAUDE.md forbids code to do. It must be a model call: a narrow first question answered in
  closed keys (entity ids) with citations. It is the same kind of call the referee's target and instrument
  keys already make.

### Steps

**B0. Measure the referee first.** Prediction committed before anything changes (D5).
- A referee set built from logged rulings:
  - consistency (the same act on the same state, asked N times, plus near-repeats such as today's round
    3 vs round 4);
  - actor confusion (companion acts);
  - generous solves (prose-check, as in `JUDGE-AGREEMENT.md`).
- Score the current referee on it.
- Scripted for tests; the live scoring runs on the cloud chair (Sonnet) only, so the GPU host is not needed.

**B1. Who acted** (npc-minds only).
- Together mode gives the companion its own person entity at load (D2), placed with the NPC.
- Every resolve passes `actor`.
- The referee's step input says who is acting.
- This needs a referee prompt change, so `REFEREE_VERSION` is bumped. See the measurement rule below.

**B2. Precedent** (engine first if needed, then npc-minds).
- First check whether `changesWithin` / `exportTimeline` already let a caller find "earlier resolutions
  touching entity X, with their cited act and outcome" (root CLAUDE.md: before mirroring, check whether the
  other side already publishes it).
- If they do: npc-minds reads them and nothing is built in the engine. **(Checked 2026-11-01: they do, given what
  npc-minds writes to each resolution's `result`.)**
- If they do not: run-dmcp gains a generic read, for example
  `precedentsFor(gameId, { entityIds?, precedentKey?, mechanic? })`, test first and released. npc-minds pins
  the new version and is its first real caller.
- The referee's step input then gets: *"Earlier rulings in this world on these things: (act, ruling,
  outcome)…"*.
- In the measured loop each attempt is a fresh game, so precedent works within an attempt only. Whether to
  carry it across attempts is a measured question, not a default.

**B3. The platter: two calls** (npc-minds).
- Call 1 asks only: which entities does this step use, and who acts? Closed keys are entity ids, with
  citations.
- Call 2 rules on that step, given only those entities' facts, declared properties and constraints, plus
  B2's precedents for them, instead of the whole state.
- This is the NPC pattern applied to the referee.

**B4. Regression.**
- Re-score the B0 set.
- Then tuning3 runs, failing cases first, then the full regression (the standing failures-first-then-
  regression rule).
- Then one together-mode look on 1633.

**The measurement rule for all of Part B.** The referee is the chair of record that every NPC number was
measured with. Any referee change can move NPC scores (18/24, held-out results) in either direction. So every
B step bumps `REFEREE_VERSION`, and NPC numbers from before and after are not compared as if the instrument
were the same (D5).

## Decisions for Derek

| # | Question | Recommended | What it decides |
|---|---|---|---|
| D1 | mind-seam: brink still imports it | **Archive it; brink stays on the published 0.5.0 pin** (vendor the few pieces into brink later only if it changes) | Whether A3 involves any brink code |
| D2 | Together mode: does the companion get its own body? | **Yes, its own person entity at load, with its own reach** | Whether B1 is a world-schema question. If load-time only, no new schema version |
| D3 | the-prisoner's uncommitted deletion (one, not four: corrected) | **Discard it** (a lab data file; the repo is being frozen) | What the archived repo's last commit holds |
| D4 | Where the local folders go | **A local archive folder outside the workspace** | Whether sessions keep reading them |
| D5 | Referee changes move every NPC number | **Accept it: B0 sets a new referee baseline, and NPC numbers are re-baselined after B4** | Whether Part B may touch the referee prompt at all |

## Order

Part A and B0 do not depend on each other and can run side by side. B1 then B2 then B3 then B4, in order.
Engine work, if B2 needs any, lands and is released before npc-minds uses it.
