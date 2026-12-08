import { act, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AccountProvider, useAccount } from "./AccountProvider";

let current: ReturnType<typeof useAccount>;
function Probe() {
  current = useAccount();
  return <p>{current.identity?.username ?? "guest"}</p>;
}
afterEach(() => vi.unstubAllGlobals());
function stubSession(identity: () => object | null) {
  const calls: Request[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (request: Request) => {
      calls.push(request);
      const value = identity();
      return new Response(JSON.stringify(value ?? { detail: "no" }), {
        status: value ? 200 : 401,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
  return calls;
}

it("loads the session once, keeps only public fields and exposes an owner client", async () => {
  const calls = stubSession(() => ({
    username: "alice",
    accountId: "account-a",
    recoveryCode: "never-keep-this",
  }));
  const view = render(
    <AccountProvider>
      <Probe />
    </AccountProvider>,
  );
  await waitFor(() => expect(current.checking).toBe(false));
  expect(current.signedIn).toBe(true);
  expect(current.identity).toEqual({
    username: "alice",
    accountId: "account-a",
  });
  expect(view.getByText("alice")).toBeVisible();
  await current.client.GET("/api/v1/account/plans");
  expect(calls.at(-1)!.headers.get("X-Unifr-Account")).toBe("account-a");
});

it("treats 401 as a guest and reports identity changes found on focus", async () => {
  let identity: object | null = null;
  stubSession(() => identity);
  render(
    <AccountProvider>
      <Probe />
    </AccountProvider>,
  );
  await waitFor(() => expect(current.checking).toBe(false));
  expect(current.signedIn).toBe(false);
  identity = { username: "bob", accountId: "account-b" };
  act(() => {
    window.dispatchEvent(new Event("focus"));
  });
  await waitFor(() => expect(current.identity?.username).toBe("bob"));
  expect(current.identityChanged).toBe(true);
  act(() => current.clearIdentityChanged());
  expect(current.identityChanged).toBe(false);
  await act(async () => {
    expect(await current.revalidate("account-b")).toBe(true);
  });
  identity = null;
  await act(async () => {
    expect(await current.revalidate("account-b")).toBe(false);
  });
  expect(current.signedIn).toBe(false);
});
