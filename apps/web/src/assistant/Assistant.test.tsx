import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import App from "../App";
import { PlanStore } from "../planner/storage";
import {
  activeScenario,
  addCourse,
  createPlan,
  selectionSchema,
} from "../planner/domain";

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  localStorage.setItem("unifr.language", "en");
});
afterEach(() => vi.unstubAllGlobals());

it("asks for a proposal, applies the selected operations atomically and undoes them", async () => {
  const plan = addCourse(
    createPlan({
      id: "p",
      scenarioId: "s",
      name: "Degree",
      programme: "CS",
      startTerm: "AS-2026",
      semesterCount: 3,
      targetEcts: 180,
    }),
    selectionSchema.parse({
      id: "b",
      code: "B.1",
      titles: { en: "B" },
      ects: 3,
      status: "planned",
      semester: "SS-2027",
      pinned: false,
      offering: null,
    }),
  );
  const store = new PlanStore(indexedDB);
  await store.save(plan, null);
  const proposals: { goal: string; history: unknown[]; semester: string }[] =
    [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (request: Request) => {
      const path = new URL(request.url).pathname;
      let body: unknown = { plans: [] };
      if (path.endsWith("/session"))
        body = { username: "alice", accountId: "account-a" };
      else if (path.endsWith("/ai/settings"))
        body = {
          available: true,
          configured: true,
          provider: "anthropic",
          model: "claude-sonnet-5-5",
          base_url: null,
          key_last4: "1234",
        };
      else if (path.endsWith("/ai/propose")) {
        expect(request.headers.get("X-Unifr-Account")).toBe("account-a");
        proposals.push(await request.json());
        body = {
          id: "prop-1",
          summary: "Free up the summer semester.",
          operations: [
            {
              op: "remove",
              code: "B.1",
              semester: null,
              replaces: null,
              rationale: "Too heavy",
            },
            {
              op: "move",
              code: "MISSING.1",
              semester: "AS-2027",
              replaces: null,
              rationale: "Not in plan",
            },
          ],
          warnings: ["Dropped one invalid operation"],
          model: "claude-sonnet-5-5",
        };
      }
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
  render(
    <MemoryRouter initialEntries={["/assistant?semester=SS-2027"]}>
      <App />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Your goal"), "Lighter summer");
  await user.click(screen.getByRole("button", { name: "Ask the assistant" }));
  expect(await screen.findByText("Free up the summer semester.")).toBeVisible();
  expect(proposals[0]).toMatchObject({
    goal: "Lighter summer",
    semester: "SS-2027",
    history: [],
  });
  expect(screen.getByText("Dropped one invalid operation")).toBeVisible();
  const boxes = screen.getAllByRole("checkbox");
  expect(boxes[0]).toBeChecked();
  expect(boxes[1]).toBeDisabled();
  expect(screen.getByText("Course is not in your plan")).toBeVisible();
  await user.click(
    screen.getByRole("button", { name: "Apply selected changes" }),
  );
  await waitFor(async () =>
    expect(
      activeScenario((await store.load()).plans[0]).courses[0].status,
    ).toBe("unscheduled"),
  );
  expect((await store.load()).revisions?.[0].suggestionId).toBe("ai:prop-1");
  await user.click(
    await screen.findByRole("button", { name: "Undo: AI proposal" }),
  );
  await waitFor(async () =>
    expect((await store.load()).plans[0]).toEqual(plan),
  );
});
