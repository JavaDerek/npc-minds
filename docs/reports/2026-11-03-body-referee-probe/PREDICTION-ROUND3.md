# Prediction for round 3, written before the run (2026-11-04)

**Question.** In round 2 the residual 25% (`move_to`/`insert` of the analgesic on ingestion acts) sat only in the two
worlds that named the value `tooth_pain`; the world that named it `pain` had none. Is it the name or the world?

**Arm A, crossover (the clean test).** The three L18 worlds, each played under both names, with the property id renamed
and nothing else changed. 6 arms, same 5 steps, same referee (Gemma 4 31B turbo, the 27 questions as shipped, temperature 0.7), 20 samples a
step, so 100 rulings an arm.

**Arm B, fresh worlds.** 8 more worlds from the same problem text, Fable author and Fable audit with up to 2 re-authors, as the
lab does. Those that pass go through the same 5 steps at 10 samples a step.

**Predicted.** The name is about half of it: renaming `tooth_pain` to `pain` lifts improvise in worlds 2 and 3 by 15 to 25
points; world 1 falls by less going the other way, because ingestion is a transfer in the engine's own terms and that reading
survives any name.

**Decision numbers, set now.**
- Name effect = mean improvise rate under `pain` minus under `tooth_pain`, per world. **Lesson** (name the value for what it measures on
  the person) if the mean effect across the 3 worlds is at least 20 points and has the same sign in all 3.
- **No lesson** if the mean is under 10 points or the signs differ. Then the residual is the world or the act, the referee
  stays as it is, and step 4 goes ahead.
- Between 10 and 20: a lead only, no lesson, and step 4 goes ahead.
- Arm B can only support or undercut this; it cannot trigger a lesson on its own, since the author picks the name along with everything else.
- Noise: about plus or minus 10 points per arm at 100 rulings, more in practice since rulings within a step are correlated.
