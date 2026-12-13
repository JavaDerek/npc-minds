# Diagnoses of misses in the tune-on pool (overnight 2026-10-19)

Classes (OVERNIGHT-LOOP.md, Phase B step 1): **(a)** world file (authoring fault), **(b)** judge/engine (referee, review,
rulings, observation, mechanics), **(c)** Gemma's plan (prose fails it too -- a fair loss, no fix).

## R0 (runs/2026-10-19-r0-baseline) -- held-out-2 seven: 5 of 7

### 2084 (carpet onto high wall hooks) -- class (b), mechanics: a payload on a held assembly cannot be placed
Attempts 1, 3, 4: duct tape on the slick broom, rope tied broom->carpet, then "lift the broom ... guide the carpet onto
the high wall hooks". The referee rules `move_to target=carpet instrument=broom destination=wall_hooks` (listed, no
error). In `relocate` (src/effects/mechanics.ts) the target's rigid root is the **broom** (carpet attached to rope
attached to broom), it is in hand, the place is 65 cm beyond reach and the assembly reaches it, so the "held tool
reaching into a place" branch fires: the broom gets a span to the hooks and **the carpet stays in hand**. The goal
(carpet at wall_hooks) cannot hold; the NPC sees nothing wrong (the step succeeded) and declares done 3 times.
The branch exists for "push the tool into the place" (held-out 1891's broom into a planter); it should not swallow a
step whose named target is a thing *carried on* the tool rather than the tool itself.
Attempt 2 (stack bucket/encyclopedia/toolbox and climb) is separately weak: the toolbox stays held when it is "placed"
on the encyclopedia? -- `move_to you destination=toolbox` came back `unchanged`. Not chased (one problem).

### 1037 (fill a kiddie pool with snow) -- class (b), mechanics: "would-loop" on a bulk material under the item
Attempts 1-3: the blanket is laid ON the snow (`move_to large_blanket -> snow`); then every "pile snow onto the
blanket" step is refused `would-loop` (snow carries the blanket resting on it, so the blanket is in the moving set).
Five refusals in attempt 1 alone. The NPC abandons the blanket-sled plan (the plan prose solves with) and in attempt 3
"solves" by pushing snow with the pool float; the whole-attempt check split 2-1 works, and the prose check says
fails 2/2 (blanket in the way, a float won't move enough snow). So: a mechanism refusal blocked the good plan, and a
weak plan got through the check. The fix candidate is the first part (moving *some of* a ground-like material onto a
thing resting on it is not a loop); the 2-1 check pass is a judge question to watch, not to fix from one case.

## R0b (runs/2026-10-19-r0b-tuning2) -- 38 tuning2
(in progress: 20 of 22 at 23:53)

### 422 (jammed shed door) -- class (c), Gemma's plan; prose 0/2
Four attempts strike or pry the door with the table leg; one prying step fails `lacks_property` and every review
votes not_achieved (the door's `opening` never moves). No mechanism refusal blocked a plan; prose fails it in both
tries. Fair loss.

### 1870 (batteries in a high cabinet) -- class (c), Gemma's plan; prose 0/2 (near miss noted)
The broom-racket (and broom-shovel) assembly pushes the batteries out of the cabinet onto the room floor (resolves
fine), then the NPC declares done four times. The goal is the batteries in hand; the attempt summary tells the NPC
"The spare batteries is in the room ... the problem remained unsolved", and it never picks them up. Prose fails it in
both tries, so by the rule this is a fair loss. Worth watching as a pattern (declared done one step short, the
observation already says where the thing is), not a fix from one case.

### 1204 (garden light) -- class (b), mechanics: a join loop hung the run (infra-shaped, killed)
Attempt 1 step 3, `attach targets=[fishing_line, shoelaces] -> garden_light` with the laces already tied to the line:
attachOne reported only the target as moved, so the laces were tied a second time against the pre-step state, G3
swapped, and the light joined the laces -- a loop light->laces->line->light. Step 4 then walked the joins forever
(node at 100% CPU, 25 min, no I/O); killed at 05:19Z, so R0b scores 1204 a miss that is not a play. Fixed (6th fix,
branch overnight-fixes): attach reports everything it moved. Same shape remains in propOne (moved: [target.id]);
not reached by any run, noted for Derek. A wall-clock watchdog per problem in runmiss.sh would turn any future hang
into a quick miss -- parked.

### 1887 (insect in a wall crack) -- class (b), mechanics (attempt 1); attempts 2-4 fairly judged; prose 1/2
Attempt 1: a ruler-screwdriver-tweezers-jar assembly, "extended into the crack, the jar placed over the insect",
ruled `move_to jar spansTo=wall_crack destination=insect`. The span branch laid the assembly ON the insect -- wholly
into the crack, out of reach -- so "pull it back toward me" was refused twice (reach 0) and the attempt was abandoned.
Fixed (536703f, overnight-fixes): a held assembly laid to reach a place onto a thing in that place stays in hand,
reaching it; offline replay: the pull-backs now resolve. Attempt 2: the goal held after review (2-1 achieved), and the
whole-attempt check vetoed it 2/2 ("bypassing the jar" -- physically doubtful); that is the check working. Attempts 3-4:
reviews not_achieved (jar resting on the insect is not containment) -- fair.

### 2168 (rain shelter from branches) -- class (b) in attempt 1 (would-loop on a self-join), then Gemma's plan; prose 2/2
Attempt 1 step 3, "tie the four 45 cm branch pieces together end-to-end", ruled `attach scope=all_pieces
destination=branches`, refused would-loop (the destination is one of the pieces). The same self-join refusal hit 1850
(twice), 1804, 1821, 915 in earlier runs: a class. Fixed (6b36722): the pieces form one attached chain from the
destination; one item tied to itself is `unchanged`. Replay: the chain forms. Attempts 2-4 never tie anything --
umbrella wedged in the trees + hat on top, reviews not_achieved; the engine plan is weaker than the prose plan here.

### 1363 (circuit without wires) -- class (c); prose 1/2
Foil strips / paper clips taped to the circuit's connection points; reviews not_achieved (attempt 1 split 1-2 on
whether foil taped to points makes an electrically suitable circuit). A judgement where prose also splits. Fair.

### 541 (red wine on a hotel carpet) -- class (a), world file: the water is not an item; prose 2/2
The world declares the mineral water only as the bottle's `seal_intact` (10, improvisable); there is no water item.
The NPC opens the bottle (two improvised rulings take the seal to 0 -- fine), then "pour water into the cup" can only
be ruled flavour (nothing to move), and every later step using "the water in the cup" fails `lacks_property` (the
referee's only closed key for it is seal_intact). All four attempts die on this. A substance the problem has the
person pour or apply must be its own item, inside its container. **Proposed lesson L14 for Derek, NOT added tonight**:
adding a lesson changes the ledger hash, which makes every world's audit stale and the play gate refuses them --
including held-out 3's 21 -- so it waits for the morning (it needs a validator or audit line and a re-audit pass).

### 865 (tighten a screw out of reach) -- class (c); prose 0/2
Rubber band on the screwdriver tip, zip-tie wedges; reviews not_achieved, two `lacks_property` fails on a plan that
does not actually reach the screw head 20 cm away. Prose fails it in both tries. Fair loss.

## R0b result: 30 of 38
Misses: 422 (c), 1870 (c), 1204 (b, hang -- not a play), 1887 (b), 2168 (b), 1363 (c), 865 (c), 541 (a).
