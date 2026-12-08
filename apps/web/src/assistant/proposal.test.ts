import { describe, expect, it } from "vitest";
import type { Offering } from "../api/client";
import {
  activeScenario,
  addCourse,
  createPlan,
  selectionSchema,
  setPinned,
  type Plan,
  type Selection,
} from "../planner/domain";
import type { AiOperation } from "./api";
import {
  applyProposal,
  OperationError,
  operationIssues,
  planHash,
  StaleProposalError,
  type CourseSource,
} from "./proposal";
import { impactState, requirementsSummary } from "./impact";

const offering = (code: string, terms: string[]) =>
  ({
    source_id: `src-${code}`,
    course: { code, titles: { en: `Course ${code}` } },
    terms,
    ects: 3,
    meetings: [],
    meeting_state: "unresolved",
    source_url: "https://example.org",
    assignments: [],
  }) as unknown as Offering;
const source = (code: string, terms = ["SS-2027"]): CourseSource => ({
  offerings: [offering(code, terms)],
  snapshotId: "snap-1",
  developmentFixture: false,
});
const selection = (
  id: string,
  code: string,
  semester: string | null,
  status: Selection["status"] = "planned",
): Selection =>
  selectionSchema.parse({
    id,
    code,
    titles: { en: code },
    ects: 3,
    status,
    semester,
    pinned: false,
    offering: null,
  });
function basePlan(): Plan {
  let plan = createPlan({
    id: "p",
    scenarioId: "s",
    name: "Plan",
    programme: "CS",
    startTerm: "AS-2026",
    semesterCount: 3,
    targetEcts: 180,
  });
  plan = addCourse(plan, selection("a", "A.1", "AS-2026"));
  plan = addCourse(plan, selection("b", "B.1", "SS-2027"));
  return plan;
}
const op = (value: Partial<AiOperation> & Pick<AiOperation, "op" | "code">) =>
  ({
    semester: null,
    replaces: null,
    rationale: "why",
    ...value,
  }) as AiOperation;
const ids = () => {
  let n = 0;
  return () => `new-${++n}`;
};
const course = (plan: Plan, code: string) =>
  activeScenario(plan).courses.find((c) => c.code === code);

describe("applyProposal", () => {
  it("adds, moves and removes courses through the domain functions", () => {
    const plan = basePlan();
    const next = applyProposal(
      plan,
      [
        op({ op: "add", code: "C.1", semester: "SS-2027" }),
        op({ op: "move", code: "A.1", semester: "AS-2027" }),
        op({ op: "remove", code: "B.1" }),
      ],
      { "C.1": source("C.1") },
      { newId: ids() },
    );
    expect(course(next, "C.1")).toMatchObject({
      id: "new-1",
      status: "planned",
      semester: "SS-2027",
      offering: { snapshot_id: "snap-1", source_id: "src-C.1" },
    });
    expect(course(next, "A.1")).toMatchObject({ semester: "AS-2027" });
    expect(course(next, "B.1")).toMatchObject({
      semester: null,
      status: "unscheduled",
    });
    // The input plan is never mutated.
    expect(course(plan, "C.1")).toBeUndefined();
  });

  it("refuses to change pinned courses", () => {
    const plan = setPinned(basePlan(), "a", true);
    expect(() =>
      applyProposal(
        plan,
        [op({ op: "move", code: "A.1", semester: "SS-2027" })],
        {},
      ),
    ).toThrow(OperationError);
    expect(
      operationIssues(
        plan,
        [
          op({ op: "remove", code: "A.1" }),
          op({ op: "swap", code: "C.1", replaces: "A.1", semester: "SS-2027" }),
        ],
        { "C.1": source("C.1") },
      ),
    ).toEqual(["pinned", "pinned"]);
  });

  it("rejects a stale plan via the request-time hash", () => {
    const plan = basePlan();
    const base = planHash(plan);
    const changed = { ...plan, name: "Edited elsewhere" };
    expect(planHash(changed)).not.toBe(base);
    expect(() =>
      applyProposal(changed, [op({ op: "remove", code: "B.1" })], {}, { base }),
    ).toThrow(StaleProposalError);
    expect(() =>
      applyProposal(plan, [op({ op: "remove", code: "B.1" })], {}, { base }),
    ).not.toThrow();
  });

  it("does not add a course that is already planned, but reschedules a parked one", () => {
    const plan = addCourse(
      basePlan(),
      selection("u", "U.1", null, "unscheduled"),
    );
    expect(
      operationIssues(
        plan,
        [
          op({ op: "add", code: "B.1", semester: "AS-2027" }),
          op({ op: "add", code: "U.1", semester: "AS-2027" }),
        ],
        { "B.1": source("B.1"), "U.1": source("U.1") },
      ),
    ).toEqual(["duplicate", null]);
    const next = applyProposal(
      plan,
      [op({ op: "add", code: "U.1", semester: "AS-2027" })],
      {},
    );
    expect(activeScenario(next).courses).toHaveLength(3);
    expect(course(next, "U.1")).toMatchObject({
      id: "u",
      semester: "AS-2027",
      status: "planned",
    });
  });

  it("swaps a planned course for a catalogue course offered in the target term", () => {
    const plan = basePlan();
    const next = applyProposal(
      plan,
      [op({ op: "swap", code: "C.1", replaces: "B.1", semester: "SS-2027" })],
      { "C.1": source("C.1") },
      { newId: ids() },
    );
    expect(course(next, "B.1")).toMatchObject({ status: "unscheduled" });
    expect(course(next, "C.1")).toMatchObject({ semester: "SS-2027" });
    expect(
      operationIssues(
        plan,
        [
          op({ op: "swap", code: "C.1", replaces: "B.1", semester: "AS-2027" }),
          op({ op: "add", code: "Z.9", semester: "SS-2027" }),
          op({ op: "move", code: "A.1", semester: "SS-2099" }),
          op({ op: "remove", code: "Q.1" }),
        ],
        { "C.1": source("C.1") },
      ),
    ).toEqual(["notOffered", "notInCatalogue", "invalid", "missingCourse"]);
  });

  it("applies only the selected subset and reports its impact", () => {
    const plan = basePlan();
    const subset = [op({ op: "remove", code: "B.1" })];
    const next = applyProposal(plan, subset, {});
    expect(course(next, "A.1")).toMatchObject({ semester: "AS-2026" });
    const before = impactState(plan),
      after = impactState(next);
    expect(after).toMatchObject({ hard: 0, travel: 0, unavailable: 0 });
    expect(before.hard).toBe(0);
    expect(requirementsSummary(next, "en")).toMatchObject({
      targetEcts: 180,
      plannedEcts: 3,
    });
  });
});
