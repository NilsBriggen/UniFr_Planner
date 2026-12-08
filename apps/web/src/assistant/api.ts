/** AI assistant endpoints (`/api/v1/account/ai`). Types come from the
 * generated OpenAPI schema; requests always carry the expected owner header. */
import type { components } from "../api/schema";
import type { Plan } from "../planner/domain";

type Schemas = components["schemas"];
export type AiSettings = Schemas["AiSettings"];
export type AiProvider = Schemas["AiSettingsUpdate"]["provider"];
export type AiSettingsUpdate = Schemas["AiSettingsUpdate"];
export type AiModelsRequest = Schemas["AiModelsRequest"];
export type AiModel = Schemas["AiModel"];
export type AiTurn = Schemas["AiHistoryItem"];
export type AiOperation = Schemas["AiOperation"];
export type AiProposal = Schemas["AiProposal"];
/** The schema types `plan` loosely; the client always sends a valid plan. */
export type AiProposeRequest = Omit<Schemas["AiProposeRequest"], "plan"> & {
  plan: Plan;
};
export const anthropicModels = [
  "claude-sonnet-5-5",
  "claude-opus-5-5",
  "claude-haiku-5-5",
] as const;

export type AiErrorCode =
  | "ai_not_configured"
  | "provider_auth"
  | "invalid_base_url"
  | "provider_quota"
  | "provider_timeout"
  | "provider_error"
  | "ai_unavailable"
  | "unauthenticated"
  | "owner"
  | "invalid"
  | "limited"
  | "network"
  | "unknown";
const known = new Set<string>([
  "ai_not_configured",
  "provider_auth",
  "invalid_base_url",
  "provider_quota",
  "provider_timeout",
  "provider_error",
  "ai_unavailable",
]);
export class AiError extends Error {
  constructor(
    readonly code: AiErrorCode,
    readonly status = 0,
  ) {
    super(`AI request failed: ${code}`);
  }
}
async function failure(response: Response): Promise<AiError> {
  let detail: unknown;
  try {
    detail = ((await response.json()) as { detail?: unknown }).detail;
  } catch {
    detail = undefined;
  }
  if (typeof detail === "string" && known.has(detail))
    return new AiError(detail as AiErrorCode, response.status);
  const byStatus: Record<number, AiErrorCode> = {
    401: "unauthenticated",
    409: "owner",
    422: "invalid",
    429: "limited",
    502: "provider_error",
    503: "ai_unavailable",
  };
  return new AiError(byStatus[response.status] ?? "unknown", response.status);
}
const settingsTimeout = 30_000;
/** Proposals wait for a model; the backend allows up to about 90 seconds. */
export const proposeTimeout = 100_000;
async function call(
  owner: string,
  method: "GET" | "PUT" | "DELETE" | "POST",
  path: string,
  body: unknown,
  timeout: number,
  signal?: AbortSignal,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(
      new Request(`${window.location.origin}/api/v1/account/ai${path}`, {
        method,
        credentials: "same-origin",
        headers: {
          "X-Unifr-Account": owner,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.any([
          ...(signal ? [signal] : []),
          AbortSignal.timeout(timeout),
        ]),
      }),
    );
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new AiError(
      error instanceof DOMException && error.name === "TimeoutError"
        ? "provider_timeout"
        : "network",
    );
  }
  if (!response.ok) throw await failure(response);
  return response;
}
export async function getAiSettings(owner: string): Promise<AiSettings> {
  return (
    await call(owner, "GET", "/settings", undefined, settingsTimeout)
  ).json();
}
export async function saveAiSettings(
  owner: string,
  body: AiSettingsUpdate,
): Promise<AiSettings> {
  return (await call(owner, "PUT", "/settings", body, settingsTimeout)).json();
}
export async function fetchAiModels(
  owner: string,
  body: AiModelsRequest,
): Promise<AiModel[]> {
  const value = (await (
    await call(owner, "POST", "/models", body, settingsTimeout)
  ).json()) as Schemas["AiModels"];
  return value.models;
}
export async function removeAiSettings(owner: string): Promise<void> {
  await call(owner, "DELETE", "/settings", undefined, settingsTimeout);
}
export async function requestProposal(
  owner: string,
  body: AiProposeRequest,
  signal?: AbortSignal,
): Promise<AiProposal> {
  return (
    await call(owner, "POST", "/propose", body, proposeTimeout, signal)
  ).json();
}
