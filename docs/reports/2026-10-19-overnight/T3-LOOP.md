# Step 6: tuning3 -- loop to target, then full regression (Derek, 2026-10-19 morning)

Derek: "pull down 24 new problems from MacGyver, put them through the system and loop until you get our target result
percentages against those -- then regression against all your existing tests to make sure nothing got worse."

**Set:** tuning3 (24, seed 20261021, `data/macgyver/tuning3.json`). A tuning set: its problems, worlds, audits and run
logs may be read and diagnosed freely.

**Worlds:** authored by GPT-6.1 Sol Max (all 24 valid first call, with L14; written before the L7/L12 rewording),
audited by the audit chair, re-authored by lesson id up to three rounds; worlds still failing after that are excluded
and listed here (never hand-fixed).

**Target (fixed before any play):** the same rule as every held-out play -- **passes >= ceil(0.9 x prose solves on the
playable tuning3 worlds)**, a pass being a solve the prose check accepts (runmiss.sh). Prose: DeepInfra Gemma, 2 tries,
a solve in either counts.

**The loop:** play every playable world once (T3-R0); diagnose every miss (world / engine-or-judge / Gemma's plan);
fix classes only, test-first, replayed offline on the recorded attempt; prediction committed; re-run only the misses
(failures first); a problem counts as passed at its latest play. Repeat until the target holds on a **single full
play of all playable worlds** (a confirmation run -- re-running only misses can reach the number by variance alone),
or stop and report when two fix rounds in a row move nothing.

**Regression (after the target holds), nothing may get worse:**
1. the unit tests (incl. the recorded-run replays) all pass;
2. tuning2's 43 playable worlds (after its re-audit/re-author) against tonight's 35 of 43;
3. the 7 played held-out-2 problems against 5 of 7.
A lost pass counts as "worse" only if a change caused it (checked in the log, as tonight); a variance loss is recorded,
not reverted. Afterwards the one honest measurement: held-out 2's 17 unplayed problems (step 7).

## Worlds (final)
tuning3: **24 of 24 playable** after two re-author rounds. Prose solved 22 of 24 -> **target 20 of 24**.
tuning2 (re-audited under L14 + the reworded L7/L12, three rounds): **46 of 48 playable; excluded 670 (L5), 2104 (L14)**.
heldout2: 22 pass + 2 owner-ruled -- all 24 playable for step 7.

## Runner (from T3-R1 on)
Every run uses `$OWN_RAW/npc-minds-runners/runpinned.sh` (same arguments as runmiss.sh): each play runs from a
detached worktree of the commit at launch, so edits to the checkout cannot reach a running measurement (it happened
twice on 2026-10-19). Tested with a stub play: the play ran in the snapshot at the launch commit; the snapshot is
removed at the end.
