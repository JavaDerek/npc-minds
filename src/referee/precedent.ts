import { exportTimeline, IMPROVISED_RULING } from "run-dmcp";
import { FAILED_ATTEMPT, FLAVOUR } from "../effects/mechanics.js";
import { COMPANION_ID, type LoadedWorld } from "../world/load.js";
import { readState, type WorldState } from "../world/state.js";

/**
 * B2, precedent (plan 2026-10-31): what the referee has already ruled in this world, read from the engine's own
 * timeline -- exportTimeline's `resolution.recorded` events, and the `result` each one carries -- so there is no second
 * store and no engine change. Every field read here is one this repository's mechanics wrote; nothing reads prose.
 *
 * Why each record carries `step` and `order` (mechanics.ts's `recording`): the cited act is the fragment a citation
 * rests on ("under", "pour"), never once the whole step on the 62 replayed rulings of the B0 set; and a resolution that
 * writes nothing does not advance a sequence clock, so the engine's order among events at one t is that of their
 * random ids.
 */
export interface Precedent {
  /** The step as it was written. */
  step: string;
  /** Who took it, by world id, when the world holds two people; null alone. */
  actor: string | null;
  /** An altercation: each of the two is named by id, neither is "the person". */
  byId?: true;
  /** How it was ruled, in the referee's own keys. */
  ruling: string;
  /** What the records say came of it. */
  outcome: string;
  /** The world ids the ruling named, for narrowing to "rulings on these things". */
  entities: string[];
  /** It wrote nothing and nothing has been written since, so it was ruled on the world exactly as it stands. */
  onWorldAsItStands: boolean;
}

interface Leg {
  entityId: string;
  key: string;
  tier: string;
  amount: number;
}
/** A resolution's recorded result: the mechanics' own fields, by name. */
interface Recorded {
  ruling?: string;
  effect?: string;
  step?: string;
  order?: number;
  target?: string | null;
  targets?: (string | Leg)[];
  instrument?: string | null;
  destination?: string | null;
  property?: string | null;
  why?: string | null;
  refused?: string;
  code?: string;
  detail?: unknown;
  engine?: string;
  unchanged?: string[];
  atBound?: string[];
}
interface Causes {
  mechanic: string;
  change_count: number;
  actor?: string;
  result?: Recorded;
}

const STOOD = "the records stayed as they stood";

/** A value's resource id as the world names it: `chewing_gum.sticky`. */
function valueNamer(state: WorldState): (leg: Leg) => { entity: string; name: string } {
  const owners = new Map<string, { entity: string; name: string }>();
  for (const e of [state.person, ...(state.companion ? [state.companion] : []), state.scene, ...state.places, ...state.items])
    for (const [key, prop] of Object.entries(e.props)) owners.set(prop.resourceId, { entity: e.id, name: `${e.id}.${key}` });
  return (leg) => owners.get(leg.entityId) ?? { entity: leg.entityId, name: `${leg.entityId}.${leg.key}` };
}

const isLeg = (t: string | Leg): t is Leg => typeof t !== "string";

function slots(r: Recorded): string[] {
  const named = (r.targets ?? []).filter((t): t is string => !isLeg(t));
  return [
    ...(named.length > 1 ? [`targets ${named.join(" and ")}`] : r.target ? [`target ${r.target}`] : []),
    ...(r.instrument ? [`instrument ${r.instrument}`] : []),
    ...(r.destination ? [`destination ${r.destination}`] : []),
  ];
}

function describe(c: Causes, r: Recorded, name: ReturnType<typeof valueNamer>): { ruling: string; outcome: string } {
  const legs = (r.targets ?? []).filter(isLeg);
  if (c.mechanic === IMPROVISED_RULING) {
    return {
      ruling: `improvise, tier ${[...new Set(legs.map((l) => l.tier))].join(" and ")}`,
      outcome: `It happened: ${legs.map((l) => `${name(l).name} moved by ${l.amount}`).join(", ")}.`,
    };
  }
  if (c.mechanic === FLAVOUR) return { ruling: ["flavour", ...slots(r)].join(", "), outcome: `It happened, and ${STOOD}.` };
  if (c.mechanic === FAILED_ATTEMPT && r.refused) {
    const asked = r.refused === IMPROVISED_RULING ? "improvise" : r.refused;
    const why = r.code ? `The world's records refused it: ${r.code} ${JSON.stringify(r.detail ?? {})}` : "The engine refused it";
    return { ruling: [asked, ...slots(r)].join(", "), outcome: `${why}, and ${STOOD}.` };
  }
  if (c.mechanic === FAILED_ATTEMPT) {
    const parts = ["fails", ...(r.why ? [`why ${r.why}`] : []), ...slots(r), ...(r.property ? [`property ${r.property}`] : [])];
    return { ruling: parts.join(", "), outcome: `It was ruled not to work, and ${STOOD}.` };
  }
  const left = r.unchanged?.length ? ` ${r.unchanged.join(", ")} stayed as it was.` : "";
  return { ruling: [r.effect ?? c.mechanic, ...slots(r)].join(", "), outcome: `It happened.${left}` };
}

function entitiesOf(r: Recorded, name: ReturnType<typeof valueNamer>): string[] {
  const named = [r.target, r.instrument, r.destination, ...(r.targets ?? []).map((t) => (isLeg(t) ? name(t).entity : t)), ...(r.atBound ?? []).map((v) => v.split(".")[0])];
  return [...new Set(named.filter((x): x is string => typeof x === "string"))];
}

/** Every ruling on a step in this world, oldest first; with `entities`, only those naming one of them. A resolution
 *  with no step words (a closing review's settlement, the world's own) is not a ruling on a step. */
export function readPrecedents(loaded: LoadedWorld, options: { entities?: readonly string[] } = {}): Precedent[] {
  const timeline = exportTimeline(loaded.gameId);
  const currentT = timeline.clock?.currentT;
  const name = valueNamer(readState(loaded));
  const actorOf = (engineId: string | undefined): string | null => {
    if (!loaded.companionEntityId) return null;
    return engineId === loaded.companionEntityId ? (loaded.opponent?.id ?? COMPANION_ID) : loaded.world.person.id;
  };
  const rows = timeline.events
    .filter((e) => e.kind === "resolution.recorded")
    .map((e) => ({ atT: e.atT, causes: JSON.parse(e.causes ?? "{}") as Causes }))
    .filter((e) => e.causes.result?.step !== undefined)
    .sort((a, b) => a.atT - b.atT || (a.causes.result?.order ?? 0) - (b.causes.result?.order ?? 0));
  const precedents = rows.map(({ atT, causes }) => {
    const r = causes.result ?? {};
    return {
      step: r.step as string,
      actor: actorOf(causes.actor),
      ...(loaded.opponent ? { byId: true as const } : {}),
      ...describe(causes, r, name),
      entities: entitiesOf(r, name),
      onWorldAsItStands: causes.change_count === 0 && atT === currentT,
    };
  });
  const wanted = options.entities;
  return wanted ? precedents.filter((p) => p.entities.some((e) => wanted.includes(e))) : precedents;
}

/** The referee's context: nothing at all when there are no rulings (say what is, never what is absent). */
export function renderPrecedents(precedents: readonly Precedent[]): string | null {
  if (!precedents.length) return null;
  const rows = precedents.map((p, i) => {
    const who = p.actor === null ? "" : p.byId ? `"${p.actor}": ` : p.actor === COMPANION_ID ? `The companion ("${COMPANION_ID}"): ` : `The person ("${p.actor}"): `;
    return `${i + 1}. ${who}"${p.step}" Ruled: ${p.ruling}. ${p.outcome}${p.onWorldAsItStands ? " It was ruled on the world exactly as it stands now." : ""}`;
  });
  return [
    "Steps already ruled in this world, oldest first: each as it was written, how it was ruled, and what the world's records say came of it. They are the standard this world has been held to: the same act on the same things, standing as they stood, gets the same ruling. Where those things have changed since, rule on the records as they stand now.",
    ...rows,
  ].join("\n");
}
