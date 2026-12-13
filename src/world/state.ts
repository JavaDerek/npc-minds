import { currentStoryTime, narrationConstraintAt, type ConstraintFact, type T } from "run-dmcp";
import { COMPANION_DESCRIPTION, COMPANION_ID, COMPANION_NAME, JOINS, SHAPES, SYSTEM_KEYS, type ItemTag, type Join, type LoadedWorld, type Shape } from "./load.js";

/**
 * The world as it stands at `t`, read from engine facts and nothing else (DESIGN §2: "code reads the
 * outcome from state"). The same reader serves the observation, the goal and every effect mechanic --
 * a mechanic is handed the facts at its own `t` by `resolve()` and builds this view from them -- so
 * the three can never disagree about what is where.
 */
export interface PropState {
  key: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  resourceId: string;
}

export interface Located {
  kind: "person" | "companion" | "scene" | "place";
  id: string;
}

export interface EntityState {
  id: string;
  entityId: string;
  kind: "person" | "companion" | "scene" | "place";
  name: string;
  description: string;
  props: Record<string, PropState>;
}

export interface ItemState {
  kind: "item";
  id: string;
  entityId: string;
  index: number;
  name: string;
  description: string;
  derivedFrom: string | null;
  /** The authored item this was ultimately cut from, or null for an authored item. */
  origin: string | null;
  at: Located;
  /** The thing's own name, when `name` says what is left of it. */
  baseName?: string;
  joinedTo: string | null;
  join: Join | null;
  shape: Shape | null;
  /** The place a long thing laid out from where the person stands reaches, or null. */
  spansTo: string | null;
  props: Record<string, PropState>;
  system: { joinedTo: PropState; join: PropState; shape: PropState | null; spansTo: PropState | null };
}

export interface WorldState {
  gameId: string;
  t: T;
  person: EntityState;
  /** B1: the companion's body in together mode, or null. */
  companion: EntityState | null;
  /** An altercation: the second body is set against the person, and each is seen by name. Absent otherwise. */
  opposed?: true;
  scene: EntityState;
  places: EntityState[];
  items: ItemState[];
}

export function currentT(loaded: LoadedWorld): T {
  const clock = currentStoryTime(loaded.gameId);
  if (!clock) throw new Error(`state: game '${loaded.gameId}' has no clock`);
  return clock.t;
}

export function readState(loaded: LoadedWorld, t: T = currentT(loaded)): WorldState {
  return stateFromFacts(loaded, narrationConstraintAt({ gameId: loaded.gameId, t }).mustHonor, t);
}

export function stateFromFacts(loaded: LoadedWorld, facts: readonly ConstraintFact[], t: T): WorldState {
  const byEntity = new Map<string, { kind: string; name: string | null; values: Record<string, string> }>();
  for (const f of facts) {
    const row = byEntity.get(f.entityId) ?? { kind: f.entityKind, name: f.entityName, values: {} };
    row.values[f.key] = f.value;
    byEntity.set(f.entityId, row);
  }

  const propsOf = new Map<string, Record<string, PropState>>();
  for (const [entityId, row] of byEntity) {
    if (row.kind !== "resource") continue;
    const owner = row.values.category;
    const key = row.values.name;
    const prop: PropState = {
      key,
      value: Number(row.values.value),
      min: Number(row.values.min_value),
      max: Number(row.values.max_value),
      unit: row.values.description ?? "",
      resourceId: entityId,
    };
    const map = propsOf.get(owner) ?? {};
    map[key] = prop;
    propsOf.set(owner, map);
  }

  const world = loaded.world;
  const entity = (id: string, kind: EntityState["kind"], name: string, description: string): EntityState => {
    const entityId = loaded.locatorEntityIds[id];
    return { id, entityId, kind, name, description, props: { ...(propsOf.get(entityId) ?? {}) } };
  };

  const rawItems: { entityId: string; tag: ItemTag; name: string; ownerId: string }[] = [];
  for (const [entityId, row] of byEntity) {
    if (row.kind !== "item") continue;
    rawItems.push({ entityId, tag: JSON.parse(row.values.properties) as ItemTag, name: row.values.name, ownerId: row.values.owner_id });
  }
  rawItems.sort((a, b) => a.tag.index - b.tag.index);
  const idAtIndex = new Map(rawItems.map((r) => [r.tag.index, r.tag.worldId]));

  const items: ItemState[] = rawItems.map((r) => {
    const all = propsOf.get(r.entityId) ?? {};
    const props: Record<string, PropState> = {};
    for (const [key, p] of Object.entries(all)) if (!(Object.values(SYSTEM_KEYS) as string[]).includes(key)) props[key] = p;
    const joinedTo = all[SYSTEM_KEYS.joinedTo];
    const join = all[SYSTEM_KEYS.join];
    const shape = all[SYSTEM_KEYS.shape] ?? null;
    const spans = all[SYSTEM_KEYS.spansTo] ?? null;
    const at = loaded.locatorOf[r.ownerId];
    if (!at) throw new Error(`state: item '${r.tag.worldId}' is owned by '${r.ownerId}', which this world does not declare`);
    return {
      kind: "item",
      id: r.tag.worldId,
      entityId: r.entityId,
      index: r.tag.index,
      name: r.name,
      description: r.tag.description,
      derivedFrom: r.tag.derivedFrom ?? null,
      origin: r.tag.origin ?? null,
      at: { kind: at.kind, id: at.id },
      joinedTo: joinedTo.value > 0 ? (idAtIndex.get(joinedTo.value) ?? null) : null,
      join: join.value > 0 ? JOINS[join.value - 1] : null,
      shape: shape ? SHAPES[shape.value] : null,
      spansTo: spans && spans.value > 0 ? (world.places[spans.value - 1]?.id ?? null) : null,
      props,
      system: { joinedTo, join, shape, spansTo: spans },
    };
  });

  // An altercation only (2026-11-04 round 5: 7 of 8 bare-room fights had a whole stool left after it was smashed): a broken thing
  // with no length, its pieces out, is named as what remains. Its first pieces keep the thing's own name, in `baseName`.
  if (loaded.opponent) {
    for (const i of items) {
      if (!i.props.length && items.some((x) => x.derivedFrom === i.id)) {
        i.baseName = i.name;
        i.name = `what is left of ${i.name}`;
      }
    }
  }

  return {
    gameId: loaded.gameId,
    t,
    person: entity(world.person.id, "person", world.person.name, world.person.description),
    companion: loaded.opponent ? entity(loaded.opponent.id, "companion", loaded.opponent.name, loaded.opponent.description) : loaded.companionEntityId ? entity(COMPANION_ID, "companion", COMPANION_NAME, COMPANION_DESCRIPTION) : null,
    ...(loaded.opponent ? { opposed: true as const } : {}),
    scene: entity(world.scene.id, "scene", world.scene.name, world.scene.description),
    places: world.places.map((p) => entity(p.id, "place", p.name, p.description)),
    items,
  };
}

export function itemOf(state: WorldState, id: string): ItemState {
  const item = state.items.find((i) => i.id === id);
  if (!item) throw new Error(`state: no item '${id}'`);
  return item;
}

/** Any entity by world id: an item, a place, the scene or the person. */
export function findEntity(state: WorldState, id: string): ItemState | EntityState | undefined {
  if (id === state.person.id) return state.person;
  if (state.companion && id === state.companion.id) return state.companion;
  if (id === state.scene.id) return state.scene;
  return state.places.find((p) => p.id === id) ?? state.items.find((i) => i.id === id);
}
