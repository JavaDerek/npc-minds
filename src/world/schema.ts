import { z } from "zod";

/**
 * A problem as an engine world (DESIGN §3): the person, each listed item, the places the problem is
 * about, generic physical properties with bounds, which of them may receive bounded improvised
 * rulings (and in which tiers), and the goal as a declared condition on state.
 *
 * Authored from the PROBLEM TEXT ONLY, never from a solution, so the world does not leak its answer.
 * The vocabulary is neutral and generic on purpose: nothing here names a puzzle, a game or a genre.
 *
 * WHAT THE KEYS MEAN. Any lower-case key is a property an author may declare; the referee reads it, the
 * observation renders it, and an improvised ruling may move it if it is declared improvisable. A few
 * keys also carry meaning for a listed effect (`effects/`), and are held to a unit and an entity kind:
 *   - `length` (cm, items): an assembly reaches as far as the lengths of its members add up to; `cut`
 *     shortens it and makes a piece; `extend` lengthens it up to its declared max.
 *   - `distance` (cm, places): how far beyond the person's own reach a place lies. Reaching it needs an
 *     instrument whose assembly is at least that long.
 *   - `bendable`, `cutting_edge`, `hollow` (flags, items): `bend` needs the first, `cut` an instrument
 *     with the second, `insert` into an item needs the third.
 * `joined_to`, `join` and `shape` are reserved: the engine layer keeps an item's assembly and shape in
 * them, and only effects write them.
 */

export const WORLD_SCHEMA_ID = "open-world-npc/world@1";
export const RESERVED_PROPERTY_KEYS = ["joined_to", "join", "shape", "spans_to"] as const;
export const TIER_KEYS = ["minor", "moderate", "major"] as const;
export type TierKey = (typeof TIER_KEYS)[number];
export const FLAG_UNIT = "flag";

const ID = z.string().regex(/^[a-z][a-z0-9_]*$/, "an id is a lower-case token: a letter, then letters, digits or _");
const TEXT = z.string().min(1).max(2000);

const tierSchema = z
  .object({
    key: z.enum(TIER_KEYS),
    cap: z.number().positive().finite(),
    requiresConfirmation: z.boolean().optional(),
  })
  .strict();

const propertySchema = z
  .object({
    value: z.number().finite(),
    min: z.number().finite(),
    max: z.number().finite(),
    unit: z.string().min(1).max(40),
    improvisable: z.object({ tiers: z.array(tierSchema).min(1).max(TIER_KEYS.length) }).strict().optional(),
  })
  .strict();

const propertiesSchema = z.record(z.string().regex(/^[a-z][a-z0-9_]*$/), propertySchema);

const entitySchema = z.object({ id: ID, name: TEXT, description: TEXT, properties: propertiesSchema.optional() }).strict();
const itemSchema = z.object({ id: ID, name: TEXT, description: TEXT, at: ID, properties: propertiesSchema }).strict();

const OPS = ["<", "<=", "==", "!=", ">=", ">"] as const;
const clauseSchema = z.union([
  z.object({ item: ID, at: ID }).strict(),
  z.object({ entity: ID, property: z.string().min(1), op: z.enum(OPS), value: z.number().finite() }).strict(),
  z.object({ item: ID, joinedTo: ID, join: z.enum(["attached", "inside", "on", "under"]).optional() }).strict(),
]);
const goalSchema = z.union([
  z.object({ all: z.array(clauseSchema).min(1) }).strict(),
  z.object({ any: z.array(clauseSchema).min(1) }).strict(),
]);

const authorSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("hand"), note: TEXT.optional() }).strict(),
  z
    .object({
      kind: z.literal("model"),
      /** D3: the exact model id, pinned and recorded with each world. */
      model: z.string().min(1),
      promptVersion: z.string().min(1),
      at: z.string().min(1),
      note: TEXT.optional(),
    })
    .strict(),
]);

export const worldSchema = z
  .object({
    schema: z.literal(WORLD_SCHEMA_ID),
    id: z.string().regex(/^[a-z0-9][a-z0-9_-]*$/),
    source: z.object({ dataset: z.string().min(1), problemId: z.string().min(1).optional(), problemText: TEXT }).strict(),
    author: authorSchema,
    scene: entitySchema,
    person: entitySchema,
    places: z.array(entitySchema).max(16),
    items: z.array(itemSchema).min(1).max(40),
    goal: goalSchema,
  })
  .strict();

export type World = z.infer<typeof worldSchema>;
export type WorldItem = World["items"][number];
export type WorldEntity = World["scene"];
export type Property = z.infer<typeof propertySchema>;
export type GoalClause = z.infer<typeof clauseSchema>;
export type Tier = z.infer<typeof tierSchema>;

/** Keys with a meaning for a listed effect: the unit they must be in and the entity kinds they belong to. */
const MEANINGFUL: Record<string, { unit: string; on: "items" | "places" }> = {
  length: { unit: "cm", on: "items" },
  distance: { unit: "cm", on: "places" },
  bendable: { unit: FLAG_UNIT, on: "items" },
  cutting_edge: { unit: FLAG_UNIT, on: "items" },
  hollow: { unit: FLAG_UNIT, on: "items" },
};

/**
 * The validator's named rules (each one cited by a lesson in `data/authoring-lessons.json`, and a guard
 * test holds the two together). A `refuse` rule throws from `parseWorld`; a `warn` rule is reported by
 * `worldWarnings` and never refuses. Every rule reads ids, numbers and structure only, never prose.
 *
 * WHY THESE ARE REFUSALS: each is a mechanical fact that makes a world measure its author, not the NPC
 * -- a goal nothing can move, a goal already met before the first step, one id standing for an item
 * and a place at once. No reading could make any of them right.
 * WHY THESE ARE WARNINGS: each is a shape that is USUALLY a fault but can be the honest aim -- "fully
 * sealed" may really be the maximum, two values on one thing may be two aims -- and telling which needs
 * a reader. They go to the validator report and the audit page; a person decides.
 */
export const VALIDATOR_RULES = {
  "goal-reachable": { severity: "refuse", says: "a goal on a property other than length must be on an improvisable value" },
  "goal-not-already-met": { severity: "refuse", says: "a goal must not already hold in the world as loaded" },
  "item-place-distinct-ids": { severity: "refuse", says: "an item and a place never share an id: one thing is declared once" },
  "goal-places-person": { severity: "refuse", says: "a goal never places the person: an aim about the person getting somewhere is an improvisable value on something in the world" },
  "property-range": { severity: "refuse", says: "a property's min is below its max (a length's or a distance's min is 0)" },
  "goal-exact-max": { severity: "warn", says: "a goal needs an improvisable value at its exact maximum ('==' or '>=' max)" },
  "goal-exact-min": { severity: "warn", says: "a goal needs an improvisable value brought down to its exact minimum ('==' or '<=' min) from above it" },
  "goal-judged-clauses": { severity: "warn", says: "an 'all' goal judges more than one value on one entity, or more than two in all" },
} as const;
export type ValidatorRule = keyof typeof VALIDATOR_RULES;

function fail(message: string, rule?: ValidatorRule): never {
  throw new Error(`world: ${rule ? `[${rule}] ` : ""}${message}`);
}

function checkProperties(owner: string, kind: "items" | "places" | "scene" | "person", properties: Record<string, Property> | undefined): void {
  for (const [key, p] of Object.entries(properties ?? {})) {
    const where = `${owner}.${key}`;
    if ((RESERVED_PROPERTY_KEYS as readonly string[]).includes(key)) fail(`${where}: '${key}' is reserved for the engine layer`);
    const meaning = MEANINGFUL[key];
    if (meaning) {
      if (p.unit !== meaning.unit) fail(`${where}: '${key}' must be in ${meaning.unit}`);
      if (meaning.on !== kind) fail(`${where}: '${key}' belongs to ${meaning.on}`);
    }
    if (!(p.min < p.max)) fail(`${where}: min ${p.min} must be below max ${p.max}`, "property-range");
    if (p.value < p.min || p.value > p.max) fail(`${where}: value ${p.value} is outside [${p.min}, ${p.max}]`);
    if (p.unit === FLAG_UNIT && (p.min !== 0 || p.max !== 1 || (p.value !== 0 && p.value !== 1))) {
      fail(`${where}: a flag is 0 or 1 on a 0..1 scale`);
    }
    const tiers = p.improvisable?.tiers ?? [];
    const keys = new Set<string>();
    tiers.forEach((tier, i) => {
      if (keys.has(tier.key)) fail(`${where}: tier '${tier.key}' is declared twice`);
      keys.add(tier.key);
      if (i > 0 && !(tier.cap > tiers[i - 1].cap)) fail(`${where}: tier caps must be strictly ascending`);
      if (TIER_KEYS.indexOf(tier.key) < (i > 0 ? TIER_KEYS.indexOf(tiers[i - 1].key) : -1)) fail(`${where}: tiers must be ascending minor, moderate, major`);
      if (tier.cap > p.max - p.min) fail(`${where}: tier '${tier.key}' cap ${tier.cap} is wider than the whole range ${p.min}..${p.max}`);
    });
  }
}

/**
 * L17: a goal clause that places something ({..., at}) names an item, never the person. Reads keys and ids
 * only, and runs on the raw input because {entity, at} is not a clause form the schema can parse.
 */
function placesPerson(input: unknown): void {
  const w = input as { person?: { id?: unknown }; goal?: { all?: unknown; any?: unknown } } | null;
  const clauses = w?.goal?.all ?? w?.goal?.any;
  if (!Array.isArray(clauses)) return;
  const personId = w?.person?.id;
  for (const c of clauses as Array<Record<string, unknown> | null>) {
    if (!c || typeof c !== "object" || !("at" in c)) continue;
    if ("entity" in c || (personId !== undefined && c.item === personId))
      fail(`goal: each clause must be one of {item, at}, {entity, property, op, value} or {item, joinedTo, join}. Only an item can be placed, never the person. A goal about the person getting somewhere is an improvisable value on something in the world, such as progress toward a place.`, "goal-places-person");
  }
}

/** Validates a world (shape, then meaning), or throws naming the first fault. Returns it typed. */
export function parseWorld(input: unknown): World {
  placesPerson(input);
  const parsed = worldSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const keys = issue.code === "unrecognized_keys" ? ` (${issue.keys.join(", ")})` : "";
    // An author retrying on "goal: Invalid input" can only repeat itself (the lab, 2026-11-02).
    if (issue.path[0] === "goal") fail(`goal: each clause must be one of {item, at}, {entity, property, op, value} or {item, joinedTo, join}. Only an item can be placed: a goal about the person getting somewhere is an improvisable value on something in the world.`);
    fail(`${issue.path.join(".") || "(root)"}: ${issue.message}${keys}`);
  }
  const world = parsed.data;

  const ids = new Map<string, string>();
  const claim = (id: string, kind: string) => {
    const earlier = ids.get(id);
    if (earlier && [earlier, kind].sort().join() === "item,place")
      fail(`duplicate id '${id}' (a place and an item): one thing is declared twice, on both sides of the reach line; declare it once`, "item-place-distinct-ids");
    if (earlier) fail(`duplicate id '${id}' (a ${earlier} and a ${kind})`);
    ids.set(id, kind);
  };
  claim(world.scene.id, "scene");
  claim(world.person.id, "person");
  for (const place of world.places) claim(place.id, "place");
  for (const item of world.items) claim(item.id, "item");

  checkProperties(world.scene.id, "scene", world.scene.properties);
  checkProperties(world.person.id, "person", world.person.properties);
  for (const place of world.places) checkProperties(place.id, "places", place.properties);
  for (const item of world.items) {
    const kind = ids.get(item.at);
    if (kind !== "person" && kind !== "scene" && kind !== "place") fail(`item '${item.id}' is at '${item.at}', which is not the person, the scene or a place`);
    checkProperties(item.id, "items", item.properties);
  }

  const propertiesOf = (id: string): Record<string, Property> | undefined => {
    if (id === world.scene.id) return world.scene.properties ?? {};
    if (id === world.person.id) return world.person.properties ?? {};
    return world.places.find((p) => p.id === id)?.properties ?? world.items.find((i) => i.id === id)?.properties;
  };
  const clauses = "all" in world.goal ? world.goal.all : world.goal.any;
  for (const clause of clauses) {
    if ("at" in clause) {
      if (ids.get(clause.item) !== "item") fail(`goal: '${clause.item}' is not a declared item`);
      const kind = ids.get(clause.at);
      if (kind !== "person" && kind !== "scene" && kind !== "place") fail(`goal: '${clause.at}' is not the person, the scene or a place`);
    } else if ("property" in clause) {
      const props = propertiesOf(clause.entity);
      if (!props) fail(`goal: '${clause.entity}' is not a declared entity`);
      if (!props[clause.property]) fail(`goal: '${clause.entity}' declares no property '${clause.property}'`);
      // A goal must be reachable inside the engine: `length` is the one declared property a listed effect
      // moves (extend, cut); any other value moves only by an improvised ruling, so it must be declared
      // improvisable -- otherwise the world refuses every solution and measures its author, not the NPC.
      if (clause.property !== "length" && !props[clause.property].improvisable)
        fail(`goal: '${clause.entity}.${clause.property}' can never change: only length is moved by a listed effect, so a goal on any other property must be declared improvisable`, "goal-reachable");
    } else {
      if (ids.get(clause.item) !== "item") fail(`goal: '${clause.item}' is not a declared item`);
      if (ids.get(clause.joinedTo) !== "item") fail(`goal: '${clause.joinedTo}' is not a declared item`);
    }
  }
  if (goalHoldsAsLoaded(world)) fail("goal: it already holds in the world as loaded, so it states no aim and the world is solved before the first step", "goal-not-already-met");
  return world;
}

const COMPARE: Record<(typeof OPS)[number], (a: number, b: number) => boolean> = {
  "<": (a, b) => a < b,
  "<=": (a, b) => a <= b,
  "==": (a, b) => a === b,
  "!=": (a, b) => a !== b,
  ">=": (a, b) => a >= b,
  ">": (a, b) => a > b,
};

function propertyOf(world: World, id: string, key: string): Property | undefined {
  const entity = [world.scene, world.person, ...world.places, ...world.items].find((e) => e.id === id);
  return entity?.properties?.[key];
}

/**
 * Whether the goal holds in the world exactly as authored, before any step: where each item starts, each
 * property's starting value, and no joins (the schema cannot pre-attach). The same reading the engine's
 * goal check makes at t=0 -- a test holds the two together -- without loading anything.
 */
export function goalHoldsAsLoaded(world: World): boolean {
  const holds = (clause: GoalClause): boolean => {
    if ("at" in clause) {
      const at = world.items.find((i) => i.id === clause.item)?.at;
      // As the engine's check: a thing the person holds is in the scene too.
      return at === clause.at || (clause.at === world.scene.id && at === world.person.id);
    }
    if ("property" in clause) {
      const p = propertyOf(world, clause.entity, clause.property);
      return p !== undefined && COMPARE[clause.op](p.value, clause.value);
    }
    return false;
  };
  return "all" in world.goal ? world.goal.all.every(holds) : world.goal.any.some(holds);
}

export interface WorldWarning {
  rule: ValidatorRule;
  where: string;
  why: string;
}

/** The validator's non-fatal findings on a world that has already parsed (VALIDATOR_RULES' `warn` rules). */
export function worldWarnings(world: World): WorldWarning[] {
  const warnings: WorldWarning[] = [];
  const clauses = "all" in world.goal ? world.goal.all : world.goal.any;
  // A judged clause is one on a value only an improvised ruling moves: every property but length.
  const judged = clauses.flatMap((c) => ("property" in c && c.property !== "length" ? [c] : []));
  for (const c of judged) {
    const p = propertyOf(world, c.entity, c.property);
    if (p?.improvisable && (c.op === "==" || c.op === ">=") && c.value === p.max)
      warnings.push({ rule: "goal-exact-max", where: `goal: ${c.entity}.${c.property} ${c.op} ${c.value}`, why: "only a ruling that the whole thing is perfectly done reaches the exact maximum; a reachable threshold below it states the same aim" });
    // The mirror (tuning 1376, 1180, 1827, run 10): a value to bring DOWN to exactly none. A harm that starts at its
    // minimum and must stay there is a keep clause, not this.
    if (p?.improvisable && (c.op === "==" || c.op === "<=") && c.value === p.min && p.value > p.min)
      warnings.push({ rule: "goal-exact-min", where: `goal: ${c.entity}.${c.property} ${c.op} ${c.value}`, why: "only a ruling that the thing is wholly cleared reaches the exact minimum; a reachable threshold above it states the same aim" });
  }
  if ("all" in world.goal) {
    const perEntity = new Map<string, number>();
    for (const c of judged) perEntity.set(c.entity, (perEntity.get(c.entity) ?? 0) + 1);
    for (const [entity, n] of perEntity)
      if (n > 1) warnings.push({ rule: "goal-judged-clauses", where: `goal: ${entity} (${n} judged values)`, why: "several judged values on one thing are often one aim split in parts; a judge can credit one and never another" });
    if (judged.length > 2) warnings.push({ rule: "goal-judged-clauses", where: `goal: ${judged.length} judged values in all`, why: "more than two judged values must every one be credited before the goal is met" });
  }
  return warnings;
}
