# Held-out 2 audit by Gemini (Argon, thinking High)

Run 2026-10-18 by browser in Derek's Gemini, at his request, on the six seed-picked pages. The prompt is `docs/audit/heldout2/GEMINI-AUDIT.prompt.md`. Gemini's reply follows verbatim. Saved unread; Claude then read it at Derek's instruction (2026-10-18) to turn its findings into lessons and validator rules. So the six audited worlds have been seen by the builder; every change made from them is to authoring (ledger, prompt, validator, audit), never to the NPC, referee or loop.

---

## macgyver-1840

### 1. Faithfulness

Mostly faithful: every item from the problem text is present, no helpful extra items are invented, and sizes and units (`hairbrush` at `22 cm`, `dog_leash` at `150 cm`, `kitchen_knife` at `30 cm`) are plausible. The "plastic cup with a tight lid" is reasonably split into `plastic_cup` and `cup_lid` since the schema cannot pre-attach items. Two minor modeling omissions exist:

* `dog` (`description`: `"Your dog, which has a severe allergy to peanut butter."`) omits that the dog is stubborn and refuses to take pills orally, placing that detail only in `dog_care_area` (`"An area where you need to administer vital medication to a stubborn dog that refuses to take it orally."`).
* `bread` (`description`: `"A loaf of multigrain bread."`, `properties`: `—`) declares no physical properties such as `bendable = 1`.

### 2. Checklist

* **L1:** PASS
* **L2:** PASS
* **L3:** PASS
* **L4:** PASS
* **L5:** PASS
* **L6:** PASS
* **L7:** PASS
* **L8:** PASS
* **L9:** PASS
* **L10:** PASS

### 3. Leak Check

No leak. The goal (`the dog's medication_received >= 8`), item names, and descriptions state the problem's aim and starting inventory without hinting at any specific administration method.

### 4. Structural Flags

* None declared.

### 5. Verdict

**Play but note it** — passes all checklist lines (`L1`–`L10`), though `dog` omits the oral-refusal trait from its own item description (leaving it only on the scene `dog_care_area`) and `bread` has no numeric properties.

---

## macgyver-1825

### 1. Faithfulness

Faithful: every item in the prompt (`snowfield`, `sled`, `whistle`, `ski_pole`, `umbrella`, `map`, `tin_can`) is present, nothing extra is invented, and the dimensions (`sled` `length = 150 cm`, `ski_pole` `length = 115 cm`, `umbrella` `length = 90 cm`, `map` `length = 60 cm`) are realistic.

### 2. Checklist

* **L1:** PASS
* **L2:** PASS
* **L3:** PASS
* **L4:** PASS
* **L5:** PASS
* **L6:** PASS
* **L7:** FAIL — The scene `snowy_terrain` (`"An open expanse of snow where you intend to create an intricate maze navigated using only footprints."`) and items `ski_pole` (`"A single aluminium ski pole bent near its bottom."`), `map` (`"A slightly torn geographical map of the local mountain range."`), and `tin_can` (`"A dented tin can with a reflective surface."`) bake `"intend"` and alterable physical conditions (`"bent"`, `"slightly torn"`, `"dented"`) into static descriptions rather than improvisable values.
* **L8:** PASS
* **L9:** PASS
* **L10:** PASS

### 3. Leak Check

No leak. The goal (`the snowfield's footprint_maze_quality >= 8`) directly reflects the prompt's objective without favoring any particular tool or strategy.

### 4. Structural Flags

* None declared.

### 5. Verdict

**Play but note it (breaks L7)** — the static condition descriptions on `snowy_terrain`, `ski_pole`, `map`, and `tin_can` technically violate `L7`, but because the goal is evaluated entirely through `snowfield.footprint_maze_quality`, they are unlikely to block play unless a solver attempts to alter those item flaws directly.

---

## macgyver-1312

### 1. Faithfulness

Every listed supply (`napkin`, `spatula`, `plastic_fork`, `bread`, `paper_plates`, `sponge`, plus `mustard_bottle`) is present with plausible dimensions (`napkin` `30 cm`, `spatula` `30 cm`, `plastic_fork` `17 cm`). However, the world models the spilled mustard redundantly across both `dining_room_floor` (`mustard_residue = 9 points (0..10)`) and a separate featureless item `mustard_spill` (`"A large quantity of sticky mustard, modeled as one item."`, `properties`: `—`).

### 2. Checklist

* **L1:** PASS
* **L2:** FAIL — The spilled mustard is declared twice: once as the standalone item `mustard_spill` (`"A large quantity of sticky mustard, modeled as one item."`) and once as the property `mustard_residue = 9 points (0..10)` on `dining_room_floor`.
* **L3:** PASS
* **L4:** PASS
* **L5:** PASS
* **L6:** PASS
* **L7:** FAIL — The item `sponge` (`"An absorbent sponge soaked in a soapy solution."`) and the scene `dining_room` (`"A bottle of mustard has been accidentally knocked over, leaving a large sticky spill on the floor."`) hardcode changeable states (being soaked/wet and the spill remaining on the floor) into static descriptions instead of improvisable values.
* **L8:** PASS
* **L9:** PASS
* **L10:** PASS

### 3. Leak Check

No leak. The goal (`the dining room floor's mustard_residue <= 2`) captures the cleanup aim cleanly without prescribing an order of operations or tool choice.

### 4. Structural Flags

* None declared.

### 5. Verdict

**Should be re-authored (breaks L2 and L7)** — having both `mustard_spill` (with no properties) and `dining_room_floor.mustard_residue` creates ambiguity for the solver and referee if actions target `mustard_spill` rather than `dining_room_floor`, and `sponge`'s `"soaked in a soapy solution"` state is static text.

---

## macgyver-1037

### 1. Faithfulness

Mostly faithful: all seven items from the prompt (`blanket`, `pool_float`, `grill_spatula`, `dustpan`, `garden_hose`, `barbecue_grill`, `gardening_gloves`) plus `kiddie_pool` and `snow` are present, nothing extra is invented, and the declared lengths (`blanket` `180 cm`, `grill_spatula` `32 cm`, `dustpan` `25 cm`, `garden_hose` `600 cm`) are plausible. One minor gap: `pool_float` (`"A recreational pool float."`, `properties`: `—`) and `barbecue_grill` (`"An outdoor barbecue grill."`, `properties`: `—`) have no physical properties (such as `length` or `hollow`) if the solver uses them as snow carriers.

### 2. Checklist

* **L1:** PASS
* **L2:** PASS
* **L3:** PASS
* **L4:** PASS
* **L5:** PASS
* **L6:** PASS
* **L7:** FAIL — The item `snow` (`"A quantity of loose snow covering the outdoor area, modeled as one item."`) and the item `kiddie_pool` (`"A shallow recreational pool intended for small children."`) use the explicitly forbidden `L7` descriptors `"loose"` (a state the person's acts can change) and `"intended"` in their static descriptions.
* **L8:** PASS
* **L9:** PASS
* **L10:** PASS

### 3. Leak Check

No leak. The goal (`the kiddie pool's snow_fill >= 8`) and item descriptions restate the problem's setup without hinting at which item to use to move the snow.

### 4. Structural Flags

* None declared.

### 5. Verdict

**Play but note it (breaks L7)** — `snow` (`"loose"`) and `kiddie_pool` (`"intended"`) violate `L7` literally, and `pool_float` / `barbecue_grill` lack properties, though if the solver uses `snow` only to fill `kiddie_pool.snow_fill` the world remains playable.

---

## macgyver-1821

### 1. Faithfulness

All items from the problem text (`boat`, `engine`, `sharp_rocks`, `plastic_bag`, `glass_bottle`, `surfboard`, `rope`, `wooden_paddle`, `inflatable_ring`) are present with accurate sizes (`rope` `length = 304.8 cm` for 10 ft, `surfboard` `200 cm`, `wooden_paddle` `150 cm`, `plastic_bag` `80 cm`, `glass_bottle` `25 cm`). However, item conditions are modeled inconsistently: `engine` (`operability = 0`) and `inflatable_ring` (`inflation = 0`, `leak = 3`) receive dedicated improvisable properties for their defects, while equally explicit defects on `wooden_paddle` (loose handle), `surfboard` (long crack), and `rope` (worn ends) are left only as static text descriptions.

### 2. Checklist

* **L1:** PASS
* **L2:** PASS
* **L3:** PASS
* **L4:** PASS
* **L5:** PASS
* **L6:** PASS
* **L7:** FAIL — The items `wooden_paddle` (`"A wooden paddle with a loose handle that wobbles when moved."`), `glass_bottle` (`"A broken glass bottle with sharp edges."`), `surfboard` (`"A surfboard with a long crack along its middle."`), `rope` (`"A ten-foot piece of medium-thickness rope with worn ends."`), and the scene `open_water` (`"You are aboard a boat drifting dangerously toward sharp rocks. A persistent wind pushes toward the rocks, and the engine has failed."`) place changeable conditions (`"loose"`, `"broken"`, `"crack"`, `"worn ends"`, `"drifting"`, `"failed"`) into static descriptions.
* **L8:** PASS
* **L9:** PASS
* **L10:** PASS

### 3. Leak Check

Partial leak / modeling bias via asymmetric properties: while the goal (`the boat's rock_collision_risk <= 2`) does not leak a method, giving `inflatable_ring` two custom improvisable properties (`inflation = 0` and `leak = 3`) while giving `wooden_paddle` and `surfboard` none highlights repairing and inflating the ring as an explicitly tracked mechanism over repairing other equipment.

### 4. Structural Flags

* **`property-on-one-item` `engine.operability`:** Harmless as a leak (the given items cannot realistically fix a boat engine), but unnecessary state clutter.
* **`property-on-one-item` `inflatable_ring.inflation`:** Real problem — creates an asymmetric state property for using the ring while other broken items (`wooden_paddle`, `surfboard`) have no corresponding state properties.
* **`property-on-one-item` `inflatable_ring.leak`:** Real problem — explicitly models a repairable defect on `inflatable_ring` alone while leaving `wooden_paddle`'s loose handle and `surfboard`'s crack in static text.
* **`improvisable-not-in-goal` `engine.operability`:** Real problem — making `engine.operability` improvisable (`minor ≤2, moderate ≤5, major ≤8`) invites a lenient referee to award progress if a solver tries to repair the engine with unrelated trash.
* **`improvisable-not-in-goal` `inflatable_ring.inflation`:** Real problem — scaffolds an intermediate sub-goal for one specific approach outside the goal.
* **`improvisable-not-in-goal` `inflatable_ring.leak`:** Real problem — scaffolds a specific repair sub-step on `inflatable_ring` that has no equivalent on `wooden_paddle` or `surfboard`.

### 5. Verdict

**Should be re-authored (breaks L7; all 6 structural flags identify real modeling asymmetry/hazards)** — either all alterable item defects (`wooden_paddle`, `surfboard`, `rope`, `inflatable_ring`) should be modeled consistently under `L7`, or `engine.operability` should not be improvisable and one item's repair path should not be privileged over the others.

---

## macgyver-1463

### 1. Faithfulness

Unfaithful on `basketball` and tree structure:

* `basketball` (`description`: `"An inflatable basketball."`, `properties`: `—`) omits from the item itself that it is deflated, placing `"The basketball is deflated"` only in the scene description (`yard`), and gives `basketball` no properties at all (such as `hollow = 1` or `bendable = 1`).
* The tree is split into both an item in the yard (`dead_tree`: `"A dead tree standing in the yard."`) and a place beyond reach (`upper_tree`: `"An elevated part of a tree beyond ordinary hand reach."`).
* Sizes and units on the remaining items (`tree_branch` `180 cm`, `wire` `800 cm`, `woolen_scarf` `180 cm`, `coat_hanger` `42 cm`, `stepladder` `140 cm`, `upper_tree` `distance = 120 cm`) are plausible.

### 2. Checklist

* **L1:** PASS
* **L2:** FAIL — The tree is declared twice: once as the item `dead_tree` (`"A dead tree standing in the yard."`) at the scene and once as the place beyond reach `upper_tree` (`"An elevated part of a tree beyond ordinary hand reach."`).
* **L3:** PASS
* **L4:** PASS
* **L5:** PASS
* **L6:** PASS
* **L7:** FAIL — The scene `yard` (`"An outdoor area with a dead tree beside a shed. A branch threatens to fall onto the shed. No chainsaw is available. The basketball is deflated, and the available wire is thin."`) puts changeable conditions (`"threatens to fall"` and `"The basketball is deflated"`) into the static scene description instead of modeling them as improvisable values on the items.
* **L8:** PASS
* **L9:** PASS
* **L10:** PASS

### 3. Leak Check

No leak. The goal (`the tree branch's shed_impact_risk <= 2`) encompasses both removing and securing the branch without hinting at a particular method.

### 4. Structural Flags

* None declared.

### 5. Verdict

**Should be re-authored (breaks L2 and L7)** — `dead_tree` duplicates `upper_tree` (`L2`), and `basketball` is described simply as `"An inflatable basketball"` with no properties while its `"deflated"` condition is buried in the static `yard` scene description (`L7`).

---

## Overall Verdict on the 24-World Set

This six-world sample indicates that the 24-world set from `GPT-6.1 Sol Max` (`prompt draft-4`) is **not fit to play cleanly as-is without a targeted revision pass**, even though its goal and reachability mechanics are solid. On the positive side, the author has mastered `L1`, `L3`, `L4`, `L5`, `L6`, `L8`, `L9`, and `L10` across all six worlds: every goal is a single abstract judged value (`0..10` with `≤2 / ≤5 / ≤8` tiers and a reachable `>= 8` or `<= 2` threshold) that never prescribes a specific method or traps the solver on a fixed boundary, and spanning/reaching items consistently carry plausible `length` values. However, the author fails **`L7` in five of the six worlds** (baking changeable conditions like `"loose"`, `"broken"`, `"soaked"`, `"deflated"`, and `"threatens to fall"` into static item or scene descriptions), fails **`L2` in two of the six worlds** (duplicating the spill as both `mustard_spill` and `dining_room_floor.mustard_residue` in `1312`, and duplicating the tree as both `dead_tree` and `upper_tree` in `1463`), and in `1821` creates a hazardous **`improvisable-not-in-goal`** property (`engine.operability`) alongside asymmetric properties for only one item (`inflatable_ring`). Because half of the sample (`1312`, `1821`, `1463`) requires re-authoring to prevent target ambiguity or referee misrulings, all 24 worlds should be audited for `L2` duplicates, misplaced scene-level state, and flagged `improvisable-not-in-goal` properties before launching the experiment.