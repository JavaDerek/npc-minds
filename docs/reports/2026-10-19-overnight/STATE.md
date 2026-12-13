# Overnight state (update after every step)

**New session?** The tab ids below belong to the authoring session's Chrome tab group and are unreachable from a new
session: open each chat by its URL in a new tab of your own group (tabs_context_mcp with createIfEmpty, then
tabs_create_mcp). The replies are on ChatGPT's side and survive.

**Progress on Derek's decisions (morning 2026-10-19):** 1 pushed. 2 DONE (f72d051 walk guards + propOne; watchdog
$OWN_RAW/npc-minds-runners/play-watched.sh, called by runmiss.sh, tested stall->124 and normal exit). 3 L14
added (75f9e17). 5 L7/L12 reworded (317bd22: states, not only defects). Re-audit of tuning2/heldout2/heldout3 under
the new ledger RUNNING. 4 check study RUNNING ($OWN_RAW/npc-minds-runners/check-study: 62 attempts, 51 check
works / 11 vetoes, each prose-checked 2x). 6 tuning3 drawn (651a628, seed 20261021), batches 1-4 SENT (chat map
data/paste/CHATS-2026-10-19.json; written before the L7/L12 rewording, with L14).

**CLOSED (2026-10-19 evening).** Held-out 2 reserve: 6 pass / 3 miss of 9, STOPPED (target 13 of 15). Phase closed;
read DAY-REPORT.md first. Next session: NEXT-LESSONS.md (two staged lessons) and Derek's direction call (a game, or
the player control set with a stronger player / thinking on).

**Afternoon 2026-10-19:** step 6 DONE below target -- tuning3 17/24 (R0), 19/24 latest after R1 (both fixes worked),
confirmation full play 17/24 (target 20). Derek: accept and move on. Regression RUNNING (runs/2026-10-19-regression,
53 problems, pinned ab69fd6, prediction REG-PREDICTION.md). Then step 7: heldout2's 17 unplayed (ids in
/tmp/claude-501/ho2-reserve.txt), target 15 of 17, MAXMISS 2, sign-off note written -- only after the regression is
checked for change-caused losses. All runs via runpinned.sh.

**Derek's decisions (2026-10-19 morning), in order to do:**
1. Pushed npc-minds (85c413c..3e43ced). run-dmcp bfdef6d + the 3 pointer commits stay local.
2. Hang guards: fix propOne's moved list (test-first); a cycle guard in rigidRoot/carried (refuse, never spin); a
   no-log-growth watchdog in runmiss.sh (kill -9, score a miss).
3. Add lesson L14 (a liquid the problem has you pour or apply is its own item, inside its container) with a
   validator/audit line, then RE-AUDIT ALL sets (tuning2, heldout2, heldout3) and re-author failures by lesson id.
4. Whole-attempt check: study it OFFLINE first -- re-ask the check on recorded attempts vs the prose referee,
   measure agreement; no change before that.
5. Rework L7/L12's prompt wording (it is not reaching the author), re-author the 4 stuck tuning2 worlds + 3 unplayed
   heldout3 worlds once more.
6. (Derek, added) Draw 24 NEW MacGyver problems (tuning3: a tuning set, may be read and tuned on), author them
   (ChatGPT), audit, prose baseline, play; loop diagnose -> generic fix -> re-run failures until the 90%-of-prose
   target is met on tuning3; then REGRESSION against every existing set/test (unit tests incl. replays, tuning2's
   43, the 7 played heldout2) -- nothing may get worse. GPU via custody, authorised by this request.
7. Then the honest measurement: held-out 2's 17 unplayed problems, once, under the 90% rule, on the final code.
Worktree ../npc-minds-wt and branch overnight-fixes removed (fully merged).

**DONE (04:30).** Held-out 3: 15 pass / 5 miss of 20, stopped, below the 90% bar. REPORT.md written. Gemma unloaded, no lease held, the card's other tenant still on cloud. Nothing pushed. Loop stopped.

## Phase A progress
- 23:00: tuning2 after round 1: 38 pass / 10 fail; round 2 = reauthor-5 (1052 1493 1737 1834 1961 317), reauthor-6
  (351 819 843 846) SENT. heldout3 after round 2: 21 pass / 3 fail; round 3 = reauthor-4 SENT (last).
- prose baselines DONE: tuning2 44/48, heldout3 21/24 (docs/reports/2026-10-19-overnight/PROSE-BASELINES.md). (22:20 Chicago)
- tuning2: 36/48 authored (batches 1, 2, 4, 5, 7, 8), all valid first call; 3 and 6 in flight.
- heldout3: 12/24 authored (batches 1, 2), all valid; 3 (chat A) and 4 (chat E, fresh, held-out only) in flight.
- first audit (24 tuning2 + 6 heldout3): about half fail, mostly L7/L12 and L5 -- expected; re-author rounds next.
- tuning2 48/48, heldout3 24/24 authored (all valid first call). Audit: tuning2 24 pass / 24 fail; heldout3 13 / 11.
- re-author round 1 written: tuning2 reauthor-1..4, heldout3 reauthor-1..2; 1-2 of each sent (22:45).
- prose baselines: not run.
- 22:25 (new session): round 1 collected -- tuning2 reauthor-1,2 (12 worlds), heldout3 reauthor-1,2 (all 11 failing)
  imported; tuning2 reauthor-3,4 sent in new chats; re-audit of both sets running; prose baselines started (DeepInfra).
- 22:35: round-1 re-audit: heldout3 19 pass / 5 fail (L7,L12 x3, L5, L9); tuning2 31 / 17 (of the 12 re-authored,
  7 pass, 5 fail: 1052 1493 1737 1834 1961; the other 12 fails await reauthor-3,4). heldout3 round 2 = reauthor-3
  SENT (url in CHATS json reauthor_round2). tuning2 round 2 waits until reauthor-3,4 are imported and audited.

## Excluded / unplayable worlds
- **heldout3 FINAL (23:10, after 3 re-author rounds): 21 playable, 3 NOT played** (still failing audit; ids in
  docs/world-audits.md -- for Derek in the morning). Prose solved 18 of the 21 playable -> **target 17, MAXMISS 4**.
  (Prose solved all 3 unplayable ones.)
- **tuning2 FINAL (23:35, after 3 rounds): 43 playable; EXCLUDED from tuning runs: 1052 1493 1961 351 843**
  (never hand-fixed). L7/L12 survived all three rounds on 4 of the 5 -- an authoring class for Derek (the lesson
  wording does not reach the author), not something to fix tonight.
- (history) tuning2 after round 2: 41 pass / 7 fail; round 3 (LAST) = reauthor-7 (1052 1493 1737 1834 1961 351), reauthor-8
  (843) SENT 23:12. Whatever still fails after it is excluded from tuning runs. 317 819 846 newly pass after round 2
  and are not in R0b's list -- play them in a later run.

## Runs
- R0 (22:42): runs/2026-10-19-r0-baseline -- held-out-2 seven (38 tuning2 refused by the sign-off gate bug, fixed 06d92e5)
- R0 result: held-out-2 seven 5/7 (1825 685 1152 1821 399 pass; 1037 solved but prose check fails; 2084 not solved).
  1825 and 1821 missed at 21:00 on the same engine -- run-to-run variance is large.
- R0b (running from 23:09): runs/2026-10-19-r0b-tuning2 -- the 38 tuning2 worlds with passing audits
- R0c (queued): runs/2026-10-19-r0c-tuning2 -- 317 819 846 1737 1834 (passed audit after R0b's list was fixed)

## Held-out 3 scoreboard
| at (Chicago) | played | pass | miss | best possible | projected at 21 | target 17 |
|---|---|---|---|---|---|---|
| 03:53 | 13 | 10 | 3 | 18 | 16 | open (needs 7 of the last 8; one more miss allowed) |
| 04:14 | 18 | 14 | 4 | 17 | 16 | open only if the last 3 all pass (next miss stops the run) |
| 04:23 | 20 | 15 | 5 | 16 | 16 | **DEAD -- STOP** (5 misses > 4) |

## Dead predictions
- 04:23: held-out 3 prediction 16 of 21 and the target 17 -- dead at the 5th miss (15 pass of 20 played). Run stopped.

## For Derek (parked)
- Push: nothing pushed since 85c413c in npc-minds; run-dmcp bfdef6d and the three pointer commits are local only.

## Note
- 22:35: an import warning line printed one held-out-3 goal entity name ("climbing_net"). collect.sh now drops warning
  lines and ids for held-out sets. Report it in the morning as a minor exposure.
