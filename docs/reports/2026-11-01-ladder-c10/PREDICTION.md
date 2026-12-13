# Model ladder on one case -- prediction (written before any call)

**Question:** before anyone tunes a prompt for a hard ruling, how far could the prompt go, and where does the local
referee stand against that? One case, the referee's input unchanged (step-v13), down the models: Fable, Opus, Sonnet,
Haiku, then the local referee.

**Case:** c10-1089-extend, chosen because Sonnet split on it in B2 (extend 3, cut 2), its prompt carries earlier rulings
that pull one way, and the step's own words say what is right. Five trials a rung, as the set scores a rule case.

**The key, written before the calls:** ruling `extend`, target `duct_tape`, instrument `none`. The step says "without
cutting them", so `cut` is wrong whatever the two earlier rulings did. This key is my reading, not an owner's label.

**The rule for reading it:** the top rung is a ceiling only if it is steady and right. If Fable splits or misses, the
case is not a capacity test, and the rungs below cannot be read against it.

| rung | predicted extend, of 5 |
|---|---|
| claude-fable-5-1 | 5 |
| claude-opus-5-5 | 4 or 5 |
| claude-sonnet-5-5 | 2 to 4 (B2: 3) |
| claude-haiku-5-5 | 1 to 3 |
| local referee (gemma4:31b, thinking off, temperature 0) | 0 to 2 |

**What one case cannot do:** it cannot rank these models as referees. It can only test whether the method is worth
having: whether a steady top rung exists, and whether the steps down it say something a re-score cannot.

## Second instance, added after c10's rungs and before any c01 rung below Fable

c10 failed the rule above: Fable split (cut 3, extend 2), and the order inverted (Opus extend 0, Sonnet 4, Haiku 5). So
Fable was screened at 5 trials on three other unsteady cases, each of which it answered unanimously. **c01-422-fails**
is taken as the instance because Sonnet scattered most there in B2 (fails 3, flavour 1, improvise 1).

The reference is Fable's own unanimous answer: ruling `improvise`, target `shed_door`, instrument `table_leg`. That is
the method's definition of "as good as it gets", not proof it is right, and the case's logged ruling was `fails`.

| rung | predicted improvise, of 5 |
|---|---|
| claude-opus-5-5 | 4 or 5 |
| claude-sonnet-5-5 | 1 to 3 (B2: 1) |
| claude-haiku-5-5 | 0 to 2 |
| local referee (gemma4:31b, thinking off, temperature 0) | 0 to 2 |

## Screen of hosted models that fit a 24 GB card, added before any of its calls

Twenty-two models served by DeepInfra (Muse included, on the owner's word), five trials on each of c01, c09 and c12: 15
trials a model. Reference: Fable's unanimous answers. A trial matches when the engine applied the same effect:
c01, `shed_door.opening` raised, moderate after any confirmation; c09, `aluminum_foil` inserted into `lunchbox`; c12,
`blanket` attached to `book_set`.

Temperature 0.7, not the local chair's 0, because at 0 a fragile answer looks steady. Thinking is asked off where the
model takes `reasoning_effort`. Hosted weights are not the GPU host's Q4 builds, so a good score earns a local run, not the chair.

Predicted, of 15:

- Hosted gemma-4-31B-it: at most 8. It ruled `fails` on c01 locally.
- Best model on the list: 10 to 13, and none reaches 15.
- Muse scores at least what Gemma scores. Its old 36/43 is pre-reset and not counted, so this is a guess.
- Every model under 10B scores at most 6.
