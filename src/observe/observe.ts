import type { EffectKey, EffectParameters, RefusalCode } from "../effects/mechanics.js";
import type { Shape } from "../world/load.js";
import { findEntity, type EntityState, type ItemState, type PropState, type WorldState } from "../world/state.js";

/**
 * The NPC's observation, rendered FROM ENGINE STATE (DESIGN §2), never from referee prose: what just
 * happened, read from the state after it, then the world as it stands.
 *
 * SAY WHAT IS, NEVER WHAT IS ABSENT (run-dmcp hard rule 3). Every sentence below is built from a closed
 * set of positive templates over things that hold: an empty place, a flag at 0 and an item with no
 * joins produce silence, not a sentence. Nothing here scans text; negation is not checked for, it has
 * no template to come from. And no template suggests an approach (the screen's no-hints rule): an
 * outcome names only what the step itself named.
 */

/** What one step came to, as the loop recorded it. */
export type FailWhy = "unlisted_item" | "lacks_property" | "breaks_constraint" | "unsafe";

export type StepOutcome =
  | { kind: "listed"; effect: EffectKey; params: EffectParameters; consequence?: StepOutcome }
  | { kind: "improvised"; entity: string; property: string; tier: string; amount: number; also?: { entity: string; property: string; tier: string; amount: number }[]; consequence?: StepOutcome }
  | { kind: "flavour" }
  | { kind: "evaded"; by: string }
  | { kind: "gone"; item: string; name: string }
  | { kind: "no-result"; repeat?: boolean }
  | { kind: "failed"; why: FailWhy | null; target: string | null; property: string | null }
  | { kind: "refused"; code: RefusalCode; detail: Readonly<Record<string, string | number | null>> }
  | { kind: "engine-refused"; resourceId: string | null };

const num = (n: number) => String(Math.round(n * 100) / 100);
const words = (key: string) => key.replace(/_/g, " ");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function measure(p: PropState): string {
  if (p.unit === "points") return `${words(p.key)} ${num(p.value)} on a ${num(p.min)} to ${num(p.max)} scale`;
  // A length that can grow says how far (declared data, so state, not prose): tuning3 795's collapsible net, 65 of
  // 120 cm, was shown as 65 cm and never extended; 61 items across the sets declare such a stretch.
  const stretch = p.key === "length" && p.max > p.value ? ` (extends to ${num(p.max)} ${p.unit})` : "";
  return `${words(p.key)} ${num(p.value)} ${p.unit}${stretch}`;
}

const FLAG_PHRASES: Record<string, string> = { cutting_edge: "has a cutting edge" };
const flagPhrase = (key: string) => FLAG_PHRASES[key] ?? `is ${words(key)}`;

const SHAPE_PHRASES: Record<Exclude<Shape, "as_found">, string> = {
  straight: "bent straight",
  hook: "bent into a hook",
  loop: "bent into a loop",
  angle: "bent at an angle",
  coil: "bent into a coil",
  flat: "pressed flat",
};

/** B1: whose eyes the view is through -- the person's (the NPC's, and every measured run's) or, in together mode, the
 *  companion's. Each sees its own body as "you" and the other as "your companion". */
export type Viewer = "person" | "companion";

const isBody = (kind: string): kind is Viewer => kind === "person" || kind === "companion";
/** The other body: "your companion", or in an altercation its own name. */
function otherBody(state: WorldState, kind: Viewer): string {
  if (!state.opposed) return "your companion";
  return (kind === "person" ? state.person.name : state.companion?.name) as string;
}
const bodyName = (state: WorldState, kind: Viewer, viewer: Viewer) => (kind === viewer ? "you" : otherBody(state, kind));
const handsOf = (state: WorldState, kind: Viewer, viewer: Viewer) => (kind === viewer ? "your hands" : `${otherBody(state, kind)}'s hands`);
/** A value's owner, for a sentence about the value: "Your", never "You's". */
function possessive(state: WorldState, id: string, viewer: Viewer): string {
  const e = findEntity(state, id);
  return e && isBody(e.kind) && e.kind === viewer ? "Your" : `${cap(nameOf(state, id, viewer))}'s`;
}

function nameOf(state: WorldState, id: string | null | undefined, viewer: Viewer = "person"): string {
  if (!id) return "it";
  const e = findEntity(state, id);
  if (!e) return id;
  return isBody(e.kind) ? bodyName(state, e.kind, viewer) : e.name;
}

function isItem(e: ItemState | EntityState | undefined): e is ItemState {
  return e !== undefined && "index" in e;
}

/** Tied on a body by the other in a fight: on them, not in their hands. */
export const isTied = (item: Pick<ItemState, "at" | "join" | "joinedTo">) => isBody(item.at.kind) && item.join === "attached" && !item.joinedTo;

/** Where an item is, as a predicate: "is attached to the X", "rests on the X", "is in your hands" --
 *  or, for several items together, "are attached to the X", "rest on the X". */
function wherePhrase(state: WorldState, item: ItemState, plural = false, viewer: Viewer = "person"): string {
  const be = plural ? "are" : "is";
  const n = (id: string | null) => nameOf(state, id, viewer);
  if (item.joinedTo && item.join === "attached") return `${be} attached to ${n(item.joinedTo)}`;
  if (item.joinedTo && item.join === "inside") return `${be} inside ${n(item.joinedTo)}`;
  if (item.joinedTo && item.join === "on") return `${plural ? "rest" : "rests"} on ${n(item.joinedTo)}`;
  if (item.joinedTo && item.join === "under") return `${plural ? "stand" : "stands"} under ${n(item.joinedTo)}, holding it up`;
  if (isTied(item)) return `${be} tied on ${bodyName(state, item.at.kind as Viewer, viewer)}`;
  if (isBody(item.at.kind)) return `${be} in ${handsOf(state, item.at.kind, viewer)}`;
  return `${be} in ${n(item.at.id)}`;
}

const andList = (names: string[]) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** Several items, grouped by where each now is: one sentence per group. */
function whereSentences(state: WorldState, items: ItemState[], viewer: Viewer = "person"): string {
  const groups = new Map<string, ItemState[]>();
  for (const i of items) {
    const key = wherePhrase(state, i, false, viewer);
    groups.set(key, [...(groups.get(key) ?? []), i]);
  }
  return [...groups.values()].map((g) => `${cap(andList(g.map((i) => i.name)))} ${wherePhrase(state, g[0], g.length > 1, viewer)}.`).join(" ");
}

function spanSentence(state: WorldState, i: ItemState, viewer: Viewer = "person"): string {
  const place = state.places.find((p) => p.id === i.spansTo);
  const where = `${place?.name ?? i.spansTo} (${num(place?.props.distance?.value ?? 0)} cm)`;
  return isBody(i.at.kind) ? `${cap(i.name)} reaches from ${handsOf(state, i.at.kind, viewer)} into ${where}.` : `${cap(i.name)} runs from here to ${where}.`;
}

function valueSentence(state: WorldState, entityId: string, prop: PropState, viewer: Viewer = "person"): string {
  const owner = cap(nameOf(state, entityId, viewer));
  const whose = possessive(state, entityId, viewer);
  if (prop.unit === "flag") return prop.value >= 1 ? `${owner} ${flagPhrase(prop.key)}.` : `${whose} ${words(prop.key)} stands at 0 on a 0 to 1 scale.`;
  if (prop.unit === "points") return `${whose} ${words(prop.key)} stands at ${num(prop.value)} on a ${num(prop.min)} to ${num(prop.max)} scale.`;
  return `${whose} ${words(prop.key)} is ${num(prop.value)} ${prop.unit}.`;
}

/** `hideValues`: `entity.property` values whose readings are withheld -- the closing review's judged values, so it
 *  judges the arrangement and not a running number (held-out 1756, 1891, tuning 429). Their measure and any flag
 *  sentence are simply not composed; nothing else changes. The NPC's own observation never passes this. */
export interface RenderOptions {
  hideValues?: ReadonlySet<string>;
  /** Withhold every authored condition score (a 0-to-N "points" scale or a percentage), keeping measurements (cm, mL,
   *  kg, flags). The closing review's records only: a score like "charge 1 on a 0 to 10 scale" stands in for the
   *  problem's own words ("barely holds a charge"), and a judge reads the number as a hard fact the prose referee
   *  never saw (tuning 1627, run 14: every review cited it). JUDGE-AGREEMENT.md: agreement 74% -> 78%. */
  measuresOnly?: boolean;
  /** B1: the companion's own view of the shared world (together mode's human seat). Default: the person's. */
  viewer?: Viewer;
  /** An altercation: the act was the other body's, so an outcome that says "you" of the actor says this name instead. */
  byOther?: string;
}

export function renderState(state: WorldState, options: RenderOptions = {}): string {
  const hidden = options.hideValues ?? new Set<string>();
  const viewer = options.viewer ?? "person";
  const other: Viewer = viewer === "person" ? "companion" : "person";
  const lines: string[] = [];
  lines.push(`You are in ${state.scene.name}. ${state.scene.description}`);
  const held = state.items.filter((i) => i.at.kind === viewer && !isTied(i));
  if (held.length) lines.push(`You are holding: ${held.map((i) => i.name).join(", ")}.`);
  const theirs = state.items.filter((i) => i.at.kind === other && !isTied(i));
  if (theirs.length) lines.push(`${cap(otherBody(state, other))} is holding: ${theirs.map((i) => i.name).join(", ")}.`);
  for (const i of state.items.filter(isTied)) lines.push(`${cap(i.name)} ${wherePhrase(state, i, false, viewer)}.`);
  const inScene = state.items.filter((i) => i.at.kind === "scene");
  if (inScene.length) lines.push(`In ${state.scene.name}: ${inScene.map((i) => i.name).join(", ")}.`);
  // Every place is named, with how far it lies, even with nothing in it: a place is part of the world,
  // and one left silent cannot be built toward (run 4/5's 429 never saw its flower beds, 200 cm away, and
  // no step or review in five runs reached them). Stating where a place is says what is, not what is absent.
  const empty = state.places.filter((p) => !state.items.some((i) => i.at.kind === "place" && i.at.id === p.id));
  const far = empty.filter((p) => (p.props.distance?.value ?? 0) > 0);
  const near = empty.filter((p) => (p.props.distance?.value ?? 0) <= 0);
  if (far.length) lines.push(`Places beyond your reach: ${far.map((p) => `${p.name} (${num(p.props.distance?.value ?? 0)} cm)`).join(", ")}.`);
  if (near.length) lines.push(`Places within reach: ${near.map((p) => p.name).join(", ")}.`);
  for (const place of state.places) {
    const there = state.items.filter((i) => i.at.kind === "place" && i.at.id === place.id);
    if (!there.length) continue;
    const distance = place.props.distance?.value ?? 0;
    lines.push(`In ${place.name}${distance > 0 ? `, ${num(distance)} cm beyond your reach` : ""}: ${there.map((i) => i.name).join(", ")}.`);
  }
  const joins = state.items.filter((i) => i.joinedTo).map((i) => `${cap(i.name)} ${wherePhrase(state, i, false, viewer)}.`);
  if (joins.length) lines.push(joins.join(" "));
  const spans = state.items.filter((i) => i.spansTo).map((i) => spanSentence(state, i, viewer));
  if (spans.length) lines.push(spans.join(" "));
  const shapes = state.items.filter((i) => i.shape && i.shape !== "as_found").map((i) => `${cap(i.name)} is ${SHAPE_PHRASES[i.shape as Exclude<Shape, "as_found">]}.`);
  if (shapes.length) lines.push(shapes.join(" "));
  const flags: string[] = [];
  const measures: string[] = [];
  const bodies = state.companion ? (viewer === "companion" ? [state.companion, state.person] : [state.person, state.companion]) : [state.person];
  const entities: (ItemState | EntityState)[] = [...bodies, state.scene, ...state.places, ...state.items];
  for (const e of entities) {
    const label = isBody(e.kind) ? bodyName(state, e.kind, viewer) : e.name;
    const nums: string[] = [];
    for (const p of Object.values(e.props)) {
      // A piece cut from a thing carries a copy of its values, so a withheld value is withheld on every piece too
      // (tuning 1402, run 10: the review cited 'piece 1, ... upright support 0' after the candle was cut).
      const origin = "origin" in e ? e.origin : null;
      if (hidden.has(`${e.id}.${p.key}`) || (origin !== null && hidden.has(`${origin}.${p.key}`))) continue;
      if (options.measuresOnly && (p.unit === "points" || p.unit === "%")) continue;
      if (p.unit === "flag") {
        if (p.value >= 1) flags.push(`${cap(label)} ${flagPhrase(p.key)}.`);
      } else if (!(e.kind === "place" && p.key === "distance")) {
        nums.push(measure(p));
      }
    }
    if (nums.length) measures.push(`${label}, ${nums.join(", ")}`);
  }
  if (flags.length) lines.push(flags.join(" "));
  if (measures.length) lines.push(`Sizes and measures: ${measures.join("; ")}.`);
  return lines.join("\n");
}

const WHY: Record<Exclude<FailWhy, "lacks_property">, string> = {
  unlisted_item: "It fails: the step calls for something beyond the items here.",
  breaks_constraint: "It fails: the step runs against the situation as described.",
  unsafe: "You stop short: the step would injure you.",
};

function refusalSentence(state: WorldState, code: RefusalCode, d: Readonly<Record<string, string | number | null>>, viewer: Viewer = "person"): string {
  const n = (k: string) => nameOf(state, d[k] as string | null, viewer);
  switch (code) {
    case "out-of-reach": {
      const subject = d.item ? `${n("item")} is in ${n("place")}, ${num(Number(d.distance))} cm beyond your reach` : `the distance to ${n("place")} is ${num(Number(d.distance))} cm`;
      return d.via ? `It fails: ${subject}, and ${n("via")} reaches ${num(Number(d.reach))} cm.` : `It fails: ${subject} by hand.`;
    }
    case "would-loop":
      return `It fails: ${n("item")} and ${n("other")} are part of one assembly.`;
    case "already-joined":
      return `${cap(n("item"))} is already attached to ${n("other")}.`;
    case "not-joined":
      return `${cap(n("item"))} is already free.`;
    case "not-bendable":
      return `It fails: ${n("item")} holds its shape.`;
    case "already-shaped":
      return `${cap(n("item"))} is already ${SHAPE_PHRASES[d.shape as Exclude<Shape, "as_found">] ?? "in that shape"}.`;
    case "no-cutting-edge":
      return `It fails: ${n("item")} has a blunt edge.`;
    case "no-length":
      return `It fails: ${n("item")} keeps its size.`;
    case "at-full-length":
      return `${cap(n("item"))} is already at its full length, ${num(Number(d.length))} cm.`;
    case "not-hollow":
      return `It fails: ${n("item")} is solid.`;
    case "already-there": {
      const it = findEntity(state, d.item as string);
      return isItem(it) ? `${cap(it.name)} already ${wherePhrase(state, it, false, viewer)}.` : "You do it.";
    }
    case "too-many-pieces":
      return "It fails: the pieces here are as many as this world holds.";
    default:
      // missing-slot, unknown-entity, not-an-item: the ruling named too little to act on. The step
      // happened; the world stands as it was, and the state below says how.
      return "You do it.";
  }
}

export function renderOutcome(outcome: StepOutcome, before: WorldState, after: WorldState, options: RenderOptions = {}): string {
  if ((outcome.kind === "listed" || outcome.kind === "improvised") && outcome.consequence) {
    const { consequence, ...listed } = outcome;
    return `${renderOutcome(listed, before, after, options)} ${renderOutcome(consequence, before, after, options)}`;
  }
  const hidden = options.hideValues ?? new Set<string>();
  const viewer = options.viewer ?? "person";
  const youDo = options.byOther ? `${options.byOther} does it.` : "You do it.";
  switch (outcome.kind) {
    case "gone":
      return `${cap(outcome.name)} is gone.`;
    case "no-result":
      if (options.byOther) return `${options.byOther} tries it, and nothing comes of it.`;
      return outcome.repeat ? "You try it again, and it comes to nothing again." : "You try it, and nothing comes of it.";
    case "flavour":
      return youDo;
    case "evaded":
      return options.byOther ? "You avoid it." : `${cap(findEntity(after, outcome.by)?.name ?? outcome.by)} avoids it.`;
    case "listed": {
      const p = outcome.params;
      const named = p.targets && p.targets.length ? p.targets : p.target ? [p.target] : [];
      if ((outcome.effect === "attach" || outcome.effect === "move_to" || outcome.effect === "insert" || outcome.effect === "prop") && (named.length > 1 || p.scope === "all_pieces")) {
        const origins = new Set(named.map((id) => findEntity(after, id)).filter(isItem).map((i) => i.origin ?? i.id));
        const moved = after.items.filter((i) => named.includes(i.id) || (p.scope === "all_pieces" && origins.has(i.origin ?? i.id)));
        return moved.length ? whereSentences(after, moved, viewer) : youDo;
      }
      const target = findEntity(after, p.target ?? named[0] ?? "");
      if (!isItem(target)) return youDo;
      switch (outcome.effect) {
        case "detach": {
          const was = findEntity(before, p.target ?? "");
          const parent = isItem(was) ? was.joinedTo : null;
          return parent ? `${cap(target.name)} is free of ${nameOf(before, parent, viewer)}.` : `${cap(target.name)} is free.`;
        }
        case "bend":
          return `${cap(target.name)} is ${SHAPE_PHRASES[target.shape as Exclude<Shape, "as_found">] ?? "bent"}.`;
        case "cut": {
          if (p.pieces) {
            const made = after.items.filter((i) => i.derivedFrom === target.id && !before.items.some((b) => b.id === i.id));
            const each = made[0]?.props.length?.value ?? target.props.length?.value;
            const was = findEntity(before, target.id);
            const wasNamed = isItem(was) ? was.name : target.name;
            return `${options.byOther ? `${options.byOther} cuts` : "You cut"} ${wasNamed} into ${made.length + 1} pieces${each === undefined ? "" : `, each ${num(each)} cm long`}.`;
          }
          const piece = after.items.find((i) => i.derivedFrom === target.id && !before.items.some((b) => b.id === i.id));
          if (!piece) return youDo;
          if (piece.props.length === undefined) return `${options.byOther ? `${options.byOther} cuts` : "You cut"} ${piece.name}.`;
          return `${options.byOther ? `${options.byOther} cuts` : "You cut"} ${piece.name}, ${num(piece.props.length?.value ?? 0)} cm long; ${target.name} is ${num(target.props.length?.value ?? 0)} cm long.`;
        }
        case "extend":
          return `${cap(target.name)} is ${num(target.props.length?.value ?? 0)} cm long.${target.spansTo ? ` ${spanSentence(after, target, viewer)}` : ""}`;
        default:
          return `${cap(target.name)} ${wherePhrase(after, target, false, viewer)}.${target.spansTo ? ` ${spanSentence(after, target, viewer)}` : ""}`;
      }
    }
    case "improvised": {
      const sentences = [outcome, ...(outcome.also ?? [])].flatMap((v) => {
        const prop = findEntity(after, v.entity)?.props[v.property];
        if (!prop) return [];
        // A withheld value is told as a direction, never a reading (one judge, one view: no one in the loop sees it).
        if (hidden.has(`${v.entity}.${v.property}`)) {
          const owner = possessive(after, v.entity, viewer);
          // At its limit it says so (owner, 2026-11-02: the fly game swatted on, told nothing). A limit is still no reading.
          const atTop = prop.value >= prop.max;
          const atBottom = prop.value <= prop.min;
          if (v.amount === 0) return [`${owner} ${words(prop.key)} ${atBottom ? "can go no lower" : atTop ? "can go no higher" : "stays as it was"}.`];
          return [`${owner} ${words(prop.key)} ${v.amount > 0 ? "goes up" : "goes down"}${(v.amount > 0 && atTop) || (v.amount < 0 && atBottom) ? ", as far as it can" : ""}.`];
        }
        return [valueSentence(after, v.entity, prop, viewer)];
      });
      return sentences.length ? sentences.join(" ") : youDo;
    }
    case "failed": {
      if (outcome.why === "lacks_property") {
        const e = findEntity(after, outcome.target ?? "");
        if (!e) return "It fails: an item falls short of what the step asks.";
        const prop = outcome.property ? e.props[outcome.property] : undefined;
        const what = outcome.property ? words(outcome.property) : "what the step asks";
        return `It fails: ${nameOf(after, outcome.target, viewer)} falls short in ${what}${prop && prop.unit !== "flag" ? ` (${measure(prop).slice(words(prop.key).length + 1)})` : ""}.`;
      }
      if (outcome.why === "unsafe" && options.byOther) return `${options.byOther} stops short: the step would injure them.`;
      return outcome.why ? WHY[outcome.why] : "It fails.";
    }
    case "refused":
      return refusalSentence(after, outcome.code, outcome.detail, viewer);
    case "engine-refused": {
      for (const e of [after.person, ...(after.companion ? [after.companion] : []), after.scene, ...after.places, ...after.items]) {
        const prop = Object.values(e.props).find((p) => p.resourceId === outcome.resourceId);
        if (prop) return `It fails: ${valueSentence(after, e.id, prop, viewer).replace(/^./, (c) => c.toLowerCase())}`;
      }
      return "It fails.";
    }
  }
}

/** One observation: the outcome, then the world as it stands. */
export function renderObservation(outcome: StepOutcome, before: WorldState, after: WorldState, options: RenderOptions = {}, loose: readonly string[] = []): string {
  const fell = loose.map((id) => ` ${cap(nameOf(after, id, options.viewer))} lies loose in ${after.scene.name}.`).join("");
  return `What happened: ${renderOutcome(outcome, before, after, options)}${fell}\n\nHow things stand:\n${renderState(after, options)}`;
}
