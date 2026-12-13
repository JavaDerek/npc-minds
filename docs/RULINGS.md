# Open world, exact scoreboard — where language models belong, and how unlisted acts get ruled

**Status:** agreed with Derek on 2026-10-16; split out of Brink's `docs/OPEN-WORLD-RULINGS-DESIGN.md`
on 2026-10-17 so the game-independent part has a home that belongs to no game. Brink's own soft levers,
magnitudes and build order stay in that file. Companion: `docs/ARCHITECTURE.md` (open / closed / mixed worlds,
the measured findings, the method).

The examples below are deliberately generic. Where one is a particular game's, it says so.

## 1. Why this exists

A month of NPC work (2026-09-12 → 10-16) failed and then succeeded for one reason: a language model kept being
asked to do the wrong job. One model call per turn had to read the player, decide, and act. Given the right
job instead — propose in an open world with an honest consequence loop, or read an opponent and let a planner
decide in a closed one — the same local models did well (`docs/ARCHITECTURE.md` §2–§3).

And one failure not to repeat while fixing the others: a player in a physical game typed *"drop to the ground
and pretend to be having a heart attack"* and was told it "reached past what is here". **The act never
happened.** A rule that sends every unlisted act to "impossible" turns an open world into a closed one.

## 2. The rule

> **Language models work at the boundary between the open world and the closed model. Code decides inside
> the closed model. The player can do anything, and everything has consequences: listed acts resolve by the
> rules; unlisted acts get an improvised ruling — small, bounded, on soft levers only, and remembered as
> precedent. The hard scoreboard moves only by the rules.**

## 3. Three regions

| region | what lives there | owner |
|---|---|---|
| **Fiction** | everything that happens — a prank call, an insult, a character who remembers being woken at 2 AM | the model narrates it; the engine **remembers** it (timeline events) |
| **Bridge** | "what does this act mean, and what does it cost?" | the model **interprets**; it answers in keys and bounded numbers, never prose |
| **Scoreboard** | the stakes the game is decided on, plus the declared soft levers of §5 | code **decides** and enforces; deliberately small |

The model's jobs, all on the boundary:

| direction | job | example |
|---|---|---|
| open → closed | interpret what the player *does* | "get the harbour master on the radio" → an engagement with that character |
| open → closed | read who the player *is*, from words as well as moves | a pattern of threats and broken promises → a belief about the player's archetype |
| open → closed | read the real world, where a game has one | a news pass proposes a new situation; a human commits it |
| closed → open | give a decided move a voice and a personality | a move chosen by search becomes a line of dialogue written *from* it |

Inside the closed model there is no model job: a character's move is chosen by search over the real rules.
Where a world has **no** closed model — a physical improvisation — the open side is everything, so the model
proposes and a referee judges. That is the open-world case, not an exception to the rule.

## 4. Four rulings at the bridge

| ruling | when | what happens | example |
|---|---|---|---|
| **Listed** | a mechanic fits | resolve exactly | a move the rules define, with its stated cost |
| **Improvised** | no mechanic fits, but the act plausibly touches someone or something | the interpreter, as a game master would, picks an existing soft lever and a judgement-sized amount; the engine applies it within the declared bounds; recorded with its rationale | a prank call: the target's hostility up a little, the caller's credibility down a little |
| **Flavour** | it touches nothing | it happens in the fiction and is remembered | the character orders a sandwich |
| **Impossible** | it cannot happen in the fiction | the *attempt* happens and is narrated failing | flying across an ocean by flapping one's arms |

"Unlisted" is never "forbidden" and never "free". The game master's question is *how much*, not *whether*.

## 5. Improvising safely

1. **Soft levers, declared on purpose.** An ogre's anger exists so the game master has somewhere to put a
   ruling. A game declares which values may receive improvised rulings and the per-ruling bound on each.
2. **The hard scoreboard is out of reach.** Improvised rulings never touch the values the game is decided on,
   its clocks, or anything conserved; those move only through listed mechanics. A value that decides the
   outcome is not declared improvisable. (*Brink's example:* no improvised ruling can start a war.) A game may
   open a hard value to its top tier alone, capped, confirmed, and still through the conserved path.
3. **Bounds.** "+3" is a ruling; "+300" is a bug the engine rejects. Bounds are data the game declares, not
   prose the model is asked to respect. Tiers (minor / serious / outrage) with a cap per tier work well; the
   top tier should still weigh less than the worst listed act.
4. **Confirmation on the top tier.** The tier is proposed as a key with a cited reason, and the top tier needs
   a second, independent model call to confirm it. A witness is never its own judge.
5. **Precedent.** A ruling is recorded with the act it cites and its rationale; the same kind of act later
   gets the same ruling, so the player can learn the house rules by playing. Matching "the same kind of act"
   is itself a bridge question answered in keys (a precedent id), never a string match. What a precedent keys
   on (act kind alone, or act kind × counterparty) is a game's decision.
6. **Audit.** Every improvised ruling is an event on the timeline: act, lever, tier, amount, rationale,
   precedent.

**Exception for puzzles (2026-10-16):** in a puzzle, where no opponent's stakes are at risk, the goal value
itself may be improvisable, because the referee's judgement is the point (no listed effect seals a leak). The
protection in point 2 exists for an opponent's stakes.

## 6. Corollaries

1. **Keys, never prose, cross into the closed model** — mechanic ids, archetype probabilities, lever + amount,
   precedent ids, cited quotes.
2. **The voice follows the decision.** A character's line is written *from* the move already chosen, exactly as
   a narrator narrates *from* a resolve outcome. A line written first is a decision taken by the wrong component.
3. **Reading people uses their words.** A belief that sees only resolved moves cannot tell a dealmaker from a
   quiet opportunist, and then a perfect read is worth no more than none. The belief must read what the player
   *says* (calls, offers, threats, broken promises) and must be able to answer "none of these" — an erratic
   prankster fits no authored archetype.
4. **Flag only what should cost something and can't be priced.** An act the scoreboard cannot express but which
   plainly should cost something goes to a designer as a misread report; a prank call does not — it gets an
   improvised ruling.

## 7. The open / closed boundary in the engine

- run-dmcp has no ruling kinds: a resolve returns an outcome or refuses, and the outcome deliberately has no
  kind field. Listed / flavour / impossible live in a game's own referee.
- So the improvised ruling is **a mechanic kind, not a third outcome** (run-dmcp 0.11.0): a resource declares
  an `improvisable` constraint with per-tier caps, and an improvised ruling is an ordinary resolve whose caller
  picks lever, tier and amount, clamped by the declared caps, with rationale and cited act in the recorded
  event. One write path, with audit and `resolve_only` for free.
- `resolve_only` is a *write permission*, not a dry run. A try-then-undo forward model today is a game's own
  savepoint rollback; a generic engine verb would be new mechanism with that game as first caller.
- Precedent: the event carries an optional precedent key, which nothing looks up. Since B2 (2026-11-01,
  `src/referee/precedent.ts`) each step's referee reads every earlier ruling in its world from the timeline as context.
  It decides for itself whether one is the same kind of act; no code matches them and no amount is reused.

## 8. How we will know (for any game that adopts this)

- Property test: no improvised ruling, from any input, ever moves a hard value, a clock, or breaks conservation.
- Consistency: the same unlisted act in the same situation, ruled repeatedly, lands on the same lever and
  amount (precedent hit), and an equivalent act phrased differently does too.
- A playtest of one unlisted act: the next exchange with the character it touched reflects it, the lever moved
  by a small amount, nothing else moved, and the opponent's read of the player shifted toward "none of these".
- The heart-attack case, replayed through a physical game's referee, comes back as an act that happened.
