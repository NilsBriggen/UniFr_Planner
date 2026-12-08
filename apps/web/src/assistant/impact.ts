import type { RequirementResult } from "../../../../packages/domain/src/requirements";
import type { Language } from "../i18n";
import {
  calendarFor,
  conflictCounts,
  detectConflicts,
} from "../planner/calendar";
import { activeScenario, summarize, type Plan } from "../planner/domain";
import { evaluatePlanRequirements } from "../requirements/adapter";

function evaluate(plan: Plan): RequirementResult | null {
  try {
    return evaluatePlanRequirements(plan);
  } catch {
    return null;
  }
}
function flatten(result: RequirementResult): RequirementResult[] {
  return [result, ...result.children.flatMap(flatten)];
}
const open = (r: RequirementResult) =>
  r.status === "missing" || r.status === "needs_clarification";

/** Compact requirement state for the model: remaining ECTS, the open nodes
 * and the course codes that would close them. Bounded to stay small. */
export function requirementsSummary(
  plan: Plan,
  language: Language,
): Record<string, unknown> | null {
  const result = evaluate(plan);
  const totals = summarize(activeScenario(plan).courses);
  if (!result)
    return {
      targetEcts: plan.targetEcts,
      completedEcts: totals.completed,
      plannedEcts: totals.current + totals.planned,
    };
  const unmet = flatten(result)
    .filter((r) => r !== result && open(r))
    .slice(0, 40);
  const allocated = new Set(
    flatten(result).flatMap((r) => r.allocations.map((a) => a.code)),
  );
  const missingCourses = [
    ...new Set(
      unmet.flatMap((r) =>
        "codes" in r.node ? r.node.codes.filter((c) => !allocated.has(c)) : [],
      ),
    ),
  ].slice(0, 80);
  return {
    targetEcts: plan.targetEcts,
    completedEcts: totals.completed,
    plannedEcts: totals.current + totals.planned,
    remainingEcts: result.remaining,
    status: result.status,
    unmet: unmet.map((r) => ({
      id: r.node.id,
      title: r.node.title[language],
      remainingEcts: r.remaining,
      remainingCourses: r.remainingCourses,
    })),
    missingCourses,
  };
}

export type ImpactState = {
  remaining: number | null;
  openRequirements: number | null;
  hard: number;
  travel: number;
  unavailable: number;
};
/** Requirement and timetable figures compared before/after a proposal. */
export function impactState(plan: Plan): ImpactState {
  const result = evaluate(plan);
  const scenario = activeScenario(plan);
  const events = scenario.courses
    .filter((c) => c.semester && c.status !== "completed")
    .flatMap((course) => calendarFor([course], course.semester!, "en").events);
  const counts = conflictCounts(
    detectConflicts(events, scenario.unavailable, scenario.travelMinutes),
  );
  return {
    remaining: result ? result.remaining : null,
    openRequirements: result
      ? flatten(result).filter((r) => r !== result && open(r)).length
      : null,
    hard: counts.hard,
    travel: counts.travel,
    unavailable: counts.unavailable,
  };
}
