import type { World } from "./schema.js";

/**
 * A JUDGED goal clause is any clause on an improvisable value. Step consequences still move that value -- the
 * NPC sees progress or harm in its observation and the records -- but the clause is never met or failed by the
 * running value alone: it is settled by one whole-result judgement at the end of an attempt (the closing review),
 * held as a 0/1 settlement value the engine stores and the goal condition reads (owner, 2026-10-17, after 429's
 * summed credits passed a path the whole-plan judge rejects, and 1891's summed debits failed a careful
 * transplant). `reach`: the aim needs the value moved (leak <= 0 from 10). `keep`: the aim is met where the value
 * starts and must stay so (damage == 0 from 0) -- a harm clause. Physical clauses (at, joined, length, any value
 * not improvisable) are checked by code on engine state, exactly as before.
 */
export interface JudgedClause {
  value: string;
  kind: "reach" | "keep";
  direction: "raise" | "lower";
  op: "<" | "<=" | "==" | "!=" | ">=" | ">";
  target: number;
  start: number;
}

const holdsAt = (op: JudgedClause["op"], v: number, t: number) =>
  op === "<" ? v < t : op === "<=" ? v <= t : op === "==" ? v === t : op === "!=" ? v !== t : op === ">=" ? v >= t : v > t;

export function judgedClauses(world: World): JudgedClause[] {
  const clauses = "all" in world.goal ? world.goal.all : world.goal.any;
  const out: JudgedClause[] = [];
  for (const c of clauses) {
    if (!("property" in c)) continue;
    const entity = [world.scene, world.person, ...world.places, ...world.items].find((e) => e.id === c.entity);
    const prop = entity?.properties?.[c.property];
    if (!prop?.improvisable) continue;
    const value = `${c.entity}.${c.property}`;
    if (out.some((o) => o.value === value)) continue;
    const direction = c.op === ">" || c.op === ">=" || ((c.op === "==" || c.op === "!=") && c.value > prop.value) ? "raise" : "lower";
    out.push({ value, kind: holdsAt(c.op, prop.value, c.value) ? "keep" : "reach", direction, op: c.op, target: c.value, start: prop.value });
  }
  return out;
}
