# Referee step-v15 -- prediction (committed before any live call, 2026-11-06)

**Why.** The cost-omission probe (`docs/reports/2026-11-06-cost-omission/`): 40 of 58 lost costs were named, citing the
instrument's description, and refused as off source. Derek: allow it (step-v15), replay, then rerun the probe.

**Change.** The six consequence questions' citation sentence now allows "the description of the tool or the target the
step names (source "desc:<that item>")", and code accepts those two sources for them. Nothing else in the input moved
(27fa615; the hash pins put v14's sentence back and match).

## A. Replay: the referee set, Sonnet, same as step-v14's

| measure | B2 | v14 | point | range | why |
|---|---|---|---|---|---|
| consistency | 88% | 88% | **88%** | 82-97% | the ruling key is not asked to change |
| near-repeat flip rate | 33% | 49% | **45%** | 30-55% | three runs gave 47, 33 and 49 on 7 pairs: the band is noise this wide, and v14's range was set too narrow |
| generous-solve agreement | 95% | 85% | **90%** | 80-95% | input unchanged |
| improvise trials carrying a consequence | 0 of 17 | 0 of 24 | **5%** | 0-25% | MacGyver descriptions state few second changes |
| listed trials carrying a consequence | 5 of 94 | 1 of 82 | **8%** | at most 25% | a description may now supply one; this is the harm to watch |

## B. The cost probe again, Gemma, same 13 steps, 10 each, its fixed check (`runs/costProbe.mts`)

A cost now also counts when the consequence cites the description of the instrument or target the step names.

- **Pooled over the 12 orders and gifts: a cost in 75-95% of trials** (point 85%: last time's 62 plus most of the 40).
- The five steps that kept a cost in 3 of 10 or fewer last time each keep one in at least 6 of 10.
- The treaty of alliance: still none in at least 9 of 10.

## Decision

- A and B in range: step-v15 is the referee, and I recommend the measured run to Derek (it needs a top-up).
- Listed or improvise consequences above 25% in A: v15 invents costs in MacGyver; it goes to Derek with the cases.
- B under 75%: something else drops the cost; the report says what, from the replies.

Stopping rule as before: the first infra failure stops a run; a range that becomes unreachable is announced at that point.
