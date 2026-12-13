# Overnight loop, 2026-10-18 → 19 (Derek asleep; started with `/loop`)

**On every wake: read this file, then `docs/reports/2026-10-19-overnight/STATE.md`, and continue from STATE's
"next" line. Update STATE (and commit) after every step that changes anything.** This file is the authority; if
context was compacted, nothing else is needed.

## What the night is for

Held-out 2 stopped at 3 pass / 4 miss of 7 under Derek's rule (`docs/reports/2026-10-18-overnight/HO2-PREDICTION.md`):
on fresh problems the engine lost three that prose solved 2/2. The night improves the engine **generically** on a
bigger tuning pool, then measures it **once** on a fresh, never-read held-out set. Morning deliverable: an honest
held-out-3 score against 90% of prose, and a report of what changed and why.

## The sets (src/sets.ts)

- **Tune on (may read, diagnose, re-run freely):** `tuning` (24), `tuning2` (48, drawn tonight), and the **7 played
  held-out-2 problems** (1825, 685, 1152, 1821, 399, 1037, 2084).
- **Never read, never tune on:** `heldout3` (24) -- not its problem texts, worlds, audit quotes or run logs before
  its one play; status output only (ids, lesson ids, counts). Also the **17 unplayed held-out-2 problems** (a reserve;
  untouched tonight). Never screenshot a ChatGPT reply that contains held-out-3 JSON.

## Derek's standing permissions for tonight (given 2026-10-18 ~21:45)

1. The 4090 all night, **only through GPU custody** (a lease of 21G for the run's length, held as npc-minds), Gemma
   only. Exit 75 = refused: retry every 15 min, work offline meanwhile. Never touch the other tenant's own pause/run
   controls. The other tenant was already on cloud.
2. Generic code fixes, test-first, never tuned to one problem.
3. New ledger lessons and re-authors through ChatGPT in Derek's Chrome (tabs in the Claude group).
4. **One** final play of held-out 3 under the 90% rule, nothing fixed from it.

**Not permitted (park for morning in STATE "for Derek"):** pushing anything; owner rulings on failing worlds;
changing a chair's model; deleting data; anything in public repos; re-reading held-out 3.

## Phase A -- author tuning2 + heldout3 (until done)

Chats and their batches: `data/paste/CHATS-2026-10-18.json` (A = heldout3 1-4; B = tuning2 1-3; C = 4-6; D = 7-8). In
each chat, batches are sequential: when a reply finishes, save it by the page's **Copy** button + `pbpaste` (never by
reading the page), `npm run paste -- import <set> <n> <reply> --model "GPT-6.1 Sol Max"`, then paste the next batch.
A pending world gets `batch-N.retry-K.prompt.txt` -> paste into the SAME chat. Copy-button recipe: JS finds the last
`button[aria-label="Copy"]`, scrolls it to centre, returns its rect scaled by 1551/innerWidth; click there.
Then `npm run audit-worlds -- <set>`; `npm run paste -- reauthor-failed <set>` -> each request in a NEW chat;
import-reauthor; re-audit. **At most 3 re-author rounds per set.** After that:
- tuning2: worlds still failing are **excluded from tuning runs** (list them in STATE); never hand-fixed.
- heldout3: if any world still fails, it is **not played**; the final score is over the playable worlds, with the
  prose bar computed on those same worlds; the unplayable ones go to Derek.
Then the **prose baseline** for both sets (`OUT=out-<set>-2026-10-19 bash $OWN_RAW/npc-minds-runners/prose-ho.sh <ids>`,
detached, from `$OWN_RAW/2026-10-15-npc-screens/screen`; for heldout3 read only the summary counts).

## Phase B -- the loop (repeat until the final-play start time)

1. **Diagnose before fixing** (failures first): for each miss in the tune-on pool, classify from the run log and a
   prose check of the failed attempts: (a) world file (an authoring fault: a lesson + re-author, tuning sets only),
   (b) judge/engine (the referee, review, rulings, observation, mechanics), (c) Gemma's plan (prose fails it too --
   a fair loss; no fix). Write each diagnosis to `docs/reports/2026-10-19-overnight/DIAGNOSES.md`.
2. **Pick the largest class of (a)/(b)** -- a fix must cover a class (two or more problems, or a mechanism), never one
   problem. One-offs become ledger lessons, validator rules or tests (fix the class, not the instance).
3. **Fix test-first**; measure offline (replays of recorded attempts) before any GPU time where possible.
4. **Commit a prediction** (`docs/reports/2026-10-19-overnight/R<n>-PREDICTION.md`), then **re-run only the failures**
   (`MAXMISS=99 bash $OWN_RAW/npc-minds-runners/runmiss.sh <run> <set:id>...` under a custody lease; it
   prose-checks every solve and logs a running score). Then a **regression sample** of 8 previous passes. A fix that
   loses a previous pass in regression is reverted unless the loss is a prose-confirmed false pass.
5. Record results in the prediction file; commit; update STATE. Stop iterating on a class after 2 failed fixes; write it up.

First iteration: play the whole tuned pool once for a baseline (tuning2's 48 never ran; tuning's 22 audit-failing
worlds are stale -- play tuning as-is, the gate refuses it, so play tuning2 + the 7 HO2 problems; tuning's last
score, 20/24, stands as recorded).

## Phase C -- the final held-out-3 play (start by 05:00 Chicago at the latest)

`## heldout3 sign-off` in docs/audit/SIGNOFF.md (written on Derek's 2026-10-18 instruction: final play authorised;
state how the worlds were audited and which, if any, are not played). Prediction committed first. Target = ceil(0.9
x prose solves on the playable worlds); `MAXMISS = playable - target`; `runmiss.sh` stops at the first impossible
point. Nothing fixed from it.

## Hard rules (unchanged)

TDD; no live model call in tests; never pattern-match meaning; prediction before every run; failures first then
regression; held-out never tuned on; Gemma only through custody; DMCP_DB_PATH scratch only; commit often with the
attribution line; one problem at a time on the card; announce (in STATE) the moment a predicted number is dead.
zsh does not word-split unquoted variables: use `${=VAR}` or arrays when passing id lists.

## Morning

Write `docs/reports/2026-10-19-overnight/REPORT.md` (held-out-3 score vs 90% of prose, every fix and its measured
effect, diagnoses by class, what is parked for Derek), update the article brief (outside this repository;
no private names) and memory, unload Gemma, leave the card to custody. Stop the loop.
