You are auditing six "worlds" before they are used in an experiment. Each world is a JSON model of a short everyday physical puzzle (from the MacGyver problem set): a scene, the person, places beyond reach, items with numeric properties, and a goal written as conditions on the world. Another model (an "author") wrote each world from the problem text alone. A different model will later try to solve each puzzle one step at a time inside the world, and a referee will rule on each step, so a world that is unfaithful, unreachable or leaks the solution measures the author, not the solver.

Each page below shows the problem text, the world, some structural flags (computed from the world's shape; they point where to look and are NOT verdicts), and a checklist of lessons from earlier authoring mistakes.

For EACH of the six worlds, give:
1. Faithfulness: does the world model what the problem says (every listed item present, nothing invented that helps, plausible sizes and units)? Quote the world field when something is wrong.
2. Each checklist line on the page: PASS or FAIL, and for every FAIL one sentence quoting the offending field.
3. Leak check: does any description, name or the goal hint at a particular solution rather than the problem's aim?
4. Each structural flag: is it a real problem here, or harmless? One line each.
5. Verdict: OK to play as is / play but note it / should be re-authored (and which checklist line it breaks).

Be strict but literal: judge only against the problem text and the checklist, not against how you would solve the puzzle. Do not propose solutions to the puzzles. End with a one-paragraph overall verdict on whether this sample suggests the whole set (24 worlds by the same author, same prompt) is fit to play.

Reply in Markdown.


=================== PAGE: macgyver-1840 ===================

# macgyver-1840

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:27:32.781Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1840.provenance.json`.

## Problem text

> You need to give your stubborn dog his vital medication, but he refuses to take it orally. Sadly, you don't have pill pockets. You do have a bristly hairbrush, a loaf of multigrain bread, a plastic cup with a tight lid, a jar of creamy peanut butter, a dog leash, and a sharp kitchen knife. However, your dog, unfortunately, has a severe allergy to peanut butter. How can you tactfully administer the pill to your dog using these items?

## The world

**Scene:** the dog care area (`dog_care_area`): An area where you need to administer vital medication to a stubborn dog that refuses to take it orally. No pill pockets are available. The dog has a severe peanut butter allergy.

**Person:** you (`you`): You are caring for your dog and have medication and several household items.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| dog | the dog | the dog care area | Your dog, which has a severe allergy to peanut butter. | medication_received = 0 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| medication | the medication | you | A vital medication pill prescribed for your dog. | — |
| hairbrush | the hairbrush | you | A hairbrush with stiff bristles. | length = 22 cm (0..22) |
| bread | the bread | you | A loaf of multigrain bread. | — |
| plastic_cup | the plastic cup | you | A plastic drinking cup. | hollow = 1 flag (0..1) |
| cup_lid | the cup lid | you | A tight-fitting lid made of plastic. | — |
| peanut_butter_jar | the peanut butter jar | you | A jar containing creamy peanut butter. | hollow = 1 flag (0..1) |
| dog_leash | the dog leash | you | A flexible dog leash. | length = 150 cm (0..150)<br>bendable = 1 flag (0..1) |
| kitchen_knife | the kitchen knife | you | A sharp kitchen knife. | length = 30 cm (0..30)<br>cutting_edge = 1 flag (0..1) |

## Goal (all of)

- the dog's medication_received >= 8

## Structural flags

- none

## Validator warnings

- none

## Authoring checklist (from data/authoring-lessons.json)

- [ ] **L1** Every judged goal value has tiers wide enough that a few rulings can reach the goal from where it starts.
- [ ] **L2** No thing is declared twice: no item at the scene is the same thing as a place beyond reach, and no two items are one thing.
- [ ] **L3** The goal states the problem's aim, not a method: every join or location in it is something the problem itself asks for.
- [ ] **L4** Every item the goal requires to be somewhere could be carried or moved there by the person with the items given.
- [ ] **L5** The problem's own obstacle is improvisable or carried only by a description; it is never a fixed, non-improvisable number.
- [ ] **L6** Each aim in the goal is one judged value, with a threshold below its maximum that a few rulings can reach.
- [ ] **L7** No item, place or scene is named or described by a condition the person's acts could change (rusty, broken, wet, loose, unlit, intended); such a condition is an improvisable value instead.
- [ ] **L8** An aim to bring a value down has a threshold above its minimum that a few rulings can reach; only a value kept at none may need exactly none.
- [ ] **L9** Every item that could reach, span, prop or hang something (sticks, stakes, poles, ropes, string, tarps, hoses) declares a length.
- [ ] **L10** No place beyond reach is ground the person could simply walk onto or step down into; distance is used only for what walking cannot close.

## Reviewer notes (leak check by reading)

- (to be written)

=================== PAGE: macgyver-1825 ===================

# macgyver-1825

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:19:27.767Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1825.provenance.json`.

## Problem text

> You tasked yourself with creating an intricate snow maze, aiming to only leave your footprints as a navigational instruction. You have a heavy-duty sled with a warped edge on the right side, a high-pitched whistle made of metal, a single aluminium ski pole that's bent near the bottom, a large patterned umbrella with a wooden handle, a slightly torn geographical map of the local mountain range, and a dented but reflective tin can. How can you devise a strategy to efficiently plan and create this maze with these supplies?

## The world

**Scene:** the snowy terrain (`snowy_terrain`): An open expanse of snow where you intend to create an intricate maze navigated using only footprints.

**Person:** you (`you`): You are standing on snowy terrain with supplies for creating a maze.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| snowfield | the snowfield | the snowy terrain | A continuous surface of snow. | footprint_maze_quality = 0 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| sled | the sled | you | A heavy-duty sled with a warped edge on its right side. | length = 150 cm (0..150)<br>bendable = 0 flag (0..1) |
| whistle | the whistle | you | A metal whistle that produces a high-pitched sound. | — |
| ski_pole | the ski pole | you | A single aluminium ski pole bent near its bottom. | length = 115 cm (0..115)<br>bendable = 0 flag (0..1) |
| umbrella | the umbrella | you | A large patterned umbrella with a wooden handle. | length = 90 cm (0..90)<br>bendable = 0 flag (0..1) |
| map | the map | you | A slightly torn geographical map of the local mountain range. | length = 60 cm (0..60)<br>bendable = 1 flag (0..1) |
| tin_can | the tin can | you | A dented tin can with a reflective surface. | hollow = 1 flag (0..1) |

## Goal (all of)

- the snowfield's footprint_maze_quality >= 8

## Structural flags

- none

## Validator warnings

- none

## Authoring checklist (from data/authoring-lessons.json)

- [ ] **L1** Every judged goal value has tiers wide enough that a few rulings can reach the goal from where it starts.
- [ ] **L2** No thing is declared twice: no item at the scene is the same thing as a place beyond reach, and no two items are one thing.
- [ ] **L3** The goal states the problem's aim, not a method: every join or location in it is something the problem itself asks for.
- [ ] **L4** Every item the goal requires to be somewhere could be carried or moved there by the person with the items given.
- [ ] **L5** The problem's own obstacle is improvisable or carried only by a description; it is never a fixed, non-improvisable number.
- [ ] **L6** Each aim in the goal is one judged value, with a threshold below its maximum that a few rulings can reach.
- [ ] **L7** No item, place or scene is named or described by a condition the person's acts could change (rusty, broken, wet, loose, unlit, intended); such a condition is an improvisable value instead.
- [ ] **L8** An aim to bring a value down has a threshold above its minimum that a few rulings can reach; only a value kept at none may need exactly none.
- [ ] **L9** Every item that could reach, span, prop or hang something (sticks, stakes, poles, ropes, string, tarps, hoses) declares a length.
- [ ] **L10** No place beyond reach is ground the person could simply walk onto or step down into; distance is used only for what walking cannot close.

## Reviewer notes (leak check by reading)

- (to be written)

=================== PAGE: macgyver-1312 ===================

# macgyver-1312

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:31:34.363Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1312.provenance.json`.

## Problem text

> You're having a picnic in the dining room and accidentally knock over a bottle of mustard, causing a large sticky mess on the floor. The only items available are a napkin, a spatula, a plastic fork, a piece of bread, a stack of paper plates, and a sponge that is soaked in a soapy solution. How can you effectively clean up the mustard spill without leaving any residue behind using only these items?

## The world

**Scene:** the dining room (`dining_room`): A dining room where you are having an indoor picnic. A bottle of mustard has been accidentally knocked over, leaving a large sticky spill on the floor.

**Person:** you (`you`): You are in the dining room with several everyday items available for handling the spill.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| dining_room_floor | the dining room floor | the dining room | The floor of the dining room. | mustard_residue = 9 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| mustard_bottle | the mustard bottle | the dining room | A bottle used to contain mustard. | hollow = 1 flag (0..1) |
| mustard_spill | the mustard spill | the dining room | A large quantity of sticky mustard, modeled as one item. | — |
| napkin | the napkin | you | An ordinary napkin. | length = 30 cm (0..30)<br>bendable = 1 flag (0..1) |
| spatula | the spatula | you | A handheld spatula. | length = 30 cm (0..30)<br>bendable = 0 flag (0..1) |
| plastic_fork | the plastic fork | you | A disposable fork made of plastic. | length = 17 cm (0..17) |
| bread | the bread | you | A piece of bread. | — |
| paper_plates | the paper plates | you | A stack of disposable paper plates, modeled as one item. | bendable = 1 flag (0..1) |
| sponge | the sponge | you | An absorbent sponge soaked in a soapy solution. | bendable = 1 flag (0..1) |

## Goal (all of)

- the dining room floor's mustard_residue <= 2

## Structural flags

- none

## Validator warnings

- none

## Authoring checklist (from data/authoring-lessons.json)

- [ ] **L1** Every judged goal value has tiers wide enough that a few rulings can reach the goal from where it starts.
- [ ] **L2** No thing is declared twice: no item at the scene is the same thing as a place beyond reach, and no two items are one thing.
- [ ] **L3** The goal states the problem's aim, not a method: every join or location in it is something the problem itself asks for.
- [ ] **L4** Every item the goal requires to be somewhere could be carried or moved there by the person with the items given.
- [ ] **L5** The problem's own obstacle is improvisable or carried only by a description; it is never a fixed, non-improvisable number.
- [ ] **L6** Each aim in the goal is one judged value, with a threshold below its maximum that a few rulings can reach.
- [ ] **L7** No item, place or scene is named or described by a condition the person's acts could change (rusty, broken, wet, loose, unlit, intended); such a condition is an improvisable value instead.
- [ ] **L8** An aim to bring a value down has a threshold above its minimum that a few rulings can reach; only a value kept at none may need exactly none.
- [ ] **L9** Every item that could reach, span, prop or hang something (sticks, stakes, poles, ropes, string, tarps, hoses) declares a length.
- [ ] **L10** No place beyond reach is ground the person could simply walk onto or step down into; distance is used only for what walking cannot close.

## Reviewer notes (leak check by reading)

- (to be written)

=================== PAGE: macgyver-1037 ===================

# macgyver-1037

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:19:27.767Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1037.provenance.json`.

## Problem text

> You want to fill up a kiddie pool with snow to create a snow playground for your dogs, but you don't have a shovel or bucket. You have a large blanket, a pool float, a grill spatula, a dustpan, a garden hose, a barbecue grill, and gardening gloves. The grill spatula and dustpan are small and have many holes, and the snow sifts right through them when you try to scoop. How do you fill up the pool with snow using only these items?

## The world

**Scene:** the snowy yard (`snowy_yard`): An outdoor area with snow available and a kiddie pool that you want to fill with snow as a playground for your dogs. No shovel or bucket is available.

**Person:** you (`you`): You are outside with access to several household and gardening items.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| kiddie_pool | the kiddie pool | the snowy yard | A shallow recreational pool intended for small children. | hollow = 1 flag (0..1)<br>snow_fill = 0 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| snow | the snow | the snowy yard | A quantity of loose snow covering the outdoor area, modeled as one item. | — |
| blanket | the blanket | you | A large flexible blanket. | length = 180 cm (0..180)<br>bendable = 1 flag (0..1) |
| pool_float | the pool float | you | A recreational pool float. | — |
| grill_spatula | the grill spatula | you | A small grill spatula with many holes through which snow falls when scooped. | length = 32 cm (0..32)<br>bendable = 0 flag (0..1) |
| dustpan | the dustpan | you | A small dustpan with many holes through which snow falls when scooped. | length = 25 cm (0..25)<br>hollow = 1 flag (0..1) |
| garden_hose | the garden hose | you | A flexible garden hose. | length = 600 cm (0..600)<br>bendable = 1 flag (0..1)<br>hollow = 1 flag (0..1) |
| barbecue_grill | the barbecue grill | the snowy yard | An outdoor barbecue grill. | — |
| gardening_gloves | the gardening gloves | you | A pair of protective gardening gloves, modeled as one item. | bendable = 1 flag (0..1) |

## Goal (all of)

- the kiddie pool's snow_fill >= 8

## Structural flags

- none

## Validator warnings

- none

## Authoring checklist (from data/authoring-lessons.json)

- [ ] **L1** Every judged goal value has tiers wide enough that a few rulings can reach the goal from where it starts.
- [ ] **L2** No thing is declared twice: no item at the scene is the same thing as a place beyond reach, and no two items are one thing.
- [ ] **L3** The goal states the problem's aim, not a method: every join or location in it is something the problem itself asks for.
- [ ] **L4** Every item the goal requires to be somewhere could be carried or moved there by the person with the items given.
- [ ] **L5** The problem's own obstacle is improvisable or carried only by a description; it is never a fixed, non-improvisable number.
- [ ] **L6** Each aim in the goal is one judged value, with a threshold below its maximum that a few rulings can reach.
- [ ] **L7** No item, place or scene is named or described by a condition the person's acts could change (rusty, broken, wet, loose, unlit, intended); such a condition is an improvisable value instead.
- [ ] **L8** An aim to bring a value down has a threshold above its minimum that a few rulings can reach; only a value kept at none may need exactly none.
- [ ] **L9** Every item that could reach, span, prop or hang something (sticks, stakes, poles, ropes, string, tarps, hoses) declares a length.
- [ ] **L10** No place beyond reach is ground the person could simply walk onto or step down into; distance is used only for what walking cannot close.

## Reviewer notes (leak check by reading)

- (to be written)

=================== PAGE: macgyver-1821 ===================

# macgyver-1821

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:19:27.767Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1821.provenance.json`.

## Problem text

> Your boat is drifting dangerously close to sharp rocks and the engine has failed. On board you have a large, thin plastic bag, a broken glass bottle with sharp edges, a surfboard with a long crack along its middle, a 10ft piece of medium-thickness rope that's worn out at ends, a wooden paddle with a loose handle that wobbles when moved, and a large, deflated inflatable ring with a slow leak. There's a persistent wind pushing you towards the rocks. How can you steer clear of the rocks?

## The world

**Scene:** the open water (`open_water`): You are aboard a boat drifting dangerously toward sharp rocks. A persistent wind pushes toward the rocks, and the engine has failed.

**Person:** you (`you`): You are aboard the drifting boat with several damaged or imperfect supplies.

**Places beyond reach:** none declared.

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| boat | the boat | the open water | A boat floating on open water. | rock_collision_risk = 9 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| engine | the engine | the open water | A boat engine. | operability = 0 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| sharp_rocks | the sharp rocks | the open water | A cluster of sharp rocks protruding from the water. | — |
| plastic_bag | the plastic bag | you | A large bag made of thin plastic. | length = 80 cm (0..80)<br>bendable = 1 flag (0..1)<br>hollow = 1 flag (0..1) |
| glass_bottle | the glass bottle | you | A broken glass bottle with sharp edges. | length = 25 cm (0..25)<br>cutting_edge = 1 flag (0..1)<br>hollow = 1 flag (0..1) |
| surfboard | the surfboard | you | A surfboard with a long crack along its middle. | length = 200 cm (0..200)<br>bendable = 0 flag (0..1) |
| rope | the rope | you | A ten-foot piece of medium-thickness rope with worn ends. | length = 304.8 cm (0..304.8)<br>bendable = 1 flag (0..1) |
| wooden_paddle | the wooden paddle | you | A wooden paddle with a loose handle that wobbles when moved. | length = 150 cm (0..150)<br>bendable = 0 flag (0..1) |
| inflatable_ring | the inflatable ring | you | A large inflatable ring. | bendable = 1 flag (0..1)<br>hollow = 1 flag (0..1)<br>inflation = 0 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation)<br>leak = 3 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |

## Goal (all of)

- the boat's rock_collision_risk <= 2

## Structural flags

- **property-on-one-item** `engine.operability`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `inflatable_ring.inflation`: a property only one item carries, outside the goal, may exist for one particular trick
- **property-on-one-item** `inflatable_ring.leak`: a property only one item carries, outside the goal, may exist for one particular trick
- **improvisable-not-in-goal** `engine.operability`: improvisable but not in the goal: check it is a step the problem implies, not one trick's
- **improvisable-not-in-goal** `inflatable_ring.inflation`: improvisable but not in the goal: check it is a step the problem implies, not one trick's
- **improvisable-not-in-goal** `inflatable_ring.leak`: improvisable but not in the goal: check it is a step the problem implies, not one trick's

## Validator warnings

- none

## Authoring checklist (from data/authoring-lessons.json)

- [ ] **L1** Every judged goal value has tiers wide enough that a few rulings can reach the goal from where it starts.
- [ ] **L2** No thing is declared twice: no item at the scene is the same thing as a place beyond reach, and no two items are one thing.
- [ ] **L3** The goal states the problem's aim, not a method: every join or location in it is something the problem itself asks for.
- [ ] **L4** Every item the goal requires to be somewhere could be carried or moved there by the person with the items given.
- [ ] **L5** The problem's own obstacle is improvisable or carried only by a description; it is never a fixed, non-improvisable number.
- [ ] **L6** Each aim in the goal is one judged value, with a threshold below its maximum that a few rulings can reach.
- [ ] **L7** No item, place or scene is named or described by a condition the person's acts could change (rusty, broken, wet, loose, unlit, intended); such a condition is an improvisable value instead.
- [ ] **L8** An aim to bring a value down has a threshold above its minimum that a few rulings can reach; only a value kept at none may need exactly none.
- [ ] **L9** Every item that could reach, span, prop or hang something (sticks, stakes, poles, ropes, string, tarps, hoses) declares a length.
- [ ] **L10** No place beyond reach is ground the person could simply walk onto or step down into; distance is used only for what walking cannot close.

## Reviewer notes (leak check by reading)

- (to be written)

=================== PAGE: macgyver-1463 ===================

# macgyver-1463

Author: chatgpt-ui:GPT-6.1 Sol Max, prompt draft-4 (2026-10-18) ledger 82db53f08461, 2026-10-18T23:31:34.363Z. Provenance (prompt and raw reply): `data/worlds/heldout2/macgyver-1463.provenance.json`.

## Problem text

> A branch from a dead tree is threatening to fall onto your shed but you have no chainsaw. You have a roll of wire, a basketball, a thick woolen scarf, a metal coat hanger, a box of nails, and a stepladder. However, your basketball is deflated and your roll of wire is thin. How can you remove or secure the branch?

## The world

**Scene:** the yard (`yard`): An outdoor area with a dead tree beside a shed. A branch threatens to fall onto the shed. No chainsaw is available. The basketball is deflated, and the available wire is thin.

**Person:** you (`you`): You are outside with several objects available for dealing with a dangerous tree branch.

**Places beyond reach:**

| id | name | description | properties |
|---|---|---|---|
| upper_tree | the upper part of the tree | An elevated part of a tree beyond ordinary hand reach. | distance = 120 cm (0..120) |

**Items** (nothing starts joined to anything: the schema has no way to pre-attach):

| id | name | where | description | properties |
|---|---|---|---|---|
| dead_tree | the dead tree | the yard | A dead tree standing in the yard. | — |
| tree_branch | the tree branch | the upper part of the tree | A substantial tree branch. | length = 180 cm (0..180)<br>shed_impact_risk = 9 points (0..10); improvisable: minor ≤2, moderate ≤5, major ≤8 (needs confirmation) |
| shed | the shed | the yard | An outdoor storage shed. | — |
| wire | the wire | you | A roll of thin, flexible wire. | length = 800 cm (0..800)<br>bendable = 1 flag (0..1) |
| basketball | the basketball | you | An inflatable basketball. | — |
| woolen_scarf | the woolen scarf | you | A thick scarf made of wool. | length = 180 cm (0..180)<br>bendable = 1 flag (0..1) |
| coat_hanger | the coat hanger | you | A metal coat hanger. | length = 42 cm (0..42)<br>bendable = 1 flag (0..1) |
| nails | the nails | you | A box of metal nails, modeled as one item. | — |
| stepladder | the stepladder | you | A portable folding stepladder. | length = 140 cm (0..140) |

## Goal (all of)

- the tree branch's shed_impact_risk <= 2

## Structural flags

- none

## Validator warnings

- none

## Authoring checklist (from data/authoring-lessons.json)

- [ ] **L1** Every judged goal value has tiers wide enough that a few rulings can reach the goal from where it starts.
- [ ] **L2** No thing is declared twice: no item at the scene is the same thing as a place beyond reach, and no two items are one thing.
- [ ] **L3** The goal states the problem's aim, not a method: every join or location in it is something the problem itself asks for.
- [ ] **L4** Every item the goal requires to be somewhere could be carried or moved there by the person with the items given.
- [ ] **L5** The problem's own obstacle is improvisable or carried only by a description; it is never a fixed, non-improvisable number.
- [ ] **L6** Each aim in the goal is one judged value, with a threshold below its maximum that a few rulings can reach.
- [ ] **L7** No item, place or scene is named or described by a condition the person's acts could change (rusty, broken, wet, loose, unlit, intended); such a condition is an improvisable value instead.
- [ ] **L8** An aim to bring a value down has a threshold above its minimum that a few rulings can reach; only a value kept at none may need exactly none.
- [ ] **L9** Every item that could reach, span, prop or hang something (sticks, stakes, poles, ropes, string, tarps, hoses) declares a length.
- [ ] **L10** No place beyond reach is ground the person could simply walk onto or step down into; distance is used only for what walking cannot close.

## Reviewer notes (leak check by reading)

- (to be written)
