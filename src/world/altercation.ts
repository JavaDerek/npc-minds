import { z } from "zod";
import { parseWorld, TIER_KEYS, type World, type WorldEntity } from "./schema.js";
import type { WorldState } from "./state.js";

/**
 * An altercation (plan 2026-11-03, step 4): one world@1 and a second body in it, set against the person. The world's schema
 * is untouched: code expands this to one more ordinary character with ordinary values before the engine sees it. The second
 * body is the same class as the person, with the person's declared values, and differs only by its per-character `overrides`
 * and what it `holds` at the start. Its `problem` is the situation as that body sees it. The world's own goal is not read:
 * `endsOn` names the value that ends the fight when either body's reaches its minimum, read by code from engine state.
 */
const opponentSchema = z
  .object({
    id: z.string().regex(/^[a-z][a-z0-9_]*$/),
    name: z.string().min(1).max(200),
    description: z.string().min(1).max(2000),
    problem: z.string().min(1).max(2000),
    holds: z.array(z.string()).default([]),
    overrides: z.record(z.string(), z.number().finite()).default({}),
  })
  .strict();
/**
 * Whether what one body does against the other lands (2026-11-04, Derek chose this: 80 of 80 attacks landed). The referee still
 * rules what a step is and how large; code rolls whether it lands. The chance is `base`, plus `perPoint` for each point the
 * actor's `value` stands above the other's, held within `min` and `max`. With no contest, everything lands.
 */
const contestSchema = z
  .object({
    value: z.string().min(1),
    base: z.number().min(0).max(1),
    perPoint: z.number().min(0).max(1),
    min: z.number().min(0).max(1),
    max: z.number().min(0).max(1),
  })
  .strict();
/**
 * How much a blow can hurt (2026-11-04, Derek chose this: a knife did no better than a pan). The referee still rules a blow's size; this
 * is its ceiling on the value the fight ends on, by what the actor holds and names as the instrument. A piece takes its thing's limit.
 * Anything else, held or not, is `unarmed`.
 */
const harmSchema = z.object({ unarmed: z.enum(TIER_KEYS), items: z.record(z.string(), z.enum(TIER_KEYS)) }).strict();
/**
 * What each fighter is after (Derek, 2026-11-05: a fight needs a motive, and both fighters need one). The motive itself is words, in each
 * fighter's problem; this is the same thing as a fact code can read at the end. It ends nothing: it is scored, so a fight can be read by
 * whether each got what they came for. Both or neither.
 */
const aimSchema = z.union([z.object({ item: z.string().min(1), at: z.string().min(1) }).strict(), z.object({ entity: z.string().min(1), property: z.string().min(1), op: z.enum(["<", "<=", "==", "!=", ">=", ">"]), value: z.number().finite() }).strict()]);
const aimsSchema = z.object({ person: aimSchema, opponent: aimSchema }).strict();
/** What kind of person each mind is (Derek, 2026-11-05): a point on each declared scale, morality and activity, told only to that mind, and fixed for the fight. */
const traitsOfSchema = z.object({ morality: z.number().int().min(0).max(4).optional(), activity: z.number().int().min(0).max(4).optional() }).strict();
const traitsSchema = z.object({ person: traitsOfSchema.optional(), opponent: traitsOfSchema.optional() }).strict();
/** What counts when a mind's choice is weighed (docs/DESIGN-2026-11-05-MIXED-RIVAL.md, D4): values both bodies declare. Read only when a seat decides. */
const stakesSchema = z.array(z.string().min(1)).min(1);
const altercationSchema = z.object({ world: z.unknown(), opponent: opponentSchema, endsOn: z.string().min(1), contest: contestSchema.optional(), harm: harmSchema.optional(), aims: aimsSchema.optional(), traits: traitsSchema.optional(), stakes: stakesSchema.optional() }).strict();

export type Opponent = z.infer<typeof opponentSchema>;
export type Contest = z.infer<typeof contestSchema>;
export type Harm = z.infer<typeof harmSchema>;
export type Aim = z.infer<typeof aimSchema>;
export type Aims = z.infer<typeof aimsSchema>;
export type Traits = z.infer<typeof traitsSchema>;
export interface Altercation {
  world: World;
  opponent: Opponent;
  endsOn: string;
  contest?: Contest;
  harm?: Harm;
  aims?: Aims;
  traits?: Traits;
  stakes?: string[];
}
/** A world with a second body's values, in memory only: never parsed, stored or sent to an author. */
export type OpposedWorld = World & { opponent?: WorldEntity };

export function parseAltercation(input: unknown): Altercation {
  const { world: raw, opponent, endsOn, contest, harm, aims, traits, stakes } = altercationSchema.parse(input);
  const world = parseWorld(raw);
  const props = world.person.properties ?? {};
  if (!props[endsOn]) throw new Error(`altercation: the person declares no value '${endsOn}' for the fight to end on`);
  if ([world.scene, world.person, ...world.places, ...world.items].some((e) => e.id === opponent.id)) throw new Error(`altercation: the id '${opponent.id}' is already in the world`);
  for (const [key, value] of Object.entries(opponent.overrides)) {
    const p = props[key];
    if (!p) throw new Error(`altercation: override '${key}' names a value the person does not declare`);
    if (value < p.min || value > p.max) throw new Error(`altercation: override '${key}' ${value} is outside [${p.min}, ${p.max}]`);
  }
  for (const id of opponent.holds) if (!world.items.some((i) => i.id === id)) throw new Error(`altercation: the opponent holds '${id}', which is not an item in the world`);
  if (contest && !props[contest.value]) throw new Error(`altercation: the contest reads '${contest.value}', a value the person does not declare`);
  for (const id of Object.keys(harm?.items ?? {})) if (!world.items.some((i) => i.id === id)) throw new Error(`altercation: the harm limits name '${id}', which is not an item in the world`);
  for (const aim of aims ? [aims.person, aims.opponent] : []) {
    if ("item" in aim) {
      if (!world.items.some((i) => i.id === aim.item)) throw new Error(`altercation: an aim names '${aim.item}', which is not an item in the world`);
      if (![world.scene.id, world.person.id, opponent.id, ...world.places.map((p) => p.id)].includes(aim.at)) throw new Error(`altercation: an aim places a thing at '${aim.at}', which is no body, scene or place`);
    } else {
      if (aim.entity !== world.person.id && aim.entity !== opponent.id) throw new Error(`altercation: an aim reads '${aim.entity}', which is not one of the two bodies`);
      if (!props[aim.property]) throw new Error(`altercation: an aim reads '${aim.property}', a value the bodies do not declare`);
    }
  }
  for (const key of stakes ?? []) if (!props[key]) throw new Error(`altercation: a stake names '${key}', a value the bodies do not declare`);
  return { world, opponent, endsOn, ...(contest ? { contest } : {}), ...(harm ? { harm } : {}), ...(aims ? { aims } : {}), ...(traits ? { traits } : {}), ...(stakes ? { stakes } : {}) };
}

export function opposedWorld(world: World, opponent: Opponent): OpposedWorld {
  const properties = Object.fromEntries(Object.entries(world.person.properties ?? {}).map(([k, p]) => [k, { ...p, value: opponent.overrides[k] ?? p.value }]));
  return { ...world, opponent: { id: opponent.id, name: opponent.name, description: opponent.description, properties } };
}

const COMPARE: Record<string, (a: number, b: number) => boolean> = { "<": (a, b) => a < b, "<=": (a, b) => a <= b, "==": (a, b) => a === b, "!=": (a, b) => a !== b, ">=": (a, b) => a >= b, ">": (a, b) => a > b };

/** Whether an aim holds, read from state. A thing that is gone is at nowhere. */
export function aimMet(aim: Aim, state: Pick<WorldState, "items" | "person" | "companion">): boolean {
  if ("item" in aim) return state.items.find((i) => i.id === aim.item)?.at.id === aim.at;
  const prop = [state.person, state.companion].find((b) => b?.id === aim.entity)?.props[aim.property];
  return prop !== undefined && COMPARE[aim.op](prop.value, aim.value);
}
