import { createResolver, improvisedRulingMechanic, type AdjudicationInput, type CreateConstraint, type IntendedChange, type Mechanic, type Resolver } from "run-dmcp";
import { JOINS, SHAPES, SYSTEM_KEYS, type ItemTag, type Join, type LoadedWorld, type Shape } from "../world/load.js";
import { findEntity, stateFromFacts, type ItemState, type Located, type PropState, type WorldState } from "../world/state.js";

/**
 * D2's small, fixed vocabulary of GENERIC PHYSICAL EFFECTS, as run-dmcp mechanics: every one is
 * dispatched by `resolver.resolve()` and returns intents the engine applies through its one write path.
 * A mechanic reads the world only from the facts `resolve()` hands it (`input.constraint`), through the
 * same `stateFromFacts` the observation and the goal use.
 *
 * WHAT A MECHANIC DECIDES AND WHAT IT DOES NOT. Whether a step would physically work is the referee's
 * ruling, made before any mechanic runs, on the "sensible practical person" standard (DESIGN §4). A
 * mechanic only holds that ruling to the declared world: the things named exist, can be reached, carry
 * the property the effect needs (a bendable thing to bend, an edge to cut with, a hollow to insert
 * into), and the result stays inside declared bounds. When it does not, the mechanic throws an
 * `EffectRefusal` naming which, with the numbers, before any write -- the "engine refused what the
 * prose referee accepted" case DESIGN §6 counts, never silently patched.
 *
 * REACH, the one piece of physics in code. A place declares `distance`: how far beyond the person's
 * own reach it lies. An item there can be acted on only through an instrument at hand whose rigidly
 * attached assembly is at least that long (the lengths of its members add). Things resting on or inside
 * an assembly ride along with it but add no reach.
 *
 * WHERE THINGS ARE. Every member of an assembly carries its assembly's location as its own `owner_id`,
 * so "the item is with the person" is one engine fact a declared condition can read. Moving a thing
 * moves what is rigidly attached to it and whatever rests on or inside it; it leaves anything it was
 * resting on or inside.
 *
 * WHO ACTS (B1, plan 2026-10-31). In together mode a second body, the companion, stands in the scene with the person.
 * A thing in either one's hands is held, and at hand for both: they stand together. The step's `actor` (the
 * companion's world id; absent, the person) decides only whose hands a thing picked up to do the step ends in.
 */

/** D2's seven, plus prop (2026-10-18): a thing standing under another, bearing it up from below -- a prop, brace,
 *  wedge or shim. Tuning runs 1-9 logged it in five problems (the mat under 1641's wheels, the stick under 1804's
 *  blanket, the binder under 344's door, the cans under 429's foil, the cards under 1259's lamp), every one ruled
 *  move_to and so recorded ON TOP; held-out 1756's plywood wedged under a shelf was recorded on the shelf. */
export const EFFECT_KEYS = ["attach", "detach", "bend", "cut", "extend", "move_to", "insert", "prop"] as const;
export type EffectKey = (typeof EFFECT_KEYS)[number];
export const FLAVOUR = "flavour";
export const FAILED_ATTEMPT = "failed_attempt";
export const GONE = "gone";
/** The closing review's settlement of a judged goal clause: met (1) or not (0). */
export const SETTLE_GOAL = "settle_goal";

export const DEGREES = { slight: 0.25, half: 0.5, full: 1 } as const;
export type Degree = keyof typeof DEGREES;
/** A cut takes at most half: "full" cuts the thing in two, it does not cut all of it away. */
const CUT_SHARE_MAX = 0.5;
/**
 * F2 bounds. A cut makes 2 to 12 pieces: 2 is the least a cut can make, and 12 -- "a dozen strips" -- is
 * the most one prose step plausibly means; it also keeps two such cuts inside a world's room for derived
 * items (MAX_DERIVED_ITEMS, 32) and an observation that lists every piece inside the NPC's 8k context.
 * A step may name up to 4 targets: a step naming more distinct things is several steps; "all the pieces"
 * is one noun phrase and reaches every piece instead (the referee's \`scope\`, expanded by the loop).
 */
/** Item 1 of 2026-10-17's 429 fixes: the closed grid a stated length is answered on, in cm (5 cm to 10 m).
 *  A step's "unroll 250 cm" is answered 250 and cited; a length between grid points takes the nearest. */
export const LENGTH_KEYS_CM: readonly number[] = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 175, 200, 250, 300, 350, 400, 500, 600, 750, 1000];
export const CUT_PIECES_MIN = 2;
export const CUT_PIECES_MAX = 12;
export const MAX_NAMED_TARGETS = 4;

export type RefusalCode =
  | "missing-slot"
  | "unknown-entity"
  | "not-an-item"
  | "out-of-reach"
  | "would-loop"
  | "already-joined"
  | "not-joined"
  | "not-bendable"
  | "already-shaped"
  | "no-cutting-edge"
  | "no-length"
  | "at-full-length"
  | "not-hollow"
  | "already-there"
  | "too-many-pieces";

/** A structured refusal, thrown before any write. `detail` carries world ids and numbers only, so the
 *  observation can say what is (`observe.ts`), never what is not. */
export class EffectRefusal extends Error {
  constructor(
    public readonly code: RefusalCode,
    public readonly detail: Readonly<Record<string, string | number | null>>
  ) {
    super(`effect refused: ${code} ${JSON.stringify(detail)}`);
    this.name = "EffectRefusal";
  }
}

/** G5: the act happens and changes nothing the world records -- a thing moved where it already is,
 *  re-attached, re-shaped, freed when free, or an act on the person themself. Never a refusal: run 2's
 *  NPCs looped on such refusals ("put on the gloves", three times an attempt). Thrown inside a mechanic
 *  only, and caught there; the step is recorded with `unchanged`. */
class NoChange extends Error {
  constructor(public readonly id: string) {
    super(`no change: ${id}`);
  }
}

export interface EffectParameters {
  target?: string;
  /** F2: several targets for attach, move_to and insert (the first is \`target\` when both are given). */
  targets?: string[];
  /** F2: cut into this many pieces. */
  pieces?: number;
  /** F2: "all_pieces" -- every piece cut from the same authored item as each named target, too. */
  scope?: string;
  /** A stated length in cm for extend: set within the item's bounds, not jumped to its max. */
  length?: number;
  /** A place the item is laid out to, from where the person stands: its far end reaches there. */
  spansTo?: string;
  /** B1: who takes the step, when it is not the person: the companion's world id. */
  actor?: string;
  instrument?: string;
  destination?: string;
  shape?: string;
  degree?: string;
  citedAct?: string;
}

// ---------------------------------------------------------------- reading the assembly

type Ctx = { loaded: LoadedWorld; state: WorldState; unchanged: string[]; actor: Located };

/** In someone's hands: the person's or the companion's. */
const isBody = (kind: Located["kind"]) => kind === "person" || kind === "companion";
const held = (x: ItemState) => isBody(x.at.kind);

/** The body taking the step: the companion when the step names it and the world has one, else the person. */
function actorOf(state: WorldState, p: EffectParameters): Located {
  return state.companion && p.actor === state.companion.id ? { kind: "companion", id: state.companion.id } : { kind: "person", id: state.person.id };
}

function item(ctx: Ctx, id: string | undefined, slot: string): ItemState {
  if (!id) throw new EffectRefusal("missing-slot", { slot });
  if (slot === "target" && (id === ctx.state.person.id || id === ctx.state.companion?.id)) throw new NoChange(id);
  const found = findEntity(ctx.state, id);
  if (!found) throw new EffectRefusal("unknown-entity", { slot, id });
  if (!("index" in found)) throw new EffectRefusal("not-an-item", { slot, id });
  return found;
}

function byId(ctx: Ctx, id: string): ItemState {
  return ctx.state.items.find((i) => i.id === id) as ItemState;
}

function childrenOf(ctx: Ctx, id: string): ItemState[] {
  return ctx.state.items.filter((i) => i.joinedTo === id);
}

/**
 * GUARD: every walk over the joins goes through these two, and a join loop is refused would-loop, never walked
 * forever. Tuning 1204 (2026-10-19) made a loop light->laces->line->light and the next step spun at 100% CPU for 25
 * minutes; the attach that made it is fixed, and this keeps any future loop a refused step instead of a hang.
 */
export function climbJoins<T extends { id: string }>(start: T, up: (t: T) => T | undefined): T {
  const seen = new Set<string>([start.id]);
  let cur = start;
  for (let next = up(cur); next; next = up(cur)) {
    if (seen.has(next.id)) throw new EffectRefusal("would-loop", { item: start.id, other: next.id });
    seen.add(next.id);
    cur = next;
  }
  return cur;
}

/** The root and everything below it, each once (see climbJoins). */
export function gatherJoins<T extends { id: string }>(root: T, down: (t: T) => readonly T[]): T[] {
  const out: T[] = [];
  const seen = new Set<string>();
  const visit = (t: T) => {
    if (seen.has(t.id)) throw new EffectRefusal("would-loop", { item: root.id, other: t.id });
    seen.add(t.id);
    out.push(t);
    for (const c of down(t)) visit(c);
  };
  visit(root);
  return out;
}

/** The item and everything joined beneath it, in any way. */
function subtree(ctx: Ctx, root: ItemState): ItemState[] {
  return gatherJoins(root, (t) => childrenOf(ctx, t.id));
}

/** What moves with a thing: itself and everything joined beneath it -- except its props. A prop stands under the
 *  thing it holds up and stays where it is when that thing is moved away. */
function carried(ctx: Ctx, root: ItemState): ItemState[] {
  return gatherJoins(root, (t) => childrenOf(ctx, t.id).filter((c) => c.join !== "under"));
}

/** Legs that leave the props under the moved things standing where they are, no longer holding anything. */
function releaseProps(ctx: Ctx, moving: readonly ItemState[]): IntendedChange[] {
  return moving.flatMap((m) => childrenOf(ctx, m.id).filter((c) => c.join === "under")).flatMap((c) => joinLegs(c, null, null));
}

/** Climb while the join is `attached`: the top of the rigid piece this item is part of. */
function rigidRoot(ctx: Ctx, x: ItemState): ItemState {
  return climbJoins(x, (t) => (t.join === "attached" && t.joinedTo ? byId(ctx, t.joinedTo) : undefined));
}

function rigidMembers(ctx: Ctx, root: ItemState): ItemState[] {
  return gatherJoins(root, (t) => childrenOf(ctx, t.id).filter((c) => c.join === "attached"));
}

function reachOf(ctx: Ctx, x: ItemState): number {
  return rigidMembers(ctx, rigidRoot(ctx, x)).reduce((sum, m) => sum + (m.props.length?.value ?? 0), 0);
}

function distanceOf(ctx: Ctx, at: Located): number {
  if (at.kind !== "place") return 0;
  return ctx.state.places.find((p) => p.id === at.id)?.props.distance?.value ?? 0;
}

function atHand(ctx: Ctx, x: ItemState): boolean {
  return distanceOf(ctx, x.at) <= 0;
}

/** The best reach among the instruments offered that are themselves at hand. */
function bestReach(ctx: Ctx, via: readonly (ItemState | undefined)[]): { reach: number; via: string | null } {
  let best = { reach: 0, via: null as string | null };
  for (const v of via) {
    if (!v || !atHand(ctx, v)) continue;
    const reach = reachOf(ctx, v);
    if (reach > best.reach || best.via === null) best = { reach, via: v.id };
  }
  return best;
}

function requireReachable(ctx: Ctx, x: ItemState, via: readonly (ItemState | undefined)[]): void {
  const distance = distanceOf(ctx, x.at);
  if (distance <= 0) return;
  const best = bestReach(
    ctx,
    via.filter((v) => v && v.id !== x.id)
  );
  if (best.reach >= distance) return;
  throw new EffectRefusal("out-of-reach", { item: x.id, place: x.at.id, distance, reach: best.reach, via: best.via });
}

function requirePlaceReachable(ctx: Ctx, place: Located, via: readonly (ItemState | undefined)[]): void {
  const distance = distanceOf(ctx, place);
  if (distance <= 0) return;
  const best = bestReach(ctx, via);
  if (best.reach >= distance) return;
  throw new EffectRefusal("out-of-reach", { item: null, place: place.id, distance, reach: best.reach, via: best.via });
}

// ---------------------------------------------------------------- building intents

function ownerLegs(ctx: Ctx, members: readonly ItemState[], to: Located): IntendedChange[] {
  const ownerId = ctx.loaded.locatorEntityIds[to.id];
  const ownerType = isBody(to.kind) ? "character" : "location";
  return members
    .filter((m) => m.at.id !== to.id)
    .flatMap((m): IntendedChange[] => [
      { kind: "set", entityId: m.entityId, key: "owner_id", value: ownerId },
      { kind: "set", entityId: m.entityId, key: "owner_type", value: ownerType },
    ]);
}

function joinLegs(x: ItemState, parent: ItemState | null, join: Join | null): IntendedChange[] {
  return [
    { kind: "write", entityId: x.system.joinedTo.resourceId, key: "value", mode: "set", value: parent ? parent.index : 0 },
    { kind: "write", entityId: x.system.join.resourceId, key: "value", mode: "set", value: join ? JOINS.indexOf(join) + 1 : 0 },
  ];
}

function setProp(p: PropState, value: number): IntendedChange {
  return { kind: "write", entityId: p.resourceId, key: "value", mode: "set", value };
}

function locate(ctx: Ctx, id: string | undefined): { located: Located; item: ItemState | null } {
  if (!id) throw new EffectRefusal("missing-slot", { slot: "destination" });
  const found = findEntity(ctx.state, id);
  if (!found) throw new EffectRefusal("unknown-entity", { slot: "destination", id });
  if ("index" in found) return { located: found.at, item: found };
  return { located: { kind: found.kind, id: found.id }, item: null };
}

function degreeOf(raw: string | undefined): number {
  if (!raw || !(raw in DEGREES)) throw new EffectRefusal("missing-slot", { slot: "degree" });
  return DEGREES[raw as Degree];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------- the effects

type Effect = (ctx: Ctx, p: EffectParameters) => IntendedChange[];

/** F2: the targets a step names -- `targets`, else `target` -- at most MAX_NAMED_TARGETS, each once. */
function targetsOf(ctx: Ctx, p: EffectParameters): string[] {
  const list = p.targets && p.targets.length ? p.targets : p.target ? [p.target] : [];
  if (list.length === 0) throw new EffectRefusal("missing-slot", { slot: "target" });
  const distinct = [...new Set(list)];
  if (distinct.length > MAX_NAMED_TARGETS) throw new EffectRefusal("missing-slot", { slot: "targets" });
  if (p.scope !== "all_pieces") return distinct;
  // "All the strips": every item sharing a named target's material -- the authored item and every piece cut from it.
  const materials = new Set(distinct.map((id) => item(ctx, id, "target")).map((i) => i.origin ?? i.id));
  return [...new Set([...distinct, ...ctx.state.items.filter((i) => materials.has(i.origin ?? i.id)).map((i) => i.id)])];
}

/** Applies a one-target effect to each target, all in one resolution. An item already moved along with
 *  an earlier target is not moved twice. Any target refused refuses the whole step, before any write. */
function forEachTarget(one: (ctx: Ctx, p: EffectParameters) => { changes: IntendedChange[]; moved: string[] }): Effect {
  return (ctx, p) => {
    const done = new Set<string>();
    const changes: IntendedChange[] = [];
    for (const target of targetsOf(ctx, p)) {
      if (done.has(target)) continue;
      try {
        const r = one(ctx, { ...p, target, targets: undefined, scope: undefined });
        changes.push(...r.changes);
        for (const id of r.moved) done.add(id);
      } catch (e) {
        if (!(e instanceof NoChange)) throw e;
        ctx.unchanged.push(e.id);
      }
    }
    return changes;
  };
}

const attachOne = (ctx: Ctx, p: EffectParameters) => {
  // G4: fastened to the person (worn, tied on) the thing is on the person; fastened to the scene (staked,
  // pinned, planted in the ground) it is on the ground. Neither is an item, and neither should refuse.
  const dest = p.destination ? findEntity(ctx.state, p.destination) : undefined;
  if (dest && !("index" in dest) && (isBody(dest.kind) || dest.kind === "scene")) {
    const placed = relocate(ctx, p, "on");
    // Two people in a fight (2026-11-05): tied on a body, it is not in that body's hands (29 of 48 fights recorded a rope as held, and the other fought for it).
    if (ctx.state.opposed && isBody(dest.kind)) return { ...placed, changes: [...placed.changes, ...joinLegs(item(ctx, p.target, "target"), null, "attached")] };
    return placed;
  }
  let target = item(ctx, p.target, "target");
  let to = item(ctx, p.destination, "destination");
  if (target.joinedTo === to.id && (target.join === "attached" || target.join === "under")) throw new NoChange(target.id);
  // G3: joining is symmetric. When the thing the step names first is already part of an assembly and the
  // other is loose, the loose one joins the assembly (gum on a held screwdriver pressed to an object brings
  // the object out; run 2's 1890 instead pulled the gum off the screwdriver).
  // G3: the loose side joins the assembly. Joining never carries a held thing off to somewhere beyond reach
  // (held-out 1891: wrapping foil that lay down in a planter round a held broom's bristles moved the broom into
  // the planter, out of reach): when the mover would be held and the other side lies beyond reach, the other
  // side comes to the hand -- or, if it cannot be reached, the reach check refuses with the numbers.
  if (target.joinedTo && !to.joinedTo && !subtree(ctx, to).some((m) => m.id === target.id)) [target, to] = [to, target];
  // ...but never so that a held thing is carried off to somewhere beyond reach: then the far side comes to the hand.
  if (held(target) && !atHand(ctx, to)) [target, to] = [to, target];
  const instrument = p.instrument ? item(ctx, p.instrument, "instrument") : undefined;
  const moving = subtree(ctx, target);
  if (target.id === to.id || moving.some((m) => m.id === to.id)) throw new EffectRefusal("would-loop", { item: target.id, other: to.id });
  requireReachable(ctx, target, [instrument, to]);
  requireReachable(ctx, to, [instrument, target]);
  // Everything that moved, not just the target: a second named target already hanging on the first is then
  // skipped, not tied again against the state from before the step (tuning 1204 made a join loop that way, and the
  // next step walking the joins spun at 100% CPU for 25 minutes).
  return { changes: [...joinLegs(target, to, "attached"), ...ownerLegs(ctx, moving, to.at)], moved: moving.map((m) => m.id) };
};
const attachEach: Effect = forEachTarget(attachOne);
/** Tying things to one of themselves: the pieces of a material tied "together" with the destination among them are
 *  joined end to end, one chain from the destination (reach is the sum of the lengths, as for any attached chain).
 *  One item tied to itself alone changes nothing. Tuning 2168 ("tie the four branch pieces together end-to-end")
 *  and earlier 1850, 1804, 1821, 915 were refused would-loop instead. */
const attach: Effect = (ctx, p) => {
  const targets = targetsOf(ctx, p);
  if (!p.destination || !targets.includes(p.destination)) return attachEach(ctx, p);
  const chain = [p.destination, ...targets.filter((t) => t !== p.destination)];
  if (chain.length === 1) {
    ctx.unchanged.push(p.destination);
    return [];
  }
  return chain.slice(1).flatMap((t, k) => attachOne(ctx, { ...p, target: t, destination: chain[k], targets: undefined, scope: undefined }).changes);
};

const detach: Effect = (ctx, p) => {
  const target = item(ctx, p.target, "target");
  if (!target.joinedTo) throw new NoChange(target.id);
  const instrument = p.instrument ? item(ctx, p.instrument, "instrument") : undefined;
  requireReachable(ctx, target, [instrument]);
  return joinLegs(target, null, null);
};

const bend: Effect = (ctx, p) => {
  const target = item(ctx, p.target, "target");
  const shape = p.shape as Shape | undefined;
  if (!shape || shape === "as_found" || !SHAPES.includes(shape)) throw new EffectRefusal("missing-slot", { slot: "shape" });
  if (!target.system.shape || (target.props.bendable?.value ?? 0) < 1) throw new EffectRefusal("not-bendable", { item: target.id });
  if (target.shape === shape) throw new NoChange(target.id);
  const instrument = p.instrument ? item(ctx, p.instrument, "instrument") : undefined;
  requireReachable(ctx, target, [instrument]);
  return [setProp(target.system.shape, SHAPES.indexOf(shape))];
};

function pieceLegs(ctx: Ctx, target: ItemState, pieceLength: number, n: number, index: number): IntendedChange[] {
  const origin = target.origin ?? target.id;
  const own = (x: ItemState) => x.baseName ?? x.name;
  const originItem = target.origin ? byId(ctx, target.origin) : undefined;
  const originName = originItem ? (originItem.baseName ?? originItem.name) : own(target);
  const tag: ItemTag = { description: `A piece cut from ${originName}.`, type: "misc", worldId: `${origin}_piece_${n}`, index, derivedFrom: target.id, origin };
  const ref = `piece${n}`;
  const ownerId = ctx.loaded.locatorEntityIds[target.at.id];
  const changes: IntendedChange[] = [
    {
      kind: "create",
      ref,
      entityKind: "item",
      columns: { name: `${originName}, piece ${n}`, owner_id: ownerId, owner_type: held(target) ? "character" : "location", properties: JSON.stringify(tag) },
    },
  ];
  const value = (key: string, v: number, min: number, max: number, unit: string): IntendedChange => {
    const constraints: CreateConstraint[] = [
      { kind: "bounded", key: "value", minValue: min, maxValue: max },
      { kind: "resolve_only", key: "value" },
    ];
    return {
      kind: "create",
      ref: `${ref}.${key}`,
      entityKind: "resource",
      columns: { name: key, category: { ref }, description: unit, value: v, min_value: min, max_value: max, owner_type: "location", owner_id: ctx.loaded.sceneEntityId, created_at: new Date(0).toISOString() },
      constraints,
    };
  };
  for (const prop of Object.values(target.props)) changes.push(value(prop.key, prop.key === "length" ? pieceLength : prop.value, prop.min, prop.max, prop.unit));
  changes.push(value(SYSTEM_KEYS.joinedTo, 0, 0, ctx.loaded.maxItemIndex, "index"));
  changes.push(value(SYSTEM_KEYS.join, 0, 0, JOINS.length, "code"));
  if (target.system.shape) changes.push(value(SYSTEM_KEYS.shape, target.system.shape.value, 0, SHAPES.length - 1, "code"));
  if (target.system.spansTo) changes.push(value(SYSTEM_KEYS.spansTo, 0, 0, target.system.spansTo.max, "index"));
  return changes;
}

const cut: Effect = (ctx, p) => {
  const target = item(ctx, p.target, "target");
  // G11: a cut with no instrument is a tear by hand -- pages, foil, cloth. Whether the thing tears is the
  // referee's ruling, made before this runs; run 4's 1627 had seven such tears refused for want of a blade.
  // A named instrument must still have an edge and be at hand.
  const instrument = p.instrument ? item(ctx, p.instrument, "instrument") : undefined;
  if (instrument && (instrument.props.cutting_edge?.value ?? 0) < 1) throw new EffectRefusal("no-cutting-edge", { item: instrument.id });
  // A thing that declares no length is still cut (tuning 1850: a tarp with no length could not be cut into strips);
  // length only sizes the pieces, and the pieces of a thing with none have none either. A declared length of 0
  // is a thing used up, which nothing more comes off.
  const length = target.props.length;
  if (length && length.value <= 0) throw new EffectRefusal("no-length", { item: target.id });
  const total = length?.value ?? 0;
  if (instrument && !atHand(ctx, instrument)) throw new EffectRefusal("out-of-reach", { item: instrument.id, place: instrument.at.id, distance: distanceOf(ctx, instrument.at), reach: 0, via: null });
  requireReachable(ctx, target, [instrument]);
  // F2: into N equal pieces (the target is one of them and keeps the rounding remainder, so the lengths
  // sum exactly); without a count, one piece off by degree, as before.
  let lengths: number[];
  if (p.pieces !== undefined) {
    if (!Number.isInteger(p.pieces) || p.pieces < CUT_PIECES_MIN || p.pieces > CUT_PIECES_MAX) throw new EffectRefusal("missing-slot", { slot: "pieces" });
    const each = round1(total / p.pieces);
    lengths = Array.from({ length: p.pieces - 1 }, () => each);
  } else {
    lengths = [round1(total * Math.min(degreeOf(p.degree), CUT_SHARE_MAX))];
  }
  const remaining = total - lengths.reduce((a, b) => a + b, 0);
  const firstIndex = Math.max(...ctx.state.items.map((i) => i.index)) + 1;
  if (firstIndex + lengths.length - 1 > ctx.loaded.maxItemIndex) throw new EffectRefusal("too-many-pieces", { item: target.id });
  const origin = target.origin ?? target.id;
  const existing = ctx.state.items.filter((i) => i.origin === origin).length;
  return [...(length ? [setProp(length, Math.round(remaining * 1e6) / 1e6)] : []), ...lengths.flatMap((l, k) => pieceLegs(ctx, target, l, existing + k + 1, firstIndex + k))];
};

/** The place a span names, its index and distance -- or a refusal naming a slot. */
function spanPlace(ctx: Ctx, id: string): { index: number; distance: number; located: Located } {
  const index = ctx.state.places.findIndex((pl) => pl.id === id);
  if (index < 0) throw new EffectRefusal("missing-slot", { slot: "spans_to" });
  const place = ctx.state.places[index];
  return { index: index + 1, distance: place.props.distance?.value ?? 0, located: { kind: "place", id: place.id } };
}

function spanLegs(x: ItemState, index: number): IntendedChange[] {
  return x.system.spansTo && x.system.spansTo.value !== index ? [setProp(x.system.spansTo, index)] : [];
}

/**
 * extend: lengthen the target (unfold, unroll, telescope).
 *  - A stated length (`length`, from the referee's closed grid) SETS the length within the declared
 *    bounds -- unrolled further or rolled back -- instead of jumping to the max (run 6's 429: "unroll the
 *    foil" took all 1000 cm, and "unroll it to 250 cm" was then refused).
 *  - A span (`spansTo`, a place) lays the thing out from where the person stands to that place: it is set
 *    down on the ground here and its far end reaches the place. It unrolls just far enough when no length
 *    is stated, and is refused when even its full length falls short.
 *  - Otherwise by degree, as before.
 * A span outlives a change only while the length still covers its distance.
 */
const extend: Effect = (ctx, p) => {
  const target = item(ctx, p.target, "target");
  const length = target.props.length;
  if (!length) throw new EffectRefusal("no-length", { item: target.id });
  const instrument = p.instrument ? item(ctx, p.instrument, "instrument") : undefined;
  requireReachable(ctx, target, [instrument]);
  const span = p.spansTo ? spanPlace(ctx, p.spansTo) : null;
  let next: number;
  if (p.length !== undefined) next = Math.min(length.max, Math.max(length.min, p.length));
  else if (span) next = Math.max(length.value, span.distance);
  else {
    // Already at full length: the act changes nothing (G5), it is not refused.
    if (length.value >= length.max) throw new NoChange(target.id);
    next = round1(length.value + (length.max - length.value) * degreeOf(p.degree));
  }
  if (span && Math.min(next, length.max) < span.distance) {
    throw new EffectRefusal("out-of-reach", { item: null, place: span.located.id, distance: span.distance, reach: Math.min(next, length.max), via: target.id });
  }
  next = Math.min(next, length.max);
  const changes: IntendedChange[] = next !== length.value ? [setProp(length, next)] : [];
  if (span) {
    changes.push(...spanLegs(target, span.index));
    // Laid out: set down on the ground here, with whatever rides on it.
    const root = rigidRoot(ctx, target);
    if (held(root)) changes.push(...(root.joinedTo ? joinLegs(root, null, null) : []), ...ownerLegs(ctx, subtree(ctx, root), { kind: "scene", id: ctx.state.scene.id }));
  } else if (target.spansTo) {
    const { distance } = spanPlace(ctx, target.spansTo);
    if (next < distance) changes.push(setProp(target.system.spansTo as PropState, 0));
  }
  if (!changes.length) throw new NoChange(target.id);
  return changes;
};

/** Shared by move_to and insert: lift the target's rigid piece out of whatever holds it, and put it at
 *  `dest` -- with a join when `dest` is an item. */
/** A thing tied on a body comes untied when it goes anywhere else. */
function relocate(ctx: Ctx, p: EffectParameters, requested: Join, keepSpan = false): { changes: IntendedChange[]; moved: string[] } {
  const r = relocateFrom(ctx, p, requested, keepSpan);
  const root = rigidRoot(ctx, item(ctx, p.target, "target"));
  return root.join === "attached" && !root.joinedTo ? { ...r, changes: [...joinLegs(root, null, null), ...r.changes] } : r;
}

function relocateFrom(ctx: Ctx, p: EffectParameters, requested: Join, keepSpan = false): { changes: IntendedChange[]; moved: string[] } {
  let joinKind = requested;
  const target = item(ctx, p.target, "target");
  const instrument = p.instrument ? item(ctx, p.instrument, "instrument") : undefined;
  const root = rigidRoot(ctx, target);
  const moving = carried(ctx, root);
  requireReachable(ctx, target, [instrument]);
  // A span: laid from where the person stands to a place. The thing stays here (on the destination named,
  // or on the ground when the destination is the place itself) and its far end reaches the place -- only
  // when its own length covers the distance. Moving it INTO the place would put the whole of it out of reach.
  if (p.spansTo) {
    const span = spanPlace(ctx, p.spansTo);
    const reach = reachOf(ctx, root);
    if (reach < span.distance) throw new EffectRefusal("out-of-reach", { item: null, place: span.located.id, distance: span.distance, reach, via: root.id });
    // Laid onto a thing IN the far place: the far end rests there and the near end is here. Held, it stays in your
    // hands reaching the place (tuning 1887 moved a held ruler-jar assembly wholly into a wall crack, onto the insect,
    // and pulling it back was then refused, reach 0); not held, it lies here on the ground.
    const destItem = p.destination ? findEntity(ctx.state, p.destination) : undefined;
    const intoPlace = !!destItem && "index" in destItem && destItem.at.kind === "place" && destItem.at.id === span.located.id;
    if (intoPlace && held(root)) {
      if (root.spansTo === span.located.id) throw new NoChange(target.id);
      return { changes: [...(root.joinedTo ? joinLegs(root, null, null) : []), ...spanLegs(root, span.index)], moved: moving.map((m) => m.id) };
    }
    const here = !p.destination || p.destination === span.located.id || intoPlace ? ctx.state.scene.id : p.destination;
    const laid = relocate(ctx, { ...p, destination: here, spansTo: undefined }, joinKind, true);
    return { changes: [...laid.changes, ...spanLegs(root, span.index)], moved: laid.moved };
  }
  const dest = locate(ctx, p.destination);
  if (dest.item) {
    if (moving.some((m) => m.id === dest.item?.id)) {
      // X onto the thing RESTING on X: the thing on top comes off where it lies (with whatever rests on it), and X
      // goes on it -- a swap, not a loop. Held-out 1037 laid a blanket on the snow and then had six "pile snow onto
      // the blanket" steps refused would-loop; tuning 1259 (books onto a blanket) and 1804 (a can onto a blanket) too.
      // Anything attached (not merely resting) is still part of X, and that is still a loop.
      const lifted = dest.item;
      if (lifted.join !== "on" || !moving.some((m) => m.id === lifted.joinedTo)) throw new EffectRefusal("would-loop", { item: target.id, other: lifted.id });
      requireReachable(ctx, lifted, [instrument, root]);
      const liftedSet = carried(ctx, lifted);
      const rest = moving.filter((m) => !liftedSet.some((l) => l.id === m.id));
      return { changes: [...joinLegs(lifted, null, null), ...joinLegs(root, lifted, joinKind), ...releaseProps(ctx, rest), ...(keepSpan ? [] : spanLegs(root, 0))], moved: rest.map((m) => m.id) };
    }
    // G6: "into" an item with no hollow is into its slot, gap or surface -- contact, not containment.
    // Run 2 refused every such step (a clip into a screw's slot) and the NPC read the refusal as "impassable".
    if (joinKind === "inside" && (dest.item.props.hollow?.value ?? 0) < 1) joinKind = "on";
    requireReachable(ctx, dest.item, [instrument, root]);
    if (root.joinedTo === dest.item.id && root.join === joinKind) {
      if (!keepSpan) throw new NoChange(target.id);
      return { changes: [], moved: moving.map((m) => m.id) };
    }
    return { changes: [...joinLegs(root, dest.item, joinKind), ...ownerLegs(ctx, moving, dest.item.at), ...releaseProps(ctx, moving), ...(keepSpan ? [] : spanLegs(root, 0))], moved: moving.map((m) => m.id) };
  }
  if (!root.joinedTo && root.at.id === dest.located.id) {
    if (!keepSpan) throw new NoChange(target.id);
    return { changes: [], moved: moving.map((m) => m.id) };
  }
  // A held tool reaching into a place stays in hand: the person holds one end, and its far end reaches the
  // place when its own length covers the distance (the span idea, for reaching rather than laying out). Things
  // in the place are then within reach through it. Held-out 1891 moved a 120 cm broom wholly into a planter
  // 15 cm deep, out of reach, and every push that named it was refused. Inserting it again, once it already
  // reaches in, lets go of it there; a held thing too short to reach goes in only when a tool pushes it.
  // A thing lying at hand that the person puts in BY HAND (no tool pushing it) is picked up to do it, and so ends
  // the same way (tuning 630: an 8 cm corer pushed by hand into an apple 3 cm deep went wholly in, and pulling it
  // back out was refused, reach 0). Pushed in by a tool, it still goes wholly in; laid somewhere (move_to), it is
  // laid, not held.
  // A thing CARRIED ON a held tool (not the tool itself), put into a place beyond reach: the tool reaches there and
  // the thing is left there, let go of; the tool stays in hand. Held-out 2084: a carpet tied by a rope to a held
  // broom, "guided onto the high wall hooks", fell into the branch below -- the broom reached the hooks and the
  // carpet stayed in hand, so the goal could never hold and the step still read as done.
  // Only when the step names that tool as the instrument: with no instrument, a thing fixed on a held tool and
  // pushed in is the tool's own extension, and the whole assembly reaches in (the branch below).
  const ridesOnInstrument = !!instrument && instrument.id !== target.id && rigidRoot(ctx, instrument).id === root.id;
  if (!keepSpan && ridesOnInstrument && dest.located.kind === "place" && held(root) && distanceOf(ctx, dest.located) > 0) {
    requirePlaceReachable(ctx, dest.located, [instrument, root]);
    const placed = carried(ctx, target);
    return { changes: [...joinLegs(target, null, null), ...ownerLegs(ctx, placed, dest.located), ...releaseProps(ctx, placed), ...spanLegs(target, 0)], moved: placed.map((m) => m.id) };
  }
  const inHand = held(root) || (requested === "inside" && !instrument && atHand(ctx, root));
  if (!keepSpan && dest.located.kind === "place" && inHand && root.spansTo !== dest.located.id && root.system.spansTo) {
    const place = spanPlace(ctx, dest.located.id);
    if (place.distance > 0 && reachOf(ctx, root) >= place.distance) {
      const pickUp = held(root) ? [] : ownerLegs(ctx, moving, ctx.actor);
      return { changes: [...(root.joinedTo ? joinLegs(root, null, null) : []), ...pickUp, ...spanLegs(root, place.index)], moved: moving.map((m) => m.id) };
    }
  }
  requirePlaceReachable(ctx, dest.located, [instrument, root]);
  return { changes: [...(root.joinedTo ? joinLegs(root, null, null) : []), ...ownerLegs(ctx, moving, dest.located), ...releaseProps(ctx, moving), ...(keepSpan ? [] : spanLegs(root, 0))], moved: moving.map((m) => m.id) };
}

/**
 * prop: the target stands under the destination and bears it up from below (a prop, brace, wedge or shim). The
 * thing held up stays exactly where it is; the prop goes to it, with whatever is fixed to the prop. Checked only
 * against what the world declares -- both within reach, no loop. Whether the prop's length spans the gap is not
 * checked: no world declares a height above the floor, so that is the review's judgement, not invented physics.
 */
const propOne = (ctx: Ctx, p: EffectParameters) => {
  const target = item(ctx, p.target, "target");
  const held = item(ctx, p.destination, "destination");
  const instrument = p.instrument ? item(ctx, p.instrument, "instrument") : undefined;
  if (target.joinedTo === held.id && target.join === "under") throw new NoChange(target.id);
  const moving = carried(ctx, target);
  if (target.id === held.id || moving.some((m) => m.id === held.id)) throw new EffectRefusal("would-loop", { item: target.id, other: held.id });
  requireReachable(ctx, target, [instrument, held]);
  requireReachable(ctx, held, [instrument, target]);
  // Everything that moved, not just the target (the same fix as attachOne's, tuning 1204): a second named target
  // resting on the first is then left where it rests, not propped a second time against the pre-step state.
  return { changes: [...joinLegs(target, held, "under"), ...ownerLegs(ctx, moving, held.at)], moved: moving.map((m) => m.id) };
};
const prop: Effect = forEachTarget(propOne);

const moveTo: Effect = forEachTarget((ctx, p) => relocate(ctx, p, "on"));
const insert: Effect = forEachTarget((ctx, p) => relocate(ctx, p, "inside"));

const EFFECTS: Record<EffectKey, Effect> = { attach, detach, bend, cut, extend, move_to: moveTo, insert, prop };

/** Whether the world would do this listed effect, with nothing written: the procedure settles this before any odds are asked for. */
export function checkEffect(loaded: LoadedWorld, state: WorldState, key: EffectKey, p: EffectParameters): { ok: true } | { ok: false; code: string } {
  try {
    EFFECTS[key]({ loaded, state, unchanged: [], actor: actorOf(state, p) }, p);
    return { ok: true };
  } catch (e) {
    if (e instanceof NoChange) return { ok: true };
    if (e instanceof EffectRefusal) return { ok: false, code: e.code };
    throw e;
  }
}

function effectMechanic(loaded: LoadedWorld, key: EffectKey): Mechanic {
  return {
    name: key,
    adjudicate(input: AdjudicationInput) {
      const state = stateFromFacts(loaded, input.constraint.mustHonor, input.t);
      const p = input.parameters as EffectParameters;
      const ctx: Ctx = { loaded, state, unchanged: [], actor: actorOf(state, p) };
      let changes: IntendedChange[] = [];
      try {
        changes = EFFECTS[key](ctx, p);
      } catch (e) {
        if (!(e instanceof NoChange)) throw e;
        ctx.unchanged.push(e.id);
      }
      return { changes, result: { ruling: "listed", effect: key, ...p, ...(ctx.unchanged.length ? { unchanged: ctx.unchanged } : {}) }, description: `${key}: ${p.citedAct ?? ""}` };
    },
  };
}

/** "Flavour": the step touches nothing the world measures. It happens and is remembered (on the
 *  timeline, with the words it cites); nothing is written. */
const flavourMechanic: Mechanic = {
  name: FLAVOUR,
  adjudicate: (input) => ({ result: { ruling: "flavour", citedAct: null, ...input.parameters }, description: "flavour" }),
};

/** A step that cannot work, or one the world refused: the attempt still happens and is remembered. */
const failedAttemptMechanic: Mechanic = {
  name: FAILED_ATTEMPT,
  adjudicate: (input) => ({ result: { ruling: "failed", ...input.parameters }, description: "failed attempt" }),
};

/**
 * Gone (the referee procedure, design D3): the item is destroyed, through the engine's destroy intent, and whatever was fixed
 * to it comes free where it is. Whether this item may go is the caller's rule, not this mechanic's. A new attempt restores it.
 */
function goneMechanic(loaded: LoadedWorld): Mechanic {
  return {
    name: GONE,
    adjudicate(input: AdjudicationInput) {
      const state = stateFromFacts(loaded, input.constraint.mustHonor, input.t);
      const p = input.parameters as { item?: string; citedAct?: string };
      const ctx: Ctx = { loaded, state, unchanged: [], actor: { kind: "person", id: state.person.id } };
      const target = item(ctx, p.item, "item");
      const released = state.items.filter((i) => i.joinedTo === target.id).flatMap((i) => joinLegs(i, null, null));
      return { changes: [...released, { kind: "destroy", entityId: target.entityId }], result: { ruling: "gone", effect: GONE, target: target.id, citedAct: p.citedAct ?? null }, description: `gone: ${target.id}` };
    },
  };
}

/** Writes a judged goal clause's settlement -- only ever from the closing review, after its confirmation. */
function settleGoalMechanic(loaded: LoadedWorld): Mechanic {
  return {
    name: SETTLE_GOAL,
    adjudicate(input: AdjudicationInput) {
      const p = input.parameters as { value?: string; met?: boolean; citedAct?: string; confirmation?: string };
      const resourceId = p.value ? loaded.settledResourceIds[p.value] : undefined;
      if (!resourceId) throw new EffectRefusal("missing-slot", { slot: "value" });
      return { changes: [{ kind: "write", entityId: resourceId, key: "value", mode: "set", value: p.met ? 1 : 0 }], result: { ruling: "settled", ...p }, description: `settle ${p.value}` };
    },
  };
}

/**
 * B2, precedent: every resolution records the step it ruled, whole, and its place in order, so a later step's referee
 * can read them back from the timeline (referee/precedent.ts). `step` is proposed beside a mechanic's own parameters
 * (resolveSafely) and read here because the engine's improvised mechanic keeps only its own fields. `order` because a
 * resolution that writes nothing leaves the clock where it was, and the engine orders events at one t by random id.
 */
function recording(mechanics: Mechanic[]): Mechanic[] {
  let order = 0;
  return mechanics.map((m) => ({
    ...m,
    adjudicate(input: AdjudicationInput) {
      const adjudication = m.adjudicate(input);
      const { step } = input.parameters as { step?: string };
      return { ...adjudication, result: { ...(adjudication.result as Record<string, unknown>), ...(step === undefined ? {} : { step }), order: ++order } };
    },
  }));
}

export function buildMechanics(loaded: LoadedWorld): Mechanic[] {
  return recording([...EFFECT_KEYS.map((k) => effectMechanic(loaded, k)), flavourMechanic, failedAttemptMechanic, improvisedRulingMechanic(), settleGoalMechanic(loaded), goneMechanic(loaded)]);
}

/** One resolver per loaded world (each attempt loads its own). */
export function buildResolver(loaded: LoadedWorld): Resolver {
  return createResolver({ mechanics: buildMechanics(loaded) });
}
