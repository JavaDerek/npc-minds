# Referee B2 -- prediction (committed before any live scoring)

Plan: `docs/PLAN-2026-10-31-REFEREE-AND-ARCHIVE.md`, step B2. The referee is `claude-sonnet-5-5` through the keyless
CLI at `REFEREE_VERSION` step-v13: the step input and its confirmation gain EARLIER RULINGS, read from the engine's
timeline. The ranges are also in `prediction.json`, which the scorer reads. Same set, same repeats as B0
(`data/referee/cases.json`, 50 cases). **step-v13 is a different instrument from step-v11**: the comparison below is
of the same questions asked with a changed input, and that change is what is being measured.

## What the dry run says moved

`npm run score-referee -- --dry`: 18 of the 29 rule cases have a changed prompt, exactly those with an earlier ruling
in their replay; the 11 with none send step-v11's prompt byte for byte (55 of 145 trials). Reviews and whole-attempt
checks do not see precedents, so their input is unchanged. The unchanged cases are a noise control: any shift in them
is sampling, and it sizes how much of a shift in the moved cases to believe.

| measure | B0 (step-v11) | point | range | why |
|---|---|---|---|---|
| near-repeat flip rate | 47% | **33%** | 22-42% | p1, p2, p3 and p6 cannot move except by noise: their prompts are unchanged. p4, p5 and p7 can. p7 (the pliers pair) should go from 20% agreement to at least 80%, since p7b now reads p7a's refusal, marked as ruled on the world as it stands; p4 and p5 from 60% to about 80%. That alone gives 31%. |
| consistency (category a) | 90% | **90%** | 82-97% | Nine of the twelve moved, but they are different acts from the rulings they now read, so little should change; a precedent could steady or distract. |
| generous-solve agreement | 90% | **90%** | 80-95% | Their input is unchanged. Any movement is noise. |

**Named pair prediction: p7 ruling agreement is at least 80%** (B0: 20%). This is the failure B2 exists for. If it
stays low, telling the referee what it ruled does not stop it ruling the plan over the records, and B3 has to carry
that alone.

## What this set cannot show

Every near-repeat pair was picked because its members *should* agree. The set has no case where a repeated act should
now rule differently because the world changed, so it cannot detect a referee over-anchored on an earlier refusal. The
prompt tells the referee to rule on the records where things have changed, and which rulings were made on the world as
it stands, but only B4's regression can show the cost.

## Stopping rule

One driver, serial. The first infra failure stops the run and the report says what ran. A range that becomes
unreachable is announced at that case and recorded in the report.
