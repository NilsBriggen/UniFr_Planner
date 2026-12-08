import { useCallback, useEffect, useRef, useState } from "react";
import type { components } from "../api/schema";
import type { Language } from "../i18n";
import { Button } from "../components";
import { usePlans } from "../planner/context";
import { parsePlan, type Plan } from "../planner/domain";
import { useAccount } from "./AccountProvider";
import {
  AccountFailure as Failure,
  accountClient as client,
  required,
} from "./session";
import {
  forgetLinks,
  loadLinks,
  planFingerprint,
  rememberLinks,
  type PlanLinks,
} from "./links";
import AiSettings from "./AiSettings";
import { accountMessages } from "./messages";
import "./accounts.css";

type Cloud = components["schemas"]["SavedPlan"];

export default function Accounts({ language }: { language: Language }) {
  const t = accountMessages[language],
    local = usePlans();
  const account = useAccount();
  const { identity, applyIdentity, identityChanged, clearIdentityChanged } =
    account;
  const identityRef = useRef(identity);
  identityRef.current = identity;
  const username = identity?.username ?? null;
  const [cloud, setCloud] = useState<Cloud[]>([]);
  const [links, setLinks] = useState<PlanLinks>({});
  const [unreadableIds, setUnreadableIds] = useState<string[]>([]);
  const [mode, setMode] = useState<"login" | "register" | "recover">("login");
  const [recovery, setRecovery] = useState("");
  const [notice, setNotice] = useState<
    | "error"
    | "limited"
    | "done"
    | "conflict"
    | "copied"
    | "importing"
    | "identityChanged"
    | null
  >(null);
  const [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(false);
  const checking = account.checking || loading;
  const lock = useRef(false);
  const loadPlans = useCallback(async (owner: string) => {
    const result = required(await client(owner).GET("/api/v1/account/plans"));
    const valid: Cloud[] = [],
      unreadable = [...(result.unreadableIds ?? [])];
    for (const plan of result.plans) {
      try {
        parsePlan(JSON.stringify(plan.snapshot));
        valid.push(plan);
      } catch {
        unreadable.push(plan.id);
      }
    }
    const saved = await loadLinks(owner);
    if (identityRef.current?.accountId === owner) {
      setCloud(valid);
      setLinks(saved);
      setUnreadableIds([...new Set(unreadable)]);
    }
  }, []);
  const accountId = identity?.accountId ?? null;
  // A different account (sign-in, sign-out, or a cookie swapped in another
  // tab) must never keep showing the previous account's plans or secrets.
  useEffect(() => {
    setCloud([]);
    setLinks({});
    setUnreadableIds([]);
    setDeleting(false);
    if (!accountId) {
      setRecovery("");
      return;
    }
    let active = true;
    setLoading(true);
    void loadPlans(accountId)
      .catch(() => {
        if (active) setNotice("error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accountId, loadPlans]);
  useEffect(() => {
    if (!identityChanged) return;
    setNotice("identityChanged");
    clearIdentityChanged();
  }, [identityChanged, clearIdentityChanged]);
  async function revalidate(expected: string | null) {
    const same = await account.revalidate(expected);
    if (!same) setNotice("identityChanged");
    return same;
  }
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice(null);
    try {
      if (!(await revalidate(identity?.accountId ?? null))) return;
      await action();
    } catch (error) {
      if (
        error instanceof Failure &&
        (error.status === 409 || error.status === 401)
      ) {
        try {
          if (!(await revalidate(identity?.accountId ?? null))) return;
        } catch {
          /* Keep the action failed if identity cannot be checked. */
        }
      }
      setNotice(
        error instanceof Failure && error.status === 429 ? "limited" : "error",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function refresh() {
    if (identity) await loadPlans(identity.accountId);
  }
  async function link(
    owner: string,
    entries: { local: Plan; id: string; revision: number; clean?: boolean }[],
  ) {
    const saved = await rememberLinks(owner, entries);
    if (identityRef.current?.accountId === owner) setLinks(saved);
  }
  async function authenticate(form: HTMLFormElement) {
    const fields = new FormData(form);
    const body = {
      username: String(fields.get("username")),
      password: String(fields.get("password")),
    };
    const result =
      mode === "recover"
        ? required(
            await client().POST("/api/v1/account/recover", {
              body: {
                ...body,
                recoveryCode: String(fields.get("recoveryCode")),
              },
            }),
          )
        : mode === "register"
          ? required(await client().POST("/api/v1/account/register", { body }))
          : required(await client().POST("/api/v1/account/login", { body }));
    form.reset();
    applyIdentity(result);
    setRecovery("recoveryCode" in result ? String(result.recoveryCode) : "");
    try {
      // Only plans this device never linked to the account become new server
      // copies; signing in again must not duplicate them.
      const linked = await loadLinks(result.accountId);
      const unlinked = local.plans.filter((plan) => !linked[plan.id]);
      if (unlinked.length) {
        const copies = required(
          await client(result.accountId).POST("/api/v1/account/plans/import", {
            body: { plans: unlinked },
          }),
        );
        await link(
          result.accountId,
          copies.plans.map((plan, index) => ({
            local: unlinked[index],
            id: plan.id,
            revision: plan.revision,
          })),
        );
      }
      await loadPlans(result.accountId);
      setNotice("done");
    } catch {
      if (await revalidate(result.accountId)) setNotice("importing");
    }
  }
  async function synchronize() {
    if (!identity || !local.plan) return;
    const plan = local.plan,
      owner = identity.accountId;
    const existing = (await loadLinks(owner))[plan.id];
    if (!existing) {
      const result = required(
        await client(identity.accountId).POST("/api/v1/account/plans/import", {
          body: { plans: [plan] },
        }),
      );
      await link(owner, [
        {
          local: plan,
          id: result.plans[0].id,
          revision: result.plans[0].revision,
        },
      ]);
      setNotice("done");
    } else {
      const result = await client(identity.accountId).PUT(
        "/api/v1/account/plans/{identifier}",
        {
          params: { path: { identifier: existing.id } },
          body: {
            revision: existing.revision,
            snapshot: { ...plan, id: existing.id },
          },
        },
      );
      if (result.response.status === 409) {
        const conflict = result.error;
        if (!conflict || !("conflict" in conflict) || !conflict.conflict)
          throw new Failure(409);
        await link(owner, [
          {
            local: plan,
            id: conflict.conflict.id,
            revision: conflict.conflict.revision,
            clean: false,
          },
        ]);
        setNotice("conflict");
      } else {
        const saved = required(result).plan;
        await link(owner, [
          { local: plan, id: saved.id, revision: saved.revision },
        ]);
        setNotice("done");
      }
    }
    await refresh();
  }
  async function signout() {
    const result = await client(identity?.accountId).POST(
      "/api/v1/account/logout",
    );
    if (!result.response.ok) throw new Failure(result.response.status);
    applyIdentity(null);
  }
  async function exportAccount() {
    const archive = required(
      await client(identity?.accountId).GET("/api/v1/account/export"),
    );
    if (archive.schemaVersion !== 1) throw new Error("Invalid archive");
    archive.plans.forEach((p) => parsePlan(JSON.stringify(p.snapshot)));
    downloadJson(archive, "unifr-account-v1.json");
  }
  function downloadJson(value: unknown, filename: string) {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(value, null, 2)], {
        type: "application/json",
      }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="page account-page" aria-busy={busy || checking}>
      <h1>{t.title}</h1>
      <p>{t.intro}</p>
      <p>{t.local}</p>
      {notice && (
        <p
          role={
            notice === "error" ||
            notice === "limited" ||
            notice === "importing" ||
            notice === "identityChanged"
              ? "alert"
              : "status"
          }
          className="notice"
        >
          {t[notice]}
        </p>
      )}
      {!username ? (
        <>
          <div className="actions" role="group" aria-label={t.title}>
            {(["login", "register", "recover"] as const).map((value) => (
              <Button
                key={value}
                disabled={busy}
                aria-pressed={mode === value}
                onClick={() => {
                  setMode(value);
                  setNotice(null);
                }}
              >
                {t[value]}
              </Button>
            ))}
          </div>
          <form
            key={mode}
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              void run(() => authenticate(form));
            }}
          >
            <p id="account-rules">{t.rules}</p>
            <label>
              {t.username}
              <input
                name="username"
                autoComplete="username"
                pattern="[a-zA-Z0-9_-]{3,32}"
                minLength={3}
                maxLength={32}
                required
                aria-describedby="account-rules"
              />
            </label>
            <label>
              {t.password}
              <input
                name="password"
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={12}
                maxLength={128}
                required
                aria-describedby="account-rules"
              />
            </label>
            {mode === "recover" && (
              <label>
                {t.recovery}
                <input
                  name="recoveryCode"
                  type="password"
                  autoComplete="off"
                  minLength={32}
                  maxLength={128}
                  required
                />
              </label>
            )}
            <Button type="submit" disabled={busy || checking || !local.ready}>
              {t.submit}
            </Button>
          </form>
        </>
      ) : (
        <>
          <p>
            {t.signed} <strong>{username}</strong>
          </p>
          {local.plan &&
            links[local.plan.id] &&
            links[local.plan.id].synced !== planFingerprint(local.plan) && (
              <p className="account-badge" role="status">
                {t.unsynced}
              </p>
            )}
          {recovery && (
            <div className="notice account-recovery" role="status">
              <h2>{t.recovery}</h2>
              <p>{t.once}</p>
              <code>{recovery}</code>
              <Button
                disabled={busy || checking}
                onClick={() => void run(async () => setRecovery(""))}
              >
                {t.saved}
              </Button>
            </div>
          )}
          <div className="actions">
            <Button
              disabled={busy || !local.plan || !local.ready}
              onClick={() => void run(synchronize)}
            >
              {t.sync}
            </Button>
            <Button disabled={busy} onClick={() => void run(refresh)}>
              {t.refresh}
            </Button>
            <Button disabled={busy} onClick={() => void run(exportAccount)}>
              {t.exported}
            </Button>
            <Button disabled={busy} onClick={() => void run(signout)}>
              {t.logout}
            </Button>
          </div>
          <AiSettings language={language} />
          <h2>{t.cloud}</h2>
          {unreadableIds.length > 0 && (
            <div role="alert" className="notice account-recovery">
              <p>{t.unreadable}</p>
              <ul>
                {unreadableIds.map((id) => (
                  <li key={id}>
                    <code>{id}</code>{" "}
                    <Button
                      disabled={busy || checking}
                      onClick={() =>
                        void run(async () => {
                          const data = required(
                            await client(identity?.accountId).GET(
                              "/api/v1/account/plans/{identifier}/recovery",
                              { params: { path: { identifier: id } } },
                            ),
                          );
                          downloadJson(data, "unifr-plan-recovery-v1.json");
                        })
                      }
                    >
                      {t.recoverData}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!cloud.length && <p>{t.empty}</p>}
          <ul className="account-plans">
            {cloud.map((plan) => (
              <li key={plan.id}>
                <h3>{String(plan.snapshot.name)}</h3>
                <p>
                  {t.revision} {plan.revision}
                  {plan.conflictOf ? ` · ${t.conflictLabel}` : ""}
                </p>
                <Button
                  disabled={busy || local.busy}
                  onClick={() =>
                    void run(async () => {
                      const snapshot = parsePlan(
                        JSON.stringify({
                          ...plan.snapshot,
                          id: crypto.randomUUID(),
                        }),
                      );
                      if (!(await local.save(snapshot)))
                        throw new Error("Local save failed");
                      await link(identity!.accountId, [
                        {
                          local: snapshot,
                          id: plan.id,
                          revision: plan.revision,
                        },
                      ]);
                      setNotice("copied");
                    })
                  }
                >
                  {t.download}
                </Button>
              </li>
            ))}
          </ul>
          {!deleting ? (
            <Button
              disabled={busy || checking}
              onClick={() => void run(async () => setDeleting(true))}
            >
              {t.remove}
            </Button>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const password = String(new FormData(form).get("password"));
                void run(async () => {
                  const result = await client(identity?.accountId).DELETE(
                    "/api/v1/account",
                    {
                      body: { password },
                    },
                  );
                  if (!result.response.ok)
                    throw new Failure(result.response.status);
                  form.reset();
                  const owner = identity?.accountId;
                  applyIdentity(null);
                  if (owner) await forgetLinks(owner);
                });
              }}
            >
              <p>{t.deleteHint}</p>
              <label>
                {t.password}
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  minLength={12}
                  maxLength={128}
                  required
                />
              </label>
              <Button type="submit" disabled={busy}>
                {t.confirm}
              </Button>
              <Button disabled={busy} onClick={() => setDeleting(false)}>
                {t.cancel}
              </Button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
