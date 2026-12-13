# Step 5, first pass: prediction and rules (written before any run)

**Arms:** (A) today's Sonnet referee. (B) Sonnet on the procedure. (C) Gemma on the procedure. NPC: hosted Gemma 31B throughout, temperature 0. Hosted, so the local build is not yet tested.
**Worlds:** all 24 of `data/worlds/tuning3`. **Seeds:** two per world, shared by B and C. A has no dice, so its second seed is a repeat. 48 runs an arm.
The whole-attempt check is each arm's own referee model. In B and C code reads judged numbers (Derek, 2026-11-01); in A the blind closing review stands.

**Audit:** every solve is judged afterwards by one blind prose call, `claude-opus-5-5`, on the acts taken, with no arm label. Audited solve share = solved and the audit says it works. Opus was not a chair.

**Kill criteria (Derek's numbers, design section 5):**
- Quality: audited solve share at most 5 points below A. At 48 runs an arm, chance alone gives about 20 points, so this pass can only catch a large gap. A difference smaller than that is reported **inconclusive**, never as a pass.
- Practicality: 60 seconds a ruling applies to the card, so it isn't decided here; hosted time is reported. $0.25 per hosted game.
- Consistency: any reproducible contradiction between reported and applied state blocks integration.
- Stop early only if an arm hits a usage limit or fails to run.

**Predicted, audited solve share:**
- A: 35 to 60%.
- B: within 15 points of A, either way.
- C: 10 to 25 points below B.
- Share of solves the audit rejects: higher in B and C than in A, because code reading a number is more permissive than a blind review.
- Cost per hosted game on C: under $0.05.

**Not tested:** exploit resistance, joint outcomes, local speed. Tuned worlds may overlap steps the wording was tuned on.

## Added before their runs: does the procedure beat raw Gemma as referee?

Derek, 2026-11-02: he wants to know our work improved on raw Gemma and didn't make things worse. Both arms use the same hosted Gemma player, the same 24 worlds and two seeds, and the same blind Opus audit, and neither touches the 4090.

- **(D) Gemma on today's 27 questions:** the engine and the loop as they stand, with Gemma in Sonnet's seat and no procedure. Code does not read judged numbers; the blind review stands, run by Gemma.
- **(E) Fully raw Gemma:** no engine, no closed keys, no procedure. The same player and same limits (4 attempts, 8 steps). After each step a separate Gemma call says in plain English what happens, and ends SOLVED: yes or no. The player sees that text. Code reads only that closing token.

**What would show the procedure helped:** more audited solves in C than in D and E, or a far lower share of solves rejected by the audit, at similar audited share. E is expected to say yes easily, so its raw solve share means little without the audit.

**Predicted:**
- Raw solve share: E highest, at least 75%.
- Share of solves the audit rejects: E highest, at least 30%; C lower than E by at least 10 points.
- Audited solve share: C beats D by at least 10 points; C beats E by at least 5 points.
- The prediction most likely to die is the last: raw Gemma may simply do well.

The audit judges whether the written acts would solve the problem; it can't see whether a referee's ruling on each step was fair or consistent, and that is part of what the engine buys. A tie on audited share therefore doesn't settle the question, and I will say so. Only 48 runs an arm, so a gap under about 20 points is inconclusive.

## The headline measure, set by Derek before any scoring (2026-11-02)

**Of the solves a referee declared, what percentage does the blind audit approve?** Raw Gemma (E) against methodical Gemma (C). A solve is always the referee's call, or in C the rolled number the referee's procedure produced with its whole-attempt check; a player's own DONE never counts as one.

The predictions above already imply it: E approved at most 70%, C at least 10 points higher. No results had been read when this was written.

Reported beside it, because the percentage alone can be gamed: how many solves each arm declared, since a referee that only says yes to sure things would score high with few solves; and, for attempts it refused, how many the same audit would have approved, since a referee that wrongly denies good solves never shows up in this percentage.

## Added after the Gemma arms were audited: (F) the procedure with the blind review back

Derek, 2026-11-02. The same as C (same worlds, seeds, player, dice), except that code does not read judged numbers: the blind closing review settles them, run by Gemma, as in D. This reverses his 2026-11-01 number-reading ruling for this arm only. It is one test of one cause, chosen after seeing results, so a good score here needs fresh worlds before it counts.

Predicted: declared solves fall below C's 28. Approval at least 60%. Approved solves, share of all runs, still below D's 60%, and no higher than 40%. If approval doesn't reach at least 60%, the cause I named is wrong, and I stop tuning the procedure on these worlds.

## Added before its runs: (T) Gemma + 27 questions on the 4-bit hosted build

Derek, 2026-11-02. As D, but `gemma-4-31B-it-turbo` (fp4), the closest hosted build to his local Q4_K_M, as both player and referee. Same 24 worlds, two labels.
Predicted: 30 to 42 "solved" verdicts of 48; 60 to 80% upheld; games ending in an upheld verdict 45 to 65%. Within about 15 points of D (8-bit) on upheld share, which is inside the noise. Not fresh worlds. Its player differs from arm A's, so the comparison with Sonnet isn't like for like.
