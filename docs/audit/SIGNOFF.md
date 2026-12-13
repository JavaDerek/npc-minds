# Held-out sign-off — SCOPED to one world

**Date:** 2026-10-17 · **By:** Derek Ferguson (instruction in session: "Run just 1 of the held-out run")

The 2026-10-16 sign-off (`superseded/SIGNOFF-2026-10-16.md`) audited six worlds; four were re-authored on
2026-10-17 and need a new audit. **`macgyver-779` is unchanged since that audit** (byte-identical world file), so its
audit still stands. This sign-off authorises held-out play of **macgyver-779 only**. Any other held-out world needs
the full re-audit first; replace this file with that sign-off.

**Extended 2026-10-17, by Derek's instruction ("Do 2 more held back problems"):** held-out play of
**macgyver-1614 and macgyver-1940** is authorised. They are the next two in the held-out list's own order after 779
(chosen by order, not by eye). Neither has been audited; 1940 was re-authored today under L6. They run on the
owner's instruction without an audit, and say so in their report. Every other held-out world still needs the full
re-audit.

**Extended 2026-10-17, by Derek's instruction ("Run the rest of the held, but stop on the first fail"):** held-out
play of the remaining 21 worlds is authorised, unaudited, in held-out list order, stopping at the first problem not
solved. Not audited: all but 1756 (its 10-16 audit stands). No fixes were made between held-out runs.

**Extended 2026-10-18, by Derek's instruction for the overnight session** ("run held-out once at the end without
fixing from it"): held-out play of **all 24 worlds** is authorised, unaudited (1756's 10-16 audit and 779's still
stand), once, on the night's final code, in held-out list order, no stop on failure. Nothing is fixed from it
tonight; every failure is reported with a diagnosis.

**Extended 2026-10-18 late morning, by Derek's choice** ("Held-out is spent. What do I do about it?" → "Reuse the old
set once"): one more held-out play of all 24 on the day's final code, labelled **tuned-on** in every report (the
review was redesigned partly in view of the first play). After it the set is retired; the next held-out score needs a
fresh draw.

## heldout2 sign-off

**Date:** 2026-10-18 · **By:** Derek Ferguson (instruction in session: "do 1 and 2", 1 being this sign-off)

Held-out 2 (`data/macgyver/heldout2.json`, seed 20261018, 24 ids never used) is authorised for play **once**, all 24
worlds, on the final code, no stop on failure, nothing fixed from it.

How the worlds were checked (a model audit, not a hand audit):
- Six seed-picked worlds (seed 20261017: 1840, 1825, 1312, 1037, 1821, 1463) were audited by Gemini (Argon, thinking
  High) at Derek's request (`docs/audit/heldout2/GEMINI-AUDIT.md`); it found lessons broken in five of six. That led to
  lessons L12 and L13 and to the audit chair.
- Every world was then audited by the audit chair (`src/audit/chair.ts`: claude-sonnet-5-5, every checklist line,
  majority of three, each fail quoting the world verbatim) and re-authored by lesson id over four rounds (re-authors
  1-8). Final: **22 pass; 2 passed by Derek's ruling on the quotes** (469: "the wet cloth" echoes the problem and its
  wetness is a value; 399: the headphones declare no length but are not the obstacle) -- `data/audits/heldout2/`,
  `docs/world-audits.md`.
- The builder (Claude) read the six Gemini-audited worlds' audit and the fail quotes of about ten worlds, for
  authoring diagnosis only. No NPC, referee or loop code changed from them.

**2026-10-19, the 17 unplayed (Derek, in session: "Held-out 2's 17 unplayed problems ... one play under the 90%
rule", the next measurement after tuning3):** the 2026-10-18 play stopped after 7, so 17 were never played and
nothing has been tuned on them. They are authorised for one play under the same rule, on the code after the tuning3
loop and its regression. Their worlds were re-audited under the ledger with L14 and the reworded L7/L12 (two
re-authored by lesson id, 1312 and 685 -- 685 is one of the 7 played); all 24 pass or are owner-ruled. Prose solved
16 of the 17 (746 never) -> target 15, stop after a 3rd miss.
Exposure (2026-10-19, afternoon): Derek pasted ChatGPT's L15 re-author reply for heldout2 (1152, 1419, 506, 554,
658, 746) into the session, so the builder saw five unplayed worlds in full (1419, 506, 554, 658, 746) -- their items
and goals, not run logs. The reply was imported unchanged by lesson id (the same reply, taken by the Copy button);
nothing was changed or tuned from it.
Final worlds (2026-10-19, after L15 and three re-author rounds): 554 and 658 still fail the audit and are NOT played;
the 15 others play. Prose solved 14 of the 15 (746 never) -> **target 13 of 15, stop after a 3rd miss.**

## heldout3 sign-off

**Date:** 2026-10-19 · **Written by:** Claude, on Derek's instruction of 2026-10-18 (docs/OVERNIGHT-LOOP.md, standing
permission 4: "One final play of held-out 3 under the 90% rule, nothing fixed from it"). Derek has not read these worlds.

Held-out 3 (`data/macgyver/heldout3.json`, 24 ids drawn 2026-10-18) is authorised for play **once**, on the final code,
stopping when the 90% target becomes impossible, nothing fixed from it.

How the worlds were checked (a model audit only, no hand audit, no owner rulings):
- Authored by GPT-6.1 Sol Max from the problem text alone (all 24 valid first call), then audited by the audit chair
  (`src/audit/chair.ts`: claude-sonnet-5-5, every checklist line, majority of three) and re-authored by lesson id
  over the three rounds the overnight spec allows (re-authors 1-4). Final: **21 pass, 3 fail** (still failing:
  -- not played; their prose solves are left out of the bar too).
- The builder never read a held-out-3 problem text, world, audit quote or run log; it handled the replies by the
  page's Copy button and saw status lines (ids, lesson ids, counts) only. Two incidental exposures: one goal entity
  name printed by an import warning (22:35), and ChatGPT's auto-titles of the held-out chats in the sidebar.
- Bar: prose (DeepInfra Gemma, 2 tries) solved 18 of the 21 playable worlds; target ceil(0.9 x 18) = **17**,
  so the run stops after a 5th miss.
