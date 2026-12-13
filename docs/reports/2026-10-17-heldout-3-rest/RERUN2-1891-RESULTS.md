# Second re-run of held-out 1891 (whole-result judgement) — invalidated by a harness bug

2026-10-17 23:34–23:42 Chicago, lease e6d3a216df9d, code 0f106cb. The card's other tenant restored.

**Result: not solved** (prediction ~60%) — but the run does not measure the new rule fairly.

| attempt | fern inside wide planter | review | confirmation |
|---|---|---|---|
| 1 | yes | unharmed | **no — wrong question** |
| 2 | yes | harmed | — |
| 3 | no (step budget) | harmed | — |
| 4 | no (step budget) | unharmed | wrong question |

**Bug (a5d8f96):** the review's confirming call was sent the *per-step* confirmation question ("does the step as
written plausibly make a change that large?") and cited a step's words ("broken tip") instead of judging the finished
arrangement from the records. Attempt 1 would very likely have solved with a correct confirmation. Fix in progress as a
class rule: every confirmation asks the question of the thing it confirms, guarded by a test.
