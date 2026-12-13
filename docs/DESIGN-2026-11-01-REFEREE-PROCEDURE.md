# Design, 2026-11-01: the referee as a procedure

**Status: parked unless Derek says otherwise. The first real test went against it (2026-11-02, `docs/reports/2026-11-02-referee-procedure-step5/REPORT.md`): 50% of its solves passed the audit, raw Gemma 60%, today's questions 71%, and restoring the blind review didn't help (54%). It stays in the code, off by default.** Revised after red team on 2026-11-01; Derek accepted the revisions. Kill criteria are set (§5). Build steps 1 to 4 are done, with code reading judged numbers and retries: `src/referee/procedure.ts`, `procedureEffects.ts`, a `gone` mechanic, in the loop behind `decideStep`, off by default. Everything but goal items can go (Derek, a stand-in). If approved, this replaces B3 in
`docs/PLAN-2026-10-31-REFEREE-AND-ARCHIVE.md`. Derek's ideas drove it: the Dungeon Master question, listing outcomes first,
rolling against them, mapping onto the closed sheet, the separate mapping query, and skill as the missing ingredient.

## 1. The idea

Today the referee answers 27 questions in one reply and must commit to one outcome. A Dungeon Master does neither: they
judge what could happen and how likely it is, and dice decide. So the referee becomes a procedure of small separate questions.
**This is model-authored chance within limits set by code:** the model still sets the odds, and code enforces what is possible
and rolls. Every model step sees the same state, drawn from the engine.

1. **List.** "Considering only this one act, not whether it solves the problem: give me three, four or five possible
   outcomes, if the act is performed by someone with an average knowledge of how things like this are done."
2. **Map.** A separate query: the list, the world and person, and the closed sheet of what the world can record, by stable id.
3. **Validate and merge.** Code checks each effect can really be applied, including what success does (D1), and merges
   outcomes with the same effect into branches. One outcome may carry a supported bundle of changes.
4. **Weigh.** Percentages over the merged branches, so splitting an outcome in two can't change its odds.
5. **Roll.** Code, seeded, among branches the world can actually do.
6. **Apply and report.** Through `resolver.resolve()`. The NPC is told only what was applied.

The red team's review (2026-11-01) rejected the first version and reshaped this one; see §7. Derek's answer on the closed sheet
already held the key: the leg snapping just means the door doesn't open and you no longer have the leg.

## 2. The evidence, and how far it goes

Raw material and scripts: `$OWN_RAW/referee-procedure-2026-11-01/`. Summary:
`docs/reports/2026-11-01-ladder-c10/REPORT.md`. All scratch runs through the real prompts' state, never through the loop.

| final wording, 9 steps, 5 trials, no model sees another's lists | distance (0 = identical) |
|---|---|
| Gemma (hosted) to Fable | 15.6 |
| Fable to Opus | 16.0 |
| Gemma to Opus | 17.7 |
| wobble within: Gemma, Opus, Fable | 13.4, 16.3, 19.4 |

Against that, her single rulings matched Fable's effect on 5 of 15, while Opus matched 15 of 15. Derek ran the final
wording in the harness on four steps and judged it good (2026-11-01).

**The models do track the steps.** Shuffling which answers go with which steps, on the raw data: Gemma to Fable 15.6 against
29.1 shuffled (0.42% of 362,880 shuffles as close), Gemma to Opus 17.7 against 32.7 (0.18%). A constant answer fitted to Fable
and Opus scored 18.4 and 23.9, but it was fitted to them. These are nine steps wordings were tuned on, so this describes those steps only.

**What this does not show:**
- Agreement is not truth. There are no labels beyond Derek's overall read.
- Distance groups outcomes into three (happens, nothing, gone), which hides differences.
- Nine steps, chosen by me. Hosted weights, not the local Q4 build. Nothing has been played in the loop.
- **One real gap remains: Gemma loses tools two to three times as often.** Item gone, door: 32 against Fable 14, Opus 18.
  Pliers: 45 against 20, 13. Opening the door before losing the leg: 26% against 58%, 40%. That would be felt in play.

**Against Derek's blind odds on ten untouched steps** (`docs/reports/2026-11-01-ladder-c10/REPORT.md`): Gemma on the revised order 20.7, the
earlier order 26.3, Opus 29.8, Fable 32.2, a dumb constant 35.0, the one-word rival 36.3. One judge, ten steps; his odds run optimistic, as hers do.

## 3. What this replaces, and what stays

- **B3 goes.** Its aim was to stop the referee ruling the NPC's plan over the records. These prompts never show the plan,
  so that holds by construction. Still to be shown on the 1633 pliers pair. Its entity call returns only if narrowing the sheet proves necessary.
- **Stays:** closed keys for anything code acts on, the listed mechanics and their refusals, bounds and tier caps,
  `readPrecedents`, goal checks by code, `resolver.resolve()` as the one write path.
- **The old referee stays the default** until this earns the chair. It sits behind an option, with its own version string,
  and `score-referee` keeps measuring the old one.
- **No engine change expected.** The published 0.11.0 has a `destroy` intent. Everything else is recorded in `result`.

## 4. Decisions

| # | Question | Decision (revised) |
|---|---|---|
| D1 | What does "the act happens" do? | Settled **before** the roll, as a separate query, first the ruling alone, then only the keys it needs. Code validates it, including refusals like out of reach. An effect that can't be applied can't enter the table. Built with citations and checked with nothing written; see the report. Keys a ruling needs offer no "none". |
| D2 | Size of a raise or lower | A size word from the world's tiers, checked separately from likelihood. Tiers are increments, as `improvise` has always applied them. Confirmation stays for anything that could cross a goal threshold. |
| D3 | What can be `gone`? | The caller passes the list, so it never follows from goal wording; where that list comes from is still open. A goal clause naming a gone item reads false. Measure how often it dead-ends an attempt. |
| D4 | What is the NPC told? | **Only what was applied.** No exception to the state-only rule. Mechanically equal failures may share a constrained line ("your attempt did not open the door"). A difference that matters gets represented in the world. |
| D5 | Retries | Built: code checks the records are exactly as they stood when the act was tried; a small cited query names the act, and is only asked then. Same act, same records: no new roll. Any change in the records lets it roll again. This does use global state, which the red team warned can be dodged by moving something irrelevant; watch for that. |
| D6 | Easy acts | A code-owned routine rule, not a percentage threshold. Blind labels will show what routine looks like. |
| D7 | Skill | `average` for now as a run option. Later a property of each character. |
| D8 | Chair in tests | Cloud Claude referee stays. Gemma is an arm, and each local run asks first. |
| D9 | Scoring | Kill criteria first (§5). Distributions over executable effects, not three groups. Derek's blind odds on untouched steps. Worlds, seeds and steps are not independent observations. |

## 5. Before building: test, then kill criteria

**Done, scratch only:** Derek's blind odds against three arms; the revised order won and this rival lost (§2).

**D1 as built, with citations:** Gemma settled 95% and matched Fable's most common effect 53%, one-shot 45%, Opus 62%. An earlier 68% against 38% was measured against a shifted reference and is withdrawn. See the report.

**Next:** the build, step by step.

**Kill criteria (numbers set by Derek, 2026-11-01):**

- **Consistency:** any reproducible case where what is reported contradicts applied state blocks integration.
- **Representability:** a required class of joint outcomes that can't be recorded faithfully rejects the effect schema.
- **Exploit resistance:** rewording and irrelevant state changes must not systematically improve outcomes on a held-out set, by more than a margin set beforehand.
- **Quality:** audited solve share may not fall below today's Sonnet by more than **5 points**. The run must be large enough to rule that loss out; otherwise it reports inconclusive.
- **Validity:** a solve-share gain with more unsupported effects, judged independently, fails.
- **Practicality:** one ruling takes at most **60 seconds** on the card; one hosted test game costs at most **$0.25**. A live game needs its own lower limit later.

**Then, if it survives,** test-driven and stopping after each: the procedure as pure functions, with stable ids, stored effects and replay
without model calls; `gone` and sizes through the `destroy` intent, confirming observation, goal and replay behave once an entity
is gone; D1 alone on the set's rule cases; into the loop behind an option, one look; then the real test, with a prediction committed
first: a few tuning worlds, fixed seeds, arms for today's Sonnet, Sonnet on the procedure, Gemma on the procedure and the rival.

## 6. Open risks

- **Dice against the closing review (found in the first look, ruled by Derek).** In one run dice raised the door's opening to 9, past its goal of 8, and the blind review said not achieved. Ruling: under the procedure code reads the number, and only the whole-attempt check can veto. This reverses, for this option only, the 2026-10-17 decision that a running value alone never meets a judged clause.
- **Mostly nothing happens.** In the look 33 of 47 steps came to nothing, on the shed door with no character skill. The old referee also failed to solve this world in its one logged run (18 steps, exhausted), so this one world can't say which is better.

- D1 may hand back the very classification problem this was meant to escape.
- Odds move with the list: pliers success was 15, 40, 30 and 25 across wordings. Steady within a wording, not across them.
- Lists still rate cords and goals sometimes (the tape, at 56, may be real or not).
- Each step becomes four or five calls. Measured on hosted Gemma, under two minutes for 45 trials in parallel; a real run
  on the card is one call at a time, roughly 20 to 30 seconds a step. Fine for a puzzle, unproven for a live game.
- Dice make single runs noisier, so every comparison needs more runs.

## 7. What the red team changed

An outside review (2026-11-01) concluded: keep stochastic refereeing as an experiment, reject the first version. Accepted: effects
before the roll; a proper probability space; state on every step; D4 withdrawn; size separate from likelihood; code-owned routine
and retry rules; honest naming of who judges; destruction rules independent of goal wording; stored ids and replay; kill criteria; a
simple rival. It also corrected my baseline with the shuffle test in §2. A remaining open point is the difference between sampling a
fresh chance and a persistent unknown, such as how strong this particular lock is. A world that re-rolls that can't be learned.
