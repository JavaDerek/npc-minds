/**
 * DRAFT prompt for the step-2 world author (DESIGN §3, D3): an OpenAI model -- a third family, neither
 * the judge's nor the player's -- turns ONE problem's text into a world body. It is given the problem
 * text and nothing else: no solution, no label, no other problem. Not exercised live in step 1; the
 * owner pins the model id, and a sample of its worlds is audited by hand before any is used.
 *
 * The rules below carry run-dmcp's AUTHORING-GUIDE lessons in this repository's terms (surfaces are
 * objects; descriptions say what the world models; no description carries another object's name;
 * unlisted is not impossible).
 */
import { AUTHORING_LESSONS, ledgerHash, lessonLine, lessonsById, renderLessonsSection, type Ledger } from "./lessons.js";

/**
 * THE LESSONS. Everything learned from a world that went wrong lives in `data/authoring-lessons.json`,
 * not here: AUTHOR_SYSTEM is this base text plus every lesson's prompt text, and the version names the
 * ledger's hash, so a lesson changed or added changes the version recorded in every world authored after.
 */
export const PROMPT_DRAFT = "draft-4 (2026-10-18)";

export function promptVersionFor(ledger: Ledger): string {
  return `${PROMPT_DRAFT} ledger ${ledgerHash(ledger)}`;
}

export const AUTHOR_PROMPT_VERSION = promptVersionFor(AUTHORING_LESSONS);

export const AUTHOR_BASE = `You turn a short practical problem into a world description for a physics-minded game engine. Work from the problem text only. Never write a solution, never hint at one, and never add an item, place or property chosen because it would help solve the problem. Describe the situation as the problem states it, so that a person in it could try anything, sensible or not, and the world can say what happens.

Reply with ONE JSON object and nothing else, with exactly these fields:
- "scene": {"id", "name", "description"}: where the person is. Optional "properties".
- "person": {"id": "you", "name": "you", "description"}.
- "places": [{"id", "name", "description", "properties"}]: spots the problem names that the person cannot simply reach by hand (inside something, up high, down a gap). Give each a "distance" property: how many cm beyond the person's own reach it lies, from the problem's words and ordinary sizes. A place within reach is not a place; leave it out.
- "items": [{"id", "name", "description", "at", "properties"}]: every item the problem lists, one entry each, plus the things the problem is about (what must be moved, fixed or reached). "at" is "you" for things the person has, the scene's id for things lying about, or a place's id.
- "goal": {"all": [...]} or {"any": [...]}: the problem's aim as conditions on the world. A condition is {"item": id, "at": "you" | scene id | place id}, or {"entity": id, "property": key, "op": "<" | "<=" | "==" | "!=" | ">=" | ">", "value": number}, or {"item": id, "joinedTo": other item id, "join": "attached" | "inside" | "on" | "under"} ("under": the item stands under the other, holding it up).

Ids are lower-case words joined by _ ("pop_stick"). Names read in a sentence ("the pop stick"). A description says what the problem says about the thing, in a sentence, and names only that thing: never another object's id or name, and never a plural of a thing the world has one of. Say only what the world models: if the problem says "a pile of chopsticks", either model the pile as one item or model the chopsticks you can count, and say which in the description.

A property is {"value": number, "min": number, "max": number, "unit": string}. Use these keys where they apply, in these units:
- "length" (cm) on items: how long it is. "max" is how long it could be made without breaking it (for a telescoping or unfoldable thing, its full length; otherwise the same as "value").
- "distance" (cm) on places, as above.
- "bendable", "cutting_edge", "hollow" (unit "flag": 0 or 1, min 0, max 1) on items: whether it can be bent by hand, whether it has an edge that cuts, whether it has an inside a thing could be put into.
- Any other physical quantity the problem makes matter, under a short key ("rigidity", "sticky", "temperature", "leak", "wetness", "brightness"), in a real unit, or in "points" on a 0 to 10 scale when no unit fits.

Mark a property "improvisable" only when the problem's aim, or an obvious step toward it, changes that quantity and nothing like moving, joining, bending, cutting or lengthening a thing would change it (a leak being sealed, a liquid cooling, gum softening). Give it tiers: {"improvisable": {"tiers": [{"key": "minor", "cap": c1}, {"key": "moderate", "cap": c2}, {"key": "major", "cap": c3, "requiresConfirmation": true}]}} with caps strictly ascending, each no wider than max - min. Never mark a length, a distance or a flag improvisable unless the problem itself says that quantity can change.

Surfaces are objects (floors, walls, frames and other surfaces): if the problem mentions a floor, wall, frame, lid, gap or opening a person could act on, declare it as an item at the scene, with what the problem says about it.`;

export function buildAuthorSystem(ledger: Ledger): string {
  return `${AUTHOR_BASE}\n\n${renderLessonsSection(ledger)}`;
}

export const AUTHOR_SYSTEM = buildAuthorSystem(AUTHORING_LESSONS);

/** A ledger lesson an earlier world broke, and, when the audit quoted it, the world's own words that broke it. */
export interface BrokenLesson {
  lesson: string;
  quote?: string;
}

/**
 * The author's first messages. `broken` makes it a re-author request: the same problem, plus each lesson an
 * earlier world broke, by its id and its own ledger line. It takes ids and no free text, by construction
 * (CLAUDE.md: a correction that is not yet a lesson goes into the ledger first). The one addition is the
 * audit's quote: a span of the earlier world's own JSON that code has already checked is verbatim there
 * (owner, 2026-11-03), so the author can find the words and not only the rule.
 */
export function buildAuthorMessages(problemText: string, broken?: readonly BrokenLesson[]): { role: "system" | "user" | "assistant"; content: string }[] {
  const again = broken
    ? `\n\nA world written from this problem before broke the lessons below. Write the world again from the problem text alone, holding to every lesson above and to these in particular:\n${lessonsById(broken.map((b) => b.lesson))
        .map((l, i) => `- ${lessonLine(l)}${broken[i].quote ? `\n  The words in that world that broke it: ${JSON.stringify(broken[i].quote)}` : ""}`)
        .join("\n")}`
    : "";
  return [
    { role: "system", content: AUTHOR_SYSTEM },
    { role: "user", content: `PROBLEM:\n${problemText}${again}\n\nReply with the JSON object only.` },
  ];
}
