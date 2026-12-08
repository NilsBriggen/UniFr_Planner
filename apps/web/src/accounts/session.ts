import createClient from "openapi-fetch";
import type { components, paths } from "../api/schema";

export type Identity = Pick<
  components["schemas"]["Identity"],
  "accountId" | "username"
>;
export class AccountFailure extends Error {
  constructor(readonly status: number) {
    super("Account action failed");
  }
}
export function required<T>(result: { data?: T; response: Response }): T {
  if (!result.response.ok || result.data === undefined)
    throw new AccountFailure(result.response.status);
  return result.data;
}
/** Every mutation carries the expected owner so a cookie swapped in another
 * tab cannot receive changes meant for the previously displayed account. */
export const accountClient = (owner?: string | null) =>
  createClient<paths>({
    baseUrl: window.location.origin,
    fetch: (request) => fetch(request),
    headers: owner ? { "X-Unifr-Account": owner } : undefined,
  });
