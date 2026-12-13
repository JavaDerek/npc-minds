# Handoff, 2026-11-02: the local referee

Read this first in a new session. Evidence: `docs/reports/2026-11-02-referee-procedure-step5/` (`PREDICTION.md`, `REPORT.md`, `audit-verdicts.json`). Design, now parked: `docs/DESIGN-2026-11-01-REFEREE-PROCEDURE.md`. Raw runs and scripts: `$OWN_RAW/referee-procedure-2026-11-01/`, step 5 under `step5/`. Article brief: kept outside this repository; add new findings at the time.

## Where it stands

Same 24 tuning3 worlds, two seeds, 48 games a referee, one blind `claude-opus-5-5` audit per verdict. Words (Derek): players solve, referees judge. A referee gives a "solved" verdict, and the audit upholds or overturns it.

| referee | "solved" verdicts | upheld | games ending upheld | "not solved" overturned |
|---|---|---|---|---|
| Gemma 4-bit (`gemma-4-31B-it-turbo`) + 27 questions, 4-bit player | 46 | 31 (67%) | 65% | 0 of 19 |
| Gemma 8-bit + 27 questions | 41 | 29 (71%) | 60% | 3 of 24 |
| Sonnet + 27 questions (today's chair), 8-bit player | 38 | 25 (66%) | 52% | 9 of 55 |
| Raw Gemma, prose, no engine | 45 | 27 (60%) | 56% | none refused |
| Sonnet + procedure | 20 | 16 (80%) | 33% | 25 of 60 |
| Gemma + procedure | 28 | 14 (50%) | 29% | 14 of 52 |
| Gemma + procedure + review (38 of 48 ran, funds out) | 28 | 15 (54%) | | 1 of 18 |

Noise is about plus or minus 15 to 20 points. **The procedure (list, map, weigh, dice) is parked**: in the code behind `decideStep`, off by default. "27 questions" is the existing referee (`referee.rule`), unchanged; its prompts are still byte-identical to B2's.

**Derek's working position:** Gemma + 27 questions is the candidate referee, and he has seen it live on the 4090 in the lab. The chair in `CLAUDE.md` is still Sonnet: **changing it is his word to give, not yet given.** It says "solved" in 96% of games, so one verdict in three is overturned, as with Sonnet.

## Next, as Derek asked

1. **Teach the author properly, ledger first** (repo rule in `CLAUDE.md`). Gemma as author writes goals placing the person: `{"entity":"you","at":"the_moon"}` or `{"item":"you","at":...}`. Failing test first. Add lesson L17 to `data/authoring-lessons.json` with prompt text and at least one enforcement: a goal never places the person; an aim about the person getting somewhere is an improvisable value on something in the world, such as `progress_to_moon`, as Gemma wrote for itself on the reworded puzzle. Then `npm run check-worlds`.
   - **Known cost:** any ledger change makes every stored audit stale, so `npm run play` refuses those worlds until they're re-audited. Tell Derek; don't re-audit with other models unasked.
2. **Go back through it, Gemma only, on DeepInfra, maximum parallel.** His words: "only want you to go back through this with gemma as player and referee, using deepinfra - don't go hog wild trying every possible combo of models", "max parallel". Use `gemma-4-31B-it-turbo` (fp4), closest to his Q4_K_M. Do not add other models. My reading, check it in one line if unsure: Gemma authors and audits a world from each problem text with the new lesson, then plays and referees it; the blind Opus audit stays, since it's the measure, not a seat. Puzzles: the six in `runs/lab-futz/play.mjs`, plus the original moon wording. Save a prediction first.
   - **Parallel:** `xargs -P 24` is about what the 16 GB Mac holds (each game is a process with its own in-memory world). DeepInfra isn't the limit. Last run: 48 games, $0.29, 18 minutes, no errors.
   - **Scripts:** `runs/step5.mts` (arm T is turbo + 27 questions), `runs/step5/drive4.sh`, `runs/step5/audit.mjs T`, `runs/step5/status.mjs`. `runs/` is untracked; copies are in `$OWN_RAW/.../step5/`.
   - **Key:** `DEEPINFRA_API_KEY`, read into the child env only, never printed or stored. Derek added $10 on 2026-11-02; about $9.70 left. HTTP 402 means out of funds, and he has to top up.

## Open, unanswered

- Crown Gemma + 27 questions as the referee chair? Would reverse his 2026-10-16 "cloud referee for now". Scores must then say which referee produced them.
- Rewrite report and brief with the verdict / upheld / overturned words? Asked, not answered; the new session uses those words anyway.
- File on public run-dmcp: events at one `t` sort by random id. Not filed, generic wording only.
- Not tested: fresh worlds, audit repeatability (one Opus call a verdict), exploit resistance.

## Things that went wrong, so they don't again

- Gate commits on green tests in scripts. One broken commit reached main.
- A check of agreement with a strong model on a few steps predicted full games badly. Run the simple version in the real loop first, and always against raw.
- References move: compare arms against one reference only. I withdrew a "68% against 38%".
- In the lab the same check can alternate pass and fail even at temperature 0, cause unconfirmed. The GPU host's LAN name can hang for 5 s and show `fetch failed`.
- Killing the lab may not release its custody lease: release it by id through the custody service (the command is in the owner's operational notes).

## The lab, if he wants it back on the card

`runs/lab-on-card.sh` (untracked, copy in `$OWN_RAW/.../step5/`), then http://127.0.0.1:8767/. Step through, Next, Stop. Gemma in every seat, `num_ctx` 16384. Port 8766 is the older scratch harness.
