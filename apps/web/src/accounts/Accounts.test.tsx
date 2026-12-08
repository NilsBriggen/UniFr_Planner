import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import App from "../App";
import { PlanStore } from "../planner/storage";
import { createPlan } from "../planner/domain";

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  sessionStorage.clear();
  localStorage.setItem("unifr.language", "en");
});
afterEach(() => vi.unstubAllGlobals());

it("offers optional accounts without replacing local plans; hides recovery after acknowledgement", async () => {
  const local = createPlan({
    id: "local",
    scenarioId: "s",
    name: "My guest plan",
    programme: "CS",
    startTerm: "AS-2026",
    semesterCount: 6,
    targetEcts: 180,
  });
  await new PlanStore(indexedDB).save(local, null);
  const requests: string[] = [];
  let signedIn = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (request: Request) => {
      requests.push(request.url);
      const path = new URL(request.url).pathname;
      if (path.endsWith("/register")) signedIn = true;
      const body = path.endsWith("/register")
        ? {
            username: "alice",
            accountId: "account-a",
            recoveryCode: "one-time-recovery-code-keep-this-safe",
          }
        : path.endsWith("/session")
          ? { username: "alice", accountId: "account-a" }
          : path.endsWith("/import")
            ? {
                plans: [
                  {
                    id: "cloud",
                    revision: 1,
                    snapshot: { ...local, id: "cloud" },
                    conflictOf: null,
                  },
                ],
              }
            : { plans: [] };
      return new Response(JSON.stringify(body), {
        status: path.endsWith("/session") && !signedIn ? 401 : 200,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
  render(
    <MemoryRouter initialEntries={["/settings"]}>
      <App />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Optional account" });
  await user.click(screen.getByRole("button", { name: "Create account" }));
  await user.type(screen.getByLabelText("Username"), "alice");
  await user.type(screen.getByLabelText("Password"), "long unique passphrase");
  await user.click(screen.getByRole("button", { name: "Continue" }));
  expect(
    await screen.findByText("one-time-recovery-code-keep-this-safe"),
  ).toBeVisible();
  await waitFor(() =>
    expect(requests.some((p) => p.endsWith("/plans/import"))).toBe(true),
  );
  expect((await new PlanStore(indexedDB).load()).plans).toEqual([local]);
  await user.click(
    screen.getByRole("button", { name: "I saved my recovery code" }),
  );
  expect(
    screen.queryByText("one-time-recovery-code-keep-this-safe"),
  ).not.toBeInTheDocument();
  expect(JSON.stringify(sessionStorage)).not.toContain("one-time-recovery");
  expect(
    within(screen.getByRole("main")).getByText("alice", { exact: true }),
  ).toBeVisible();
  // The header shows the signed-in account instead of the guest label.
  expect(
    within(screen.getByRole("banner")).getByRole("link", { name: "alice" }),
  ).toBeVisible();
});

it.each([
  ["de", "Optionales Konto", "Benutzername"],
  ["fr", "Compte facultatif", "Nom d’utilisateur"],
  ["en", "Optional account", "Username"],
])("labels account controls in %s", async (language, heading, username) => {
  localStorage.setItem("unifr.language", language);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}", { status: 401 })),
  );
  render(
    <MemoryRouter initialEntries={["/settings"]}>
      <App />
    </MemoryRouter>,
  );
  expect(await screen.findByRole("heading", { name: heading })).toBeVisible();
  expect(screen.getByLabelText(username)).toBeVisible();
});

it("revalidates shared-cookie identity and aborts stale actions before showing the new account", async () => {
  const local = createPlan({
    id: "local",
    scenarioId: "s",
    name: "Local degree",
    programme: "CS",
    startTerm: "AS-2026",
    semesterCount: 6,
    targetEcts: 180,
  });
  await new PlanStore(indexedDB).save(local, null);
  let identity = { username: "alice", accountId: "account-a" };
  const mutations: { user: string; owner: string | null }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (request: Request) => {
      const path = new URL(request.url).pathname;
      if (request.method !== "GET")
        mutations.push({
          user: identity.username,
          owner: request.headers.get("X-Unifr-Account"),
        });
      const body = path.endsWith("/session")
        ? identity
        : {
            plans: [
              {
                id: identity.accountId,
                revision: 1,
                snapshot: {
                  ...local,
                  id: identity.accountId,
                  name: `${identity.username} cloud`,
                },
                conflictOf: null,
              },
            ],
          };
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
  render(
    <MemoryRouter initialEntries={["/settings"]}>
      <App />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "alice cloud" });
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Sync current plan" }),
    ).toBeEnabled(),
  );
  identity = { username: "bob", accountId: "account-b" };
  await user.click(screen.getByRole("button", { name: "Sync current plan" }));
  expect(mutations).toEqual([]);
  expect(
    await within(screen.getByRole("main")).findByText("bob", { exact: true }),
  ).toBeVisible();
  expect(
    screen.queryByRole("heading", { name: "alice cloud" }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent("account changed");
  await user.click(screen.getByRole("button", { name: "Sync current plan" }));
  await waitFor(() =>
    expect(mutations).toEqual([{ user: "bob", owner: "account-b" }]),
  );
});

it("shows valid plans and a recovery download when one saved server plan is unreadable", async () => {
  const valid = createPlan({
    id: "valid",
    scenarioId: "s",
    name: "Readable degree",
    programme: "CS",
    startTerm: "AS-2026",
    semesterCount: 6,
    targetEcts: 180,
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async (request: Request) =>
        new Response(
          JSON.stringify(
            new URL(request.url).pathname.endsWith("/session")
              ? { username: "alice", accountId: "a" }
              : {
                  plans: [
                    {
                      id: "valid",
                      revision: 1,
                      snapshot: valid,
                      conflictOf: null,
                    },
                  ],
                  unreadableIds: ["damaged"],
                },
          ),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    ),
  );
  render(
    <MemoryRouter initialEntries={["/settings"]}>
      <App />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("heading", { name: "Readable degree" }),
  ).toBeVisible();
  expect(screen.getByRole("alert")).toHaveTextContent("could not be opened");
  expect(
    screen.getByRole("button", { name: "Download recovery data" }),
  ).toBeVisible();
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Copy to this device" }),
    ).toBeEnabled(),
  );
});

it("imports only unlinked local plans on sign-in and shows AI key settings", async () => {
  const linked = createPlan({
    id: "linked",
    scenarioId: "s",
    name: "Already synced",
    programme: "CS",
    startTerm: "AS-2026",
    semesterCount: 6,
    targetEcts: 180,
  });
  const fresh = { ...linked, id: "fresh", name: "New on this device" };
  const store = new PlanStore(indexedDB);
  await store.save(linked, null);
  await store.save(fresh, null);
  await store.setPreference("sync.account-a", {
    linked: { id: "cloud-1", revision: 1, synced: JSON.stringify(linked) },
  });
  const imported: unknown[] = [];
  let signedIn = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (request: Request) => {
      const path = new URL(request.url).pathname;
      if (path.endsWith("/login")) signedIn = true;
      if (path.endsWith("/import"))
        imported.push(
          ...((await request.json()) as { plans: unknown[] }).plans,
        );
      const body = path.endsWith("/ai/settings")
        ? {
            available: true,
            configured: true,
            provider: "anthropic",
            model: "claude-sonnet-5-5",
            base_url: null,
            key_last4: "1234",
          }
        : path.endsWith("/login") || path.endsWith("/session")
          ? { username: "alice", accountId: "account-a" }
          : path.endsWith("/import")
            ? {
                plans: [
                  {
                    id: "cloud-2",
                    revision: 1,
                    snapshot: { ...fresh, id: "cloud-2" },
                    conflictOf: null,
                  },
                ],
              }
            : { plans: [] };
      return new Response(JSON.stringify(body), {
        status: path.endsWith("/session") && !signedIn ? 401 : 200,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
  render(
    <MemoryRouter initialEntries={["/settings"]}>
      <App />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Optional account" });
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled(),
  );
  await user.type(screen.getByLabelText("Username"), "alice");
  await user.type(screen.getByLabelText("Password"), "long unique passphrase");
  await user.click(screen.getByRole("button", { name: "Continue" }));
  expect(
    await screen.findByRole("heading", { name: "AI assistant" }),
  ).toBeVisible();
  expect(screen.getByText(/Key ending ••1234/)).toBeVisible();
  expect(screen.getByText(/sent to the provider you choose/)).toBeVisible();
  await waitFor(() => expect(imported).toHaveLength(1));
  expect(imported[0]).toMatchObject({ id: "fresh" });
  const links =
    await store.preference<Record<string, { id: string }>>("sync.account-a");
  expect(links).toMatchObject({
    linked: { id: "cloud-1" },
    fresh: { id: "cloud-2" },
  });
});
