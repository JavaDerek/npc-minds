# L15 -- staged draft, NOT in the ledger yet

Adding a lesson changes the ledger hash, which makes every audit stale and the play gate refuses every world -- so
this lands only after the regression and the held-out-2 play (STATE.md). Then: add it to data/authoring-lessons.json
with its audit line, re-audit every set, re-author failures by lesson id.

**Source:** tuning3 1076 (the tent leak): the player's plan -- roll the sketchpad into a pole and push a tarp patch over
the leak -- was refused twice as "not bendable" and failed three times on reach, because the world declared the
sketchpad with neither `bendable` nor a length. Prose solves this problem 2/2 with the same idea.

**Wording -- by what a thing is, not how the player might use it** (an external review's point, adopted): a rule
phrased around use ("anything the person might roll into a pole") asks the author to foresee the solution, which both
misses non-obvious items and leaks the intended solution into which items get the properties. A rule phrased around
the kind of thing applies mechanically to every world.

- **title:** a sheet, pad or cloth declares that it bends and how long it is
- **promptText:** Every sheet, pad or pliable thing -- paper, card and cardboard, a pad, notebook, magazine or
  newspaper, a map, a tarp, plastic sheet or bag, foil, a mat, towel, blanket, cloth or garment, tape, string, rope or
  cord -- declares `bendable` and a `length` (its longest side, in cm), whatever the problem seems to need it for.
  A rigid thing (a board, a tray, a book with hard covers) declares a length if it is long, and is not bendable.
- **audit line:** Every sheet, pad or pliable thing (paper, card, pads, magazines, maps, tarps, plastic sheets or
  bags, foil, mats, towels, cloth, tape, string, rope) declares both `bendable` and a `length`.

Relation to L9 (a thing that could reach or span declares its length): L9 is by use and stays; L15 is by kind and
covers what L9's wording let through (a sketchpad does not look like a reacher until it is rolled).
