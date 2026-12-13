# tuning3 diagnoses

## T3-R0a (runs/2026-10-19-t3-r0a): 8 of 12 (predicted 10)

### 795 (clean a pool floor) -- class (b), observation: a length that can grow was shown without its stretch; prose 2/2
The collapsible net is declared length 65 of max 120 cm; the NPC saw "length 65 cm". It sleeved the mop into the net
(an insertion, which adds no reach) and never extended the net. 61 items across the sets declare such a stretch.
Fixed (e8f2e53, branch t3-fixes): "length 65 cm (extends to 120 cm)". (Prose's own answer -- extend the net -- is
accepted by the prose referee though 120 < 165 cm; the engine's numbers are stricter than the prose judge here.)

### 1622 (measure a sidewalk) -- class (b), the NPC protocol: repetition vs the step budget; prose 2/2
Heel-to-toe with the shoe, one step per shoe length; all four attempts used their 8 steps on identical moves and hit
the step budget the NPC was never told about. Same shape on 1037 and 1363. Fixed (prompt step-v2, branch t3-fixes):
the budget is stated (held to MAX_STEPS_PER_ATTEMPT) and a repeated action is one step with how many times.

### 1076 (tent leak 60 cm up) -- class (c), Gemma's plan; prose 2/2
Every attempt hangs a tin can under the leak on a tarp/sketchpad pole -- catching drips, while the goal is the panel's
leak. Attempt 4 held and the check vetoed 2-1. The sketchpad declares no length (so added no reach): an L9 miss in one
world, noted only.

### 436 (fence about to collapse) -- class (c); prose 0/2
The chess board props the fence; goal held in all 4 attempts; the check vetoed each (fails), as prose does. Fair.

## T3-R0b (runs/2026-10-19-t3-r0b): 9 of 12 (predicted 10). T3-R0 total: **17 of 24** (target 20)

### 916 (power cut, one small candle) -- class (b), judge: the closing review is stricter than prose; prose 2/2
The engine plan is prose's own plan (foil-lined lunchbox reflecting the candle); the prose referee accepts it, the
closing review rules room visibility not >= 8 (1-2 on attempt 1, 0-2 after). Also "reshape the foil into a bowl" was
refused missing-slot (no bowl among the bend shapes) -- minor. One case of the review vs prose on a judged goal value;
recorded, not tuned from one problem.

### 392 (wobbling wall clock, stripped screw) -- class (c); prose 1/2
Toothpick, paper clip, credit card, tweezers, banana in the stripped screw head: eleven `fails` (lacks_property), the
one held attempt vetoed 2-0. Prose splits. Fair.

### 334 (glass shard in a mattress) -- class (c); prose 0/2
Band-aid on the shard; the one held attempt vetoed 2-0; prose exhausted both tries. Fair.
