import { PlanStore } from "../planner/storage";
import type { Plan } from "../planner/domain";

/** Local plan id → server copy, persisted per account in IndexedDB so a new
 * tab or a later sign-in does not upload the same local plan twice. */
export type PlanLink = { id: string; revision: number; synced?: string };
export type PlanLinks = Record<string, PlanLink>;

const key = (accountId: string) => `sync.${accountId}`;
const store = () => new PlanStore(indexedDB);
export const planFingerprint = (plan: Plan) => JSON.stringify(plan);

function valid(value: unknown): PlanLinks {
  if (!value || typeof value !== "object") return {};
  const links: PlanLinks = {};
  for (const [localId, link] of Object.entries(value)) {
    if (
      link &&
      typeof link === "object" &&
      typeof link.id === "string" &&
      typeof link.revision === "number"
    )
      links[localId] = {
        id: link.id,
        revision: link.revision,
        ...(typeof link.synced === "string" ? { synced: link.synced } : {}),
      };
  }
  return links;
}
export async function loadLinks(accountId: string): Promise<PlanLinks> {
  try {
    return valid(await store().preference(key(accountId)));
  } catch {
    return {};
  }
}
export async function rememberLinks(
  accountId: string,
  entries: { local: Plan; id: string; revision: number; clean?: boolean }[],
): Promise<PlanLinks> {
  const links = await loadLinks(accountId);
  for (const { local, id, revision, clean = true } of entries)
    links[local.id] = {
      id,
      revision,
      ...(clean ? { synced: planFingerprint(local) } : {}),
    };
  try {
    await store().setPreference(key(accountId), links);
  } catch {
    /* Without storage, the next sync safely makes a new server copy. */
  }
  return links;
}
export async function forgetLinks(accountId: string): Promise<void> {
  try {
    await store().setPreference(key(accountId), undefined);
  } catch {
    /* Optional metadata. */
  }
}
