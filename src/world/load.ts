import {
  createCharacter,
  createGame,
  createItem,
  createLocation,
  createResource,
  declareBoundedConstraint,
  declareImprovisableConstraint,
  declareResolveOnlyConstraint,
  declareTimeAxis,
} from "run-dmcp";
import type { Property, WorldEntity } from "./schema.js";
import { judgedClauses } from "./judged.js";
import type { Opponent, OpposedWorld } from "./altercation.js";

/**
 * A validated world loaded into a run-dmcp game (DESIGN §3), on whatever database `DMCP_DB_PATH`
 * names -- which every entry point first holds to `assertScratchDatabase`.
 *
 * HOW STATE IS HELD. The scene and each place are locations; the person is a character; each item is
 * an item, whose `owner_id` says where it is (held by the person, in the scene, or in a place). Every
 * declared property is a resource -- `name` the property key, `category` the engine id of the entity it
 * belongs to, `description` its unit -- `bounded` by its declared min/max and `resolve_only`, so it
 * changes through `resolver.resolve()` or not at all; the ones the world marks improvisable also carry
 * run-dmcp's `improvisable` declaration with their tiers. Each item also gets two system values, its
 * assembly (`joined_to`: the 1-based index of the item it is joined to, 0 for none; `join`: how), and a
 * bendable item a `shape`. Numbers, so the engine's own declared conditions can read them (the
 * the-prisoner `*_held_in` pattern). Everything is read back from engine facts (`state.ts`), never
 * from a side table, so an item a resolution creates is read exactly like an authored one.
 */

/**
 * B1, who acted (plan 2026-10-31, D2): in together mode the companion has a body of its own -- a second character,
 * loaded only on request, standing in the scene with the person, with its own hands. Its world id is reserved: a world
 * that already uses it cannot take a companion. A world loaded without one is exactly as before.
 */
export const COMPANION_ID = "companion";
export const COMPANION_NAME = "the companion";
export const COMPANION_DESCRIPTION = "Another person, here with you, working on the same problem.";

export const JOINS = ["attached", "inside", "on", "under"] as const;
export type Join = (typeof JOINS)[number];
export const SHAPES = ["as_found", "straight", "hook", "loop", "angle", "coil", "flat"] as const;
export type Shape = (typeof SHAPES)[number];
export const SYSTEM_KEYS = { joinedTo: "joined_to", join: "join", shape: "shape", spansTo: "spans_to" } as const;
/** How many items a resolution may add to a world (pieces cut from others) beyond those authored. */
export const MAX_DERIVED_ITEMS = 32;

export interface LoadedWorld {
  world: OpposedWorld;
  gameId: string;
  sceneEntityId: string;
  personEntityId: string;
  /** An altercation's second body, which takes the companion's slot (`companionEntityId`, kind "companion") under its own id and name. */
  opponent?: { id: string; name: string; description: string };
  /** B1: the companion's engine id, or null when the world was loaded without one. */
  companionEntityId: string | null;
  /** World id -> engine id, for the scene, the person, the companion and each place (these never change). */
  locatorEntityIds: Readonly<Record<string, string>>;
  /** The inverse, engine id -> world id and kind. */
  locatorOf: Readonly<Record<string, { id: string; kind: "person" | "companion" | "scene" | "place" }>>;
  /** The largest item index a `joined_to` value may hold. */
  maxItemIndex: number;
  /** Judged goal clause (`entity.property`) -> its 0/1 settlement value's resource id (`goal.ts`). */
  settledResourceIds: Readonly<Record<string, string>>;
}

/** What an item's `properties` column carries besides run-dmcp's own fields. Our token, our JSON. */
export type ItemTag = {
  description: string;
  type: "misc";
  worldId: string;
  index: number;
  derivedFrom?: string;
  /** The authored item a piece was ultimately cut from (absent on authored items). */
  origin?: string;
};

export function declareValue(gameId: string, scopeLocationId: string, ownerEntityId: string, key: string, p: Pick<Property, "value" | "min" | "max" | "unit" | "improvisable">): string {
  const resource = createResource({ gameId, ownerType: "location", ownerId: scopeLocationId, name: key, category: ownerEntityId, description: p.unit, value: p.value, minValue: p.min, maxValue: p.max });
  declareBoundedConstraint({ gameId, resourceId: resource.id });
  declareResolveOnlyConstraint({ gameId, resourceId: resource.id });
  if (p.improvisable) {
    declareImprovisableConstraint({ gameId, resourceId: resource.id, tiers: p.improvisable.tiers.map((t) => ({ key: t.key, cap: t.cap, requiresConfirmation: t.requiresConfirmation === true })) });
  }
  return resource.id;
}

export function loadWorld(world: OpposedWorld, options: { companion?: boolean; opponent?: Opponent } = {}): LoadedWorld {
  if (options.companion && [world.scene, world.person, ...world.places, ...world.items].some((e) => e.id === COMPANION_ID)) {
    throw new Error(`load: world '${world.id}' already uses the id '${COMPANION_ID}', so it cannot take a companion`);
  }
  const game = createGame({ name: `open-world-npc ${world.id}`, setting: "a timeless physical problem", style: "one step at a time" });
  const gameId = game.id;
  // The clock first, so every entity lands on it (the-prisoner's world setup does the same).
  declareTimeAxis({ gameId, axis: { kind: "sequence" } });

  const scene = createLocation({ gameId, name: world.scene.name, description: world.scene.description });
  const locatorEntityIds: Record<string, string> = { [world.scene.id]: scene.id };
  const locatorOf: Record<string, { id: string; kind: "person" | "companion" | "scene" | "place" }> = { [scene.id]: { id: world.scene.id, kind: "scene" } };
  for (const place of world.places) {
    const location = createLocation({ gameId, name: place.name, description: place.description });
    locatorEntityIds[place.id] = location.id;
    locatorOf[location.id] = { id: place.id, kind: "place" };
  }
  const person = createCharacter({ gameId, name: world.person.name, isPlayer: true, locationId: scene.id, notes: world.person.description });
  locatorEntityIds[world.person.id] = person.id;
  locatorOf[person.id] = { id: world.person.id, kind: "person" };
  let companionEntityId: string | null = null;
  if (options.companion) {
    const companion = createCharacter({ gameId, name: COMPANION_NAME, isPlayer: true, locationId: scene.id, notes: COMPANION_DESCRIPTION });
    companionEntityId = companion.id;
    locatorEntityIds[COMPANION_ID] = companion.id;
    locatorOf[companion.id] = { id: COMPANION_ID, kind: "companion" };
  }
  if (options.opponent) {
    const { id, name, description } = options.opponent;
    const body = createCharacter({ gameId, name, isPlayer: true, locationId: scene.id, notes: description });
    companionEntityId = body.id;
    locatorEntityIds[id] = body.id;
    locatorOf[body.id] = { id, kind: "companion" };
  }

  const declareAll = (entity: WorldEntity, entityId: string) => {
    for (const [key, p] of Object.entries(entity.properties ?? {})) declareValue(gameId, scene.id, entityId, key, p);
  };
  declareAll(world.scene, scene.id);
  declareAll(world.person, person.id);
  if (world.opponent && companionEntityId) declareAll(world.opponent, companionEntityId);
  for (const place of world.places) declareAll(place, locatorEntityIds[place.id]);

  const maxItemIndex = world.items.length + MAX_DERIVED_ITEMS;
  world.items.forEach((item, i) => {
    const ownerId = options.opponent?.holds.includes(item.id) ? (companionEntityId as string) : locatorEntityIds[item.at];
    const ownerType = locatorOf[ownerId].kind === "person" || locatorOf[ownerId].kind === "companion" ? "character" : "location";
    const tag: ItemTag = { description: item.description, type: "misc", worldId: item.id, index: i + 1 };
    const created = createItem({ gameId, ownerId, ownerType, name: item.name, properties: tag });
    for (const [key, p] of Object.entries(item.properties)) declareValue(gameId, scene.id, created.id, key, p);
    declareValue(gameId, scene.id, created.id, SYSTEM_KEYS.joinedTo, { value: 0, min: 0, max: maxItemIndex, unit: "index" });
    declareValue(gameId, scene.id, created.id, SYSTEM_KEYS.join, { value: 0, min: 0, max: JOINS.length, unit: "code" });
    if (item.properties.bendable) declareValue(gameId, scene.id, created.id, SYSTEM_KEYS.shape, { value: 0, min: 0, max: SHAPES.length - 1, unit: "code" });
    // A long thing laid out from where the person stands can reach a place: the 1-based index of that place.
    declareValue(gameId, scene.id, created.id, SYSTEM_KEYS.spansTo, { value: 0, min: 0, max: Math.max(1, world.places.length), unit: "index" });
  });

  // One 0/1 settlement value per judged goal clause, set only by the closing review's settle_goal resolution.
  // Category "goal" belongs to no entity, so it is never rendered as anyone's property.
  const settledResourceIds: Record<string, string> = {};
  for (const j of judgedClauses(world)) settledResourceIds[j.value] = declareValue(gameId, scene.id, "goal", `settled:${j.value}`, { value: 0, min: 0, max: 1, unit: "flag" });

  return { world, ...(options.opponent ? { opponent: { id: options.opponent.id, name: options.opponent.name, description: options.opponent.description } } : {}), gameId, sceneEntityId: scene.id, personEntityId: person.id, companionEntityId, locatorEntityIds, locatorOf, maxItemIndex, settledResourceIds };
}
