# Stronger player: tuning3 with DeepSeek-V4-Pro in the NPC chair (prediction committed before the run)

Derek (2026-10-19, end of day): "bump the power of the model ... through the roof via DeepInfra and see how the
scores compare". One variable changes: the NPC chair, Gemma-4-31B (local, thinking off) -> **deepseek-ai/DeepSeek-V4-Pro-0813**
(DeepInfra, temperature 0). Same worlds, same referee (claude-sonnet-5-5), same review, check and prose check, same
code (22e1050, runpinned.sh), all 24 tuning3 problems, no stop.

**Baseline:** Gemma 17 of 24 on its full confirmation play (17-19 across plays). Prose bar (Gemma prose) 22 of 24.
**What it tests:** about half of today's misses were classed as the player's own plan. If that is right, a much stronger
player should recover several of them; misses from judge variance and world faults should stay.
**Prediction: 20 of 24** (+3 over Gemma): the player-plan misses (1703, 392, 1076's plan, some of 916/795) partly recover;
436 and 334 (prose 0/2) likely stay misses; judge variance costs 1-2. Below 18 would say the player was not the main
limit; 22 or more would say it nearly all was.

## First run: INVALID after problem 3 (infrastructure, not the model)
runs/2026-10-19-t3-deepseek: 1665, 1274, 1488 played and passed (Gemma passed them too). Then two causes, read from
each problem's log (corrected -- an earlier note blamed DeepInfra for all 19, generalising from one log; Derek doubted
it, rightly):
- 975, 914 (21:56-21:59Z): the NPC's calls got HTTP 429 from DeepInfra (rate limit), five tries each.
- the other 17 (22:03Z on): the REFEREE failed -- the keyless claude CLI returned is_error on every call: the Claude
  usage limit was reached (the session paused for the same reason).
None of the 19 got a real play. 436 and 1028 were refused before play: their worlds fail the final audit (L5, L15), so
they are out of the comparison (22 comparable problems). The 19 are re-run as runs/2026-10-19-t3-deepseek-b after
usage returned; its first problems show referee calls succeeding.

## Result -- a quick look, not a full re-measure (Derek: "a quick glimpse into whether a strong model would help")

**DeepSeek-V4-Pro** (runs/2026-10-19-t3-deepseek, -b): 8 real plays, **7 solved -- the same 7 Gemma solved**; it missed
1703 as Gemma did. Then DeepInfra rate-limited it (HTTP 429) and the run was stopped; nothing separated the two models.

**Kimi-K3 vs Gemma, side by side** (runs/2026-10-19-t3-kimi, runs/2026-10-19-t3-gemma5; same night, same code 5b3edbe,
same referee, same worlds -- the five tuning3 problems Gemma missed on her full play this afternoon; 916 and 1076 had been
re-authored since, by L3/L6 and L15; 334, 392, 795 unchanged):

| problem | prose | Kimi-K3 | Gemma (tonight) |
|---|---|---|---|
| 916 candle | 2/2 | solved @3 | solved @1 |
| 1076 tent leak | 2/2 | solved @1 | missed |
| 334 glass shard | 0/2 | solved @1 | solved @2 |
| 392 wobbly clock | 1/2 | solved @1 | missed |
| 795 pool floor | 2/2 | solved @1 | missed |
| **total** | | **5 of 5** | **2 of 5** |

Every Kimi solve was accepted by the prose check 2/2; no infra-errors or 429s in either run. Reading: on the problems
Gemma fails, a much stronger player recovers them -- 3 of 5 cleanly (1076, 392, 795), mostly on its first attempt.
The rewrites helped too (Gemma now solves 916), and single plays swing (Gemma solved 334, which prose never does).
Small sample; the direction is clear: the remaining gap is substantially the player's reasoning, not the engine.

**Gemma's tuning3 tally, Derek's accounting** (every play counted): 17 of 24 on the full play + 2 of these 5 re-plays =
**19 of 29 (66%)**. Single full play: 17 of 24 (71%). Kimi-K3 was not run on the other 19.
