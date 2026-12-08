import type { Offering } from "../api/client";
import { canonicalCourseCode } from "../../../../packages/domain/src/requirements";
import { canonicalTerm } from "../planner/calendar";
import {
  activeScenario,
  addCourse,
  allocateCourse,
  fromOffering,
  planSchema,
  updateScenario,
  type Plan,
  type Selection,
} from "../planner/domain";
import type { AiOperation } from "./api";

/** Catalogue data needed to add a course: all published offerings of one
 * course plus the snapshot they came from. */
export type CourseSource = {
  offerings: Offering[];
  snapshotId: string;
  developmentFixture: boolean;
};
export type OperationIssue =
  | "pinned"
  | "missingCourse"
  | "duplicate"
  | "notInCatalogue"
  | "notOffered"
  | "invalid";
export class OperationError extends Error {
  constructor(readonly issue: OperationIssue) {
    super(`operation rejected: ${issue}`);
  }
}
export class StaleProposalError extends Error {
  constructor() {
    super("plan changed since the proposal was requested");
  }
}

/** Stable fingerprint of a plan at request time (FNV-1a over its JSON). */
export function planHash(plan: Plan): string {
  const text = JSON.stringify(plan);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${(hash >>> 0).toString(16).padStart(8, "0")}-${text.length}`;
}
export const codeKey = (code: string) => canonicalCourseCode(code);

function find(plan: Plan, code: string): Selection | undefined {
  const key = codeKey(code);
  return activeScenario(plan).courses.find((c) => codeKey(c.code) === key);
}
function term(plan: Plan, semester: string | null): string {
  if (!semester) throw new OperationError("invalid");
  const value = canonicalTerm(semester);
  if (!plan.semesters.includes(value)) throw new OperationError("invalid");
  return value;
}
function editable(course: Selection | undefined): Selection {
  if (!course) throw new OperationError("missingCourse");
  if (course.pinned) throw new OperationError("pinned");
  if (course.status === "completed") throw new OperationError("invalid");
  return course;
}
function add(
  plan: Plan,
  code: string,
  semester: string | null,
  sources: Record<string, CourseSource | undefined>,
  newId: () => string,
): Plan {
  const target = term(plan, semester);
  const existing = find(plan, code);
  if (existing) {
    // A course parked as unscheduled may be scheduled again; anything else
    // already counts in the plan and adding it twice would double the ECTS.
    if (existing.status !== "unscheduled")
      throw new OperationError("duplicate");
    return allocateCourse(plan, editable(existing).id, target, "planned");
  }
  const source = sources[codeKey(code)];
  if (!source?.offerings.length) throw new OperationError("notInCatalogue");
  const offering = source.offerings.find((o) =>
    o.terms.some((t) => canonicalTerm(t) === target),
  );
  if (!offering) throw new OperationError("notOffered");
  const course = fromOffering(
    offering,
    newId(),
    source.snapshotId,
    source.developmentFixture,
  );
  return allocateCourse(addCourse(plan, course), course.id, target, "planned");
}
function unschedule(plan: Plan, code: string): Plan {
  const course = editable(find(plan, code));
  return allocateCourse(plan, course.id, null, "unscheduled");
}

/** Apply one operation; throws `OperationError` when it cannot be applied. */
export function applyOperation(
  plan: Plan,
  op: AiOperation,
  sources: Record<string, CourseSource | undefined>,
  newId: () => string = () => crypto.randomUUID(),
): Plan {
  switch (op.op) {
    case "add":
      return add(plan, op.code, op.semester, sources, newId);
    case "remove":
      return unschedule(plan, op.code);
    case "move": {
      const target = term(plan, op.semester);
      const course = editable(find(plan, op.code));
      return allocateCourse(plan, course.id, target, "planned");
    }
    case "swap": {
      if (!op.replaces || codeKey(op.replaces) === codeKey(op.code))
        throw new OperationError("invalid");
      return add(
        unschedule(plan, op.replaces),
        op.code,
        op.semester,
        sources,
        newId,
      );
    }
    default:
      throw new OperationError("invalid");
  }
}

/** Fold the selected operations through the planner domain functions. All
 * operations must apply; the result passes the plan schema. With `base`, a
 * plan that changed since the request is refused (re-run the assistant). */
export function applyProposal(
  plan: Plan,
  operations: readonly AiOperation[],
  sources: Record<string, CourseSource | undefined>,
  options: { base?: string; newId?: () => string } = {},
): Plan {
  if (options.base !== undefined && planHash(plan) !== options.base)
    throw new StaleProposalError();
  let next = updateScenario(plan, (s) => s);
  for (const op of operations)
    next = applyOperation(next, op, sources, options.newId);
  return planSchema.parse(next);
}

/** Per-operation feasibility against the base plan, used to explain and
 * disable operations that cannot be applied on their own. */
export function operationIssues(
  plan: Plan,
  operations: readonly AiOperation[],
  sources: Record<string, CourseSource | undefined>,
): (OperationIssue | null)[] {
  return operations.map((op) => {
    try {
      applyOperation(plan, op, sources, () => "probe");
      return null;
    } catch (error) {
      return error instanceof OperationError ? error.issue : "invalid";
    }
  });
}
