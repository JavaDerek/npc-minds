/**
 * What unlocks an act, said to a mind as a flat numbered list (2026-12-26). A world whose rules hold thresholds ("this act is open once
 * that is true") can hand them to a mind as data instead of as rule sentences inside its prompt. The caller builds the list from the same
 * constants its rules enforce, so the list cannot say a rule the world does not keep. Nothing here knows a world: the caller writes the
 * clauses, and this places them. That a list changes what a mind does is a client's to measure; nothing is claimed for it here.
 *
 * The shape is the point, so it is held by the type and by refusals, not by advice:
 *
 *  - FLAT: a condition is one list of clauses, all of which must hold, and one act. There is no "or" and no nesting. A caller with two
 *    ways to the same act writes two conditions; "at or below 3" is "at most 3".
 *  - THE ACTOR IS NAMED, always, the reader included: "Ada can open the window", never "the window can be opened". A reader told that a
 *    thing "can be opened" takes it for one that is open.
 *  - WHOSE IT IS is marked from the reader's own side: "(for you)", or "(for Ben)" for someone else's, so that nobody plans to bring
 *    about what serves another.
 */
export interface Condition {
  /** Every one must hold. Each is one plain statement: "the lamp is lit". */
  readonly when: readonly string[];
  /** Whose act it unlocks: the name the reader knows them by. */
  readonly actor: string;
  /** The act, as it reads after "<actor> can": "open the window". */
  readonly can: string;
}

const OPENING = "Each line below says what must be true for someone to be able to act. As soon as everything a line asks for is true, that act is open to whoever the line names, and nothing more has to be prepared first.";

/** A word that would put a choice or a second condition inside one part of a line. The caller's own authored text, never a mind's words. */
const NOT_FLAT = /\b(or|if|unless)\b/i;

function part(text: string, n: number, what: string): string {
  const t = text.trim();
  if (t.length === 0) throw new Error(`condition ${n}: ${what} is blank`);
  if (/[\r\n]/.test(t)) throw new Error(`condition ${n}: ${what} runs over a line: "${t}"`);
  return t;
}

function flat(text: string, n: number, what: string): string {
  const t = part(text, n, what);
  const word = NOT_FLAT.exec(t)?.[0];
  if (word) throw new Error(`condition ${n}: ${what} holds "${word}"; split it into conditions of its own: "${t}"`);
  return t;
}

/** The list as `reader` reads it, ready to stand at the top of a prompt; no conditions is no text at all. */
export function renderConditions(conditions: readonly Condition[], reader: string): string {
  if (conditions.length === 0) return "";
  const me = reader.trim();
  if (me.length === 0) throw new Error("renderConditions: the reader has no name");
  const lines = conditions.map((c, i) => {
    const n = i + 1;
    if (c.when.length === 0) throw new Error(`condition ${n}: no clause, so nothing unlocks it`);
    const when = c.when.map((w) => flat(w, n, "a clause"));
    const actor = part(c.actor, n, "the actor");
    const can = flat(c.can, n, "the act");
    if (/^be\b/i.test(can)) throw new Error(`condition ${n}: the act must be something ${actor} does, not something done to it: "${can}"`);
    return `${n}. (for ${actor === me ? "you" : actor}) If ${when.join(", and ")}, then ${actor} can ${can}.`;
  });
  return [OPENING, ...lines].join("\n");
}
