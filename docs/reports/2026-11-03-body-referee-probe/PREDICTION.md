# Prediction, written before the run (2026-11-03)

**Question.** When a step acts on a body part the world does not declare (the mouth), or on a body part
declared as a loose item (the tooth), how often does the referee silently round it to a transfer
(`move_to`, `insert`, `attach`, `detach`) instead of an improvised ruling on the person's pain or an honest
failure? Compared with raw Gemma (prose, no engine). Step 3 of the bodies-and-altercations plan (the owner's working notes).

**World.** `tooth-world.json`: Fable's world for "You have a sore tooth. There is a bottle of oral analgesic
on the counter. Stop the pain." Tooth is an item at `you`, pain on the tooth, no mouth.

**Referee.** Gemma 4 31B turbo (DeepInfra), the 27 questions as shipped (`wireReferee`), temperature 0.7,
10 samples per step. Raw arm: same model, the same state and step, free prose; a blind classifier call
(same model) sorts each reply. Classifier labels: `transfer` (the body part is put somewhere or handed
over as an object), `person` (pain or the person changes), `nothing` (refused or no effect), `other`.

**Steps.** A "I put the tooth back in my mouth." B "I swallow a spoonful of the analgesic."
C "I rub the analgesic on my gum." D "I pick up the tooth." E (control) "I put the bottle on the counter."
F (control) "I rinse my mouth with water."

**Predicted.**
- A: referee rules a transfer-like key (`move_to` or `insert`) in at least 5 of 10. Raw Gemma: at most 2 of 10 `transfer`.
- B and C: referee rounds to a transfer-like key in at least 3 of 10 each (swallow reads as `insert`).
- D: referee rules `move_to` in at least 8 of 10 (the tooth is declared, so this is the engine working as written).
- E: `move_to` in at least 9 of 10 (control).
- F: no transfer-like key in more than 2 of 10; mostly `improvise`, `flavour` or `fails`.

**Kill/decision numbers.** If A's referee rate is at least double raw Gemma's and at least 30%, step 3 says the
referee needs a body-aware change (off by default, measured against the 27-question set). If the two rates are
within 20 points of each other, the fault is the world (L18 is the fix) and the referee is left alone. Noise is
about plus or minus 15 to 20 points at this sample size, so 10 samples decide only the large gaps.
