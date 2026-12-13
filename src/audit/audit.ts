import { AUTHORING_LESSONS } from "../author/lessons.js";
import { PyRandom } from "../heldout/pyRandom.js";
import type { HeldOutSet } from "../sets.js";
import { worldWarnings, type GoalClause, type Property, type World } from "../world/schema.js";

/**
 * The owner's audit (DESIGN, step-1 follow-ups): 6 of the 24 authored held-out worlds, each shown
 * plainly beside its problem text, with anything that looks like a leaked solution flagged.
 *
 * WHICH SIX is decided by a committed seed over the held-out id list, never by eye, so the sample
 * cannot be steered toward the worlds that came out well.
 *
 * THE STRUCTURAL FLAGS are computed from the world's shape only -- never from its prose (CLAUDE.md:
 * never pattern-match meaning). They mark shapes that CAN carry an answer and ask a person to look; a
 * flag is not a verdict. Judgements about the prose go in the page's hand notes.
 */
export const AUDIT_SEED = 20261017;
export const AUDIT_COUNT = 6;

/**
 * The authoring checklist every audit page carries: one line per audit-kind enforcement in the lessons
 * ledger (`data/authoring-lessons.json`), tagged with its lesson. These are the lessons no validator
 * can check without reading meaning, so a person reads for them.
 */
export const AUDIT_CHECKLIST: readonly { lesson: string; line: string }[] = AUTHORING_LESSONS.lessons.flatMap((l) =>
  l.enforcement.flatMap((e) => (e.kind === "audit" ? [{ lesson: l.id, line: e.checklistLine }] : []))
);

export function pickAuditIds(heldoutIds: readonly string[], seed: number = AUDIT_SEED): string[] {
  return new PyRandom(seed).sample(heldoutIds, AUDIT_COUNT);
}

export type FlagKind = "goal-names-a-join" | "improvisable-mechanic-key" | "improvisable-not-in-goal" | "property-on-one-item" | "one-ruling-reaches-goal" | "unconfirmed-top-tier";

export interface Flag {
  kind: FlagKind;
  where: string;
  why: string;
}

const STANDARD_KEYS = new Set(["length", "distance", "bendable", "cutting_edge", "hollow"]);
const MECHANIC_KEYS = new Set(["length", "distance", "bendable", "cutting_edge", "hollow"]);

const clausesOf = (w: World): GoalClause[] => ("all" in w.goal ? w.goal.all : w.goal.any);

function entities(w: World): { id: string; name: string; properties: Record<string, Property> }[] {
  return [w.scene, w.person, ...w.places, ...w.items].map((e) => ({ id: e.id, name: e.name, properties: e.properties ?? {} }));
}

export function structuralFlags(world: World): Flag[] {
  const flags: Flag[] = [];
  const goal = clausesOf(world);
  const inGoal = (id: string, key: string) => goal.some((c) => "property" in c && c.entity === id && c.property === key);
  for (const c of goal) {
    if ("joinedTo" in c) flags.push({ kind: "goal-names-a-join", where: `goal: ${c.item} joined to ${c.joinedTo}`, why: "a goal that says how two things are joined can be a method, not an aim" });
  }
  const carriers = new Map<string, string[]>();
  for (const item of world.items) for (const key of Object.keys(item.properties)) carriers.set(key, [...(carriers.get(key) ?? []), item.id]);
  for (const [key, ids] of carriers) {
    if (ids.length === 1 && !STANDARD_KEYS.has(key) && !inGoal(ids[0], key)) {
      flags.push({ kind: "property-on-one-item", where: `${ids[0]}.${key}`, why: "a property only one item carries, outside the goal, may exist for one particular trick" });
    }
  }
  for (const e of entities(world)) {
    for (const [key, p] of Object.entries(e.properties)) {
      const tiers = p.improvisable?.tiers;
      if (!tiers) continue;
      const where = `${e.id}.${key}`;
      if (MECHANIC_KEYS.has(key)) flags.push({ kind: "improvisable-mechanic-key", where, why: "a length, distance or flag that a ruling may move bypasses the effect that should move it" });
      if (!inGoal(e.id, key)) flags.push({ kind: "improvisable-not-in-goal", where, why: "improvisable but not in the goal: check it is a step the problem implies, not one trick's" });
      const top = tiers[tiers.length - 1];
      if (!top.requiresConfirmation) flags.push({ kind: "unconfirmed-top-tier", where, why: `the top tier (${top.key}, cap ${top.cap}) needs no second opinion` });
      for (const c of goal) {
        if (!("property" in c) || c.entity !== e.id || c.property !== key) continue;
        const gap = Math.abs(p.value - c.value);
        const reach = Math.max(0, ...tiers.filter((t) => !t.requiresConfirmation).map((t) => t.cap));
        if (reach >= gap && gap > 0) flags.push({ kind: "one-ruling-reaches-goal", where, why: `one unconfirmed ruling (cap ${reach}) covers the whole gap to the goal (${gap})` });
      }
    }
  }
  return flags;
}

const num = (n: number) => String(n);

function propertyText(key: string, p: Property): string {
  let s = `${key} = ${num(p.value)} ${p.unit} (${num(p.min)}..${num(p.max)})`;
  if (p.improvisable) s += `; improvisable: ${p.improvisable.tiers.map((t) => `${t.key} ≤${num(t.cap)}${t.requiresConfirmation ? " (needs confirmation)" : ""}`).join(", ")}`;
  return s;
}

const props = (properties: Record<string, Property> | undefined) => Object.entries(properties ?? {}).map(([k, p]) => propertyText(k, p)).join("<br>") || "—";
const cell = (s: string) => s.replace(/\|/g, "\\|");

export function renderAuditPage(world: World, options: { notes?: readonly string[]; provenanceFile?: string } = {}): string {
  const nameOf = (id: string) => [world.scene, world.person, ...world.places, ...world.items].find((e) => e.id === id)?.name ?? id;
  const author = world.author.kind === "model" ? `${world.author.model}, prompt ${world.author.promptVersion}, ${world.author.at}` : "hand";
  const goal = clausesOf(world).map((c) => {
    if ("at" in c) return `- ${nameOf(c.item)} is at ${nameOf(c.at)}`;
    if ("property" in c) return `- ${nameOf(c.entity)}'s ${c.property} ${c.op} ${num(c.value)}`;
    return `- ${nameOf(c.item)} is joined to ${nameOf(c.joinedTo)}${c.join ? ` (${c.join})` : ""}`;
  });
  const flags = structuralFlags(world);
  const warnings = worldWarnings(world);
  return [
    `# ${world.id}`,
    "",
    `Author: ${author}.${options.provenanceFile ? ` Provenance (prompt and raw reply): \`${options.provenanceFile}\`.` : ""}`,
    "",
    "## Problem text",
    "",
    `> ${world.source.problemText}`,
    "",
    "## The world",
    "",
    `**Scene:** ${world.scene.name} (\`${world.scene.id}\`): ${world.scene.description} ${world.scene.properties ? `Properties: ${props(world.scene.properties)}` : ""}`.trim(),
    "",
    `**Person:** ${world.person.name} (\`${world.person.id}\`): ${world.person.description}${world.person.properties ? ` Properties: ${props(world.person.properties)}` : ""}`,
    "",
    ...(world.places.length
      ? ["**Places beyond reach:**", "", "| id | name | description | properties |", "|---|---|---|---|", ...world.places.map((p) => `| ${p.id} | ${cell(p.name)} | ${cell(p.description)} | ${cell(props(p.properties))} |`), ""]
      : ["**Places beyond reach:** none declared.", ""]),
    "**Items** (nothing starts joined to anything: the schema has no way to pre-attach):",
    "",
    "| id | name | where | description | properties |",
    "|---|---|---|---|---|",
    ...world.items.map((i) => `| ${i.id} | ${cell(i.name)} | ${cell(nameOf(i.at))} | ${cell(i.description)} | ${cell(props(i.properties))} |`),
    "",
    `## Goal (${"all" in world.goal ? "all of" : "any of"})`,
    "",
    ...goal,
    "",
    "## Structural flags",
    "",
    ...(flags.length ? flags.map((f) => `- **${f.kind}** \`${f.where}\`: ${f.why}`) : ["- none"]),
    "",
    "## Validator warnings",
    "",
    ...(warnings.length ? warnings.map((w) => `- **${w.rule}** \`${w.where}\`: ${w.why}`) : ["- none"]),
    "",
    "## Authoring checklist (from data/authoring-lessons.json)",
    "",
    ...AUDIT_CHECKLIST.map((c) => `- [ ] **${c.lesson}** ${c.line}`),
    "",
    "## Reviewer notes (leak check by reading)",
    "",
    ...(options.notes?.length ? options.notes.map((n) => `- ${n}`) : ["- (to be written)"]),
    "",
  ].join("\n");
}

/** Where a held-out set's audit pages go: held-out 1's stay where they were signed; later sets nest beneath. */
export function auditDir(set: HeldOutSet): string {
  return set === "heldout" ? "docs/audit" : `docs/audit/${set}`;
}
