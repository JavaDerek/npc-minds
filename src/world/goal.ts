import { evaluateConditions, type ConditionClause, type ConditionRow, type DeclaredRules } from "run-dmcp";
import { JOINS, type LoadedWorld } from "./load.js";
import { findEntity, itemOf, readState, type WorldState } from "./state.js";

/**
 * The goal as a declared condition on state (DESIGN §3), checked by code: compiled into run-dmcp's own
 * declared conditions (run-dmcp#41) and evaluated by the engine over the facts at `t`. Nothing here
 * reads prose; "solved" is the engine's `holds`, for the world's one condition.
 */
export const GOAL_CONDITION_ID = "goal";

export { judgedClauses, type JudgedClause } from "./judged.js";

/** `readNumbers` (Derek, 2026-11-01, the referee procedure): a judged clause reads the running value, not the review's settlement. */
export function compileGoal(loaded: LoadedWorld, state: WorldState, options: { readNumbers?: boolean } = {}): DeclaredRules {
  const goal = loaded.world.goal;
  const clauses = "all" in goal ? goal.all : goal.any;
  const extra: DeclaredRules["conditions"][number][] = [];
  // A clause naming an item that is gone can't hold: it asks after a fact no entity carries, so the check reads false.
  const gone = (id: string): ConditionClause => ({ entity: loaded.locatorEntityIds[loaded.world.scene.id], key: `gone:${id}`, op: "==", value: 1 });
  const present = (id: string) => state.items.some((i) => i.id === id);
  const compiled: ConditionClause[] = clauses.flatMap((clause): ConditionClause[] => {
    if ("at" in clause) {
      if (!present(clause.item)) return [gone(clause.item)];
      const entity = itemOf(state, clause.item).entityId;
      const at: ConditionClause = { entity, key: "owner_id", op: "==", value: loaded.locatorEntityIds[clause.at] };
      // The person stands in the scene, so a thing they hold is in the scene too (tuning 359: the cat brought down
      // into the person's hands failed "at the scene" on its direct location). Not the reverse, and never a place.
      if (clause.at !== loaded.world.scene.id) return [at];
      const id = `${GOAL_CONDITION_ID}:${clause.item}-in-scene`;
      extra.push({ id, any: [at, { entity, key: "owner_id", op: "==", value: loaded.locatorEntityIds[loaded.world.person.id] }] });
      return [{ condition: id }];
    }
    if ("property" in clause) {
      const settled = options.readNumbers ? undefined : loaded.settledResourceIds[`${clause.entity}.${clause.property}`];
      if (settled) return [{ entity: settled, key: "value", op: "==", value: 1 }];
      const entity = findEntity(state, clause.entity);
      if (!entity && loaded.world.items.some((i) => i.id === clause.entity)) return [gone(clause.entity)];
      const prop = entity?.props[clause.property];
      if (!prop) throw new Error(`goal: '${clause.entity}' has no '${clause.property}' at t=${state.t}`);
      return [{ entity: prop.resourceId, key: "value", op: clause.op, value: clause.value }];
    }
    if (!present(clause.item)) return [gone(clause.item)];
    if (!present(clause.joinedTo)) return [gone(clause.joinedTo)];
    const item = itemOf(state, clause.item);
    const parent = itemOf(state, clause.joinedTo);
    const out: ConditionClause[] = [{ entity: item.system.joinedTo.resourceId, key: "value", op: "==", value: parent.index }];
    if (clause.join) out.push({ entity: item.system.join.resourceId, key: "value", op: "==", value: JOINS.indexOf(clause.join) + 1 });
    return out;
  });
  const condition = "all" in goal ? { id: GOAL_CONDITION_ID, all: compiled } : { id: GOAL_CONDITION_ID, any: compiled };
  return { conditions: [...extra, condition], mechanics: [] };
}

export interface GoalStatus {
  holds: boolean;
  t: number;
  rows: ConditionRow[];
}

export function goalStatus(loaded: LoadedWorld, options: { readNumbers?: boolean } = {}): GoalStatus {
  const state = readState(loaded);
  const rows = evaluateConditions({ gameId: loaded.gameId, t: state.t, rules: compileGoal(loaded, state, options) });
  return { holds: rows.find((r) => r.id === GOAL_CONDITION_ID)?.holds === true, t: state.t, rows };
}
