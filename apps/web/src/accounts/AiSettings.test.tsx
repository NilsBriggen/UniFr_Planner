import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import AiSettings from "./AiSettings";

vi.mock("./AccountProvider", () => ({
  useAccount: () => ({ identity: { accountId: "account-a" } }),
}));
afterEach(() => vi.unstubAllGlobals());

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

it("fetches models with the entered key and offers them in a select", async () => {
  const modelRequests: unknown[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (request: Request) => {
      const path = new URL(request.url).pathname;
      if (path.endsWith("/ai/settings"))
        return json({
          available: true,
          configured: false,
          provider: null,
          model: null,
          base_url: null,
          key_last4: null,
        });
      expect(path).toMatch(/\/ai\/models$/);
      expect(request.headers.get("X-Unifr-Account")).toBe("account-a");
      modelRequests.push(await request.json());
      return json({
        models: [
          { id: "claude-opus-9", name: "Claude Opus 9" },
          { id: "claude-sonnet-9", name: "Claude Sonnet 9" },
        ],
      });
    }),
  );
  render(<AiSettings language="en" />);
  const user = userEvent.setup();
  const fetchButton = await screen.findByRole("button", {
    name: "Fetch models",
  });
  // Before any fetch: the default Anthropic list, button disabled without a key.
  expect(fetchButton).toBeDisabled();
  expect(
    screen.getByRole("option", { name: "claude-sonnet-5-5" }),
  ).toBeInTheDocument();
  await user.type(screen.getByLabelText(/^API key/), "sk-entered-key-0001");
  expect(fetchButton).toBeEnabled();
  await user.click(fetchButton);
  expect(
    await screen.findByText("Models loaded. Choose one from the list."),
  ).toBeVisible();
  expect(modelRequests).toEqual([
    { provider: "anthropic", base_url: null, api_key: "sk-entered-key-0001" },
  ]);
  const select = screen.getByLabelText<HTMLSelectElement>(/^Model/);
  expect(select.value).toBe("claude-sonnet-9");
  expect(
    screen.getByRole("option", { name: "Claude Opus 9 (claude-opus-9)" }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Enter manually" }));
  expect(screen.getByRole("textbox", { name: /Model/ })).toHaveValue(
    "claude-sonnet-9",
  );
  // Editing the key clears the fetched list and returns to the default list.
  await user.type(screen.getByLabelText(/^API key/), "2");
  expect(screen.queryByRole("button", { name: "Choose from list" })).toBeNull();
  expect(
    screen.queryByRole("option", { name: /Claude Opus 9/ }),
  ).not.toBeInTheDocument();
});

it("shows a friendly error when the provider rejects the key", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (request: Request) =>
      new URL(request.url).pathname.endsWith("/ai/settings")
        ? json({
            available: true,
            configured: true,
            provider: "anthropic",
            model: "claude-sonnet-5-5",
            base_url: null,
            key_last4: "1234",
          })
        : json({ detail: "provider_auth" }, 400),
    ),
  );
  render(<AiSettings language="en" />);
  const user = userEvent.setup();
  // A saved key is enough to fetch.
  await user.click(await screen.findByRole("button", { name: "Fetch models" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "The provider rejected the API key.",
  );
});
