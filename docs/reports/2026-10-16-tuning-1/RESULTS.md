# Tuning run 1 — results

**Ran:** 2026-10-16 22:08 → 23:07 Chicago (04:07Z), code 3d81bcf, one detached driver, the card's other tenant paused for the run
and restored after (running, its model resident, gpu_fraction 1.0). Raw logs: `runs/2026-10-16-tuning-1/`
(gitignored). NPC gemma4:31b thinking off; referee claude-sonnet-5-5.

## Scoreboard

| measure | predicted | actual | verdict |
|---|---|---|---|
| solved by attempt 4 | 18 (band 15–21) | **12 / 24** | **MISSED** (below band) |
| solved by attempt 1 | 11 (band 8–15) | **9 / 24** | held |
| engine refused what prose accepted | ≤ 4 | 3 by the scorer's last-blocker count (see below: undercounts) | held as counted |
| improvised-only goals solved by 4 | ≥ 15 / 18 | **10 / 18** | **MISSED** |
| structural + mixed solved by 4 | ≤ 4 / 6 | 2 / 6 | held |

Prose screen on the same 24 problems: 18 / 20 / 22. Engine: 9 / 11 / 12. One problem went the other way
(1902: prose exhausted, engine solved on attempt 1).

## Contamination (found 2026-10-17, after this report was first written)

22 NPC calls failed outright (`TypeError: fetch failed`, no response) and the loop counted each as a
malformed reply, spending a step. Steps lost: 1804 11, 1850 4, 1226 2, 1641 2, 1890 2, 1402 1. So six of the
twelve losses are not clean NPC results, and **12/24 is a lower bound**. It is a harness bug: a transport
failure is now retried and, if it persists, the problem is excluded as infra-error, never scored. Run 2
measures this cleanly.

## Why — the losses are mostly the engine layer, not Gemma's ideas

Ten problems prose solved ran out here. Only 3 end on an engine refusal (1633 not-hollow: world authoring;
1641 and 915 not-an-item: referee). The other 7 show two mechanisms the last-blocker count cannot see:

1. **Step granularity.** A listed effect does one discrete thing; the NPC's step often means many. 1850 (protect a
   fruit crop from birds): the NPC's plan was to cut the tarp into strips and hang them; every step "cut it into
   small squares" was ruled `cut`, which halves ONE piece, so all 8 steps of the attempt went on cutting.
2. **Listed and improvised are exclusive per step.** A step that matches a listed effect (cut, attach, move) gets
   only that effect, which never moves an improvisable goal value (crop protection, rust, standing). The purpose
   of the step lands nowhere. 1850: 27 listed rulings, 0 improvised. 429: 14 listed, 0 improvised. 1402: 21 listed.

Plus fresh-world-per-attempt with 8 steps means multi-value goals (1226: four exact values) rarely fit in one
attempt (23 improvised rulings, never all four at once).

Step outcomes over the run: listed 191, improvised 53, flavour 22, referee-refused 39, engine-refused 19, failed 11.

## What this says about the pattern

The NPC still has the ideas (prose screen: 22). The engine's discrete model, as built, loses about 10 of them —
not by forbidding them but by mis-sizing them. That is the "cost of state" D4 exists to catch, and it is a
harness/world-model fault, so it is fixable on tuning without touching held-out.

## Candidate fixes (for Derek, not applied)

- **F1 — a step may carry a listed effect AND an improvised consequence** on a declared improvisable value
  (cut the tarp into strips + crop protection +2). Addresses mechanism 2.
- **F2 — quantity on listed effects** (cut into N pieces, attach several) so one prose step is one ruling.
  Addresses mechanism 1.
- **F3 — more steps per attempt** (8 → 16). Cheap; masks rather than fixes.
