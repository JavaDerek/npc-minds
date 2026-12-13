# R0 -- baseline play of the tune-on pool (prediction committed before the run)

**Run:** `runs/2026-10-19-r0-baseline`, code fbb9362, `MAXMISS=99 runmiss.sh` (no stop), under a
GPU custody lease. Each problem passes when it is solved and the prose referee accepts the solving attempt.

**Pool (45):** the 38 tuning2 worlds with a current passing audit (10 still fail and are excluded from this run:
1052 1493 1737 1834 1961 317 351 819 843 846 -- round 2 re-authors are in flight; any that pass join later
iterations), plus the 7 played held-out-2 problems (1825 685 1152 1821 399 1037 2084).

**Bars:** prose solves 35 of the 38 tuning2 worlds (never: 422 1870 865); held-out 2's 7 were all prose solves.

**Prediction:** tuning2 **28 of 38** (tuning ran 20/24 ~ 83%, held-out 2 ran 3/7 on fresh problems; fresh worlds from a
bigger, new authoring batch sit between: ~74%); held-out-2 seven **3 of 7** (nothing has changed since that play).
Total **31 of 45**. A result of 25 or fewer on tuning2 would say tonight's worlds or the engine are worse on new
problems than tuning suggested, and the first diagnosis pass should look at world faults (class a) first.

## Note on the run (23:00)
The first launch refused all 38 tuning2 worlds: `assertSignedOff` exempted only the set named `tuning`, so tuning2
was treated as a held-out set needing a SIGNOFF section. Fixed generically (06d92e5: only HELD_OUT_SETS need one;
a class test walks every set). The held-out-2 seven play in `runs/2026-10-19-r0-baseline` (its 38 tuning2 "misses"
are refusals, not plays); the 38 tuning2 worlds play as `runs/2026-10-19-r0b-tuning2`, queued behind it under its
own lease. The prediction stands for the two runs together.

Code cutover inside R0b: 06d92e5 (sign-off gate) for problems started before 04:30:23Z; b1eb4fd (payload carried on
a named held tool is left at a beyond-reach place) for problems started after. b1eb4fd only changes a step that
previously did nothing, so it can only turn a miss into a pass on that pattern; each R0b pass after the cutover is
checked for whether that branch fired. Later fixes are built on branch `overnight-fixes` (worktree
../npc-minds-wt) and merged to main only between runs.

## Result
- held-out-2 seven: **5 of 7** (predicted 3): 1825 685 1152 1821 399 pass; 1037 solved but prose check fails; 2084 not solved.
- tuning2 38: **30 of 38** (predicted 28); 1204 is a miss that was not a play (a join-loop hang, killed).
- R0c, the 5 worlds that passed audit after R0b's list was fixed: **5 of 5**.
- Together **40 of 50** (tuning2 35 of 43, about 81%; prose solved 40 of those 43, so ~88% of prose on tuning2).
Diagnoses: DIAGNOSES.md.
