import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { Button, StatusNotice } from "../components";
import type { Language } from "../i18n";
import { useAccount } from "../accounts/AccountProvider";
import { usePlans } from "../planner/context";
import { planningSemester, type Plan } from "../planner/domain";
import {
  AiError,
  getAiSettings,
  requestProposal,
  type AiOperation,
  type AiProposal,
  type AiSettings,
  type AiTurn,
} from "./api";
import { impactState, requirementsSummary, type ImpactState } from "./impact";
import {
  applyProposal,
  codeKey,
  operationIssues,
  planHash,
  type CourseSource,
} from "./proposal";
import { assistantMessages } from "./messages";
import "./assistant.css";

type Result = {
  proposal: AiProposal;
  base: string;
  plan: Plan;
  semester: string;
  sources: Record<string, CourseSource | undefined>;
};
const maxHistory = 10;
const clip = (text: string) => text.slice(0, 8000);
function describe(proposal: AiProposal): string {
  return clip(
    [
      proposal.summary,
      ...proposal.operations.map(
        (op) =>
          `${op.op} ${op.code}${op.replaces ? ` (replaces ${op.replaces})` : ""}${
            op.semester ? ` → ${op.semester}` : ""
          }: ${op.rationale}`,
      ),
    ].join("\n"),
  );
}
async function loadSources(
  operations: AiOperation[],
  signal: AbortSignal,
): Promise<Record<string, CourseSource | undefined>> {
  const codes = [
    ...new Set(
      operations
        .filter((op) => op.op === "add" || op.op === "swap")
        .map((op) => op.code),
    ),
  ];
  if (!codes.length) return {};
  const status = await api.GET("/api/v1/status/catalogue", { signal });
  const snapshotId = status.data?.snapshot_id ?? "unknown";
  const developmentFixture = !!status.data?.development_fixture;
  const entries = await Promise.all(
    codes.map(async (code) => {
      try {
        const result = await api.GET(
          "/api/v1/catalogue/courses/{course_code}",
          {
            params: { path: { course_code: code } },
            signal,
          },
        );
        return [
          codeKey(code),
          result.data
            ? {
                offerings: result.data.offerings,
                snapshotId,
                developmentFixture,
              }
            : undefined,
        ] as const;
      } catch {
        return [codeKey(code), undefined] as const;
      }
    }),
  );
  return Object.fromEntries(entries);
}
function Figure({
  label,
  before,
  after,
}: {
  label: string;
  before: number | null;
  after: number | null;
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {before ?? "?"} → {after ?? "?"}
      </dd>
    </div>
  );
}

export default function Assistant({ language }: { language: Language }) {
  const t = assistantMessages[language];
  const { identity, checking } = useAccount();
  const owner = identity?.accountId ?? null;
  const { plan, ready, busy, commit } = usePlans();
  const [settings, setSettings] = useState<AiSettings | null | "error">(null);
  const [params] = useSearchParams();
  const [semester, setSemester] = useState<string>(
    () => params.get("semester") ?? "",
  );
  const [goal, setGoal] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [history, setHistory] = useState<AiTurn[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [selected, setSelected] = useState<boolean[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<
    "applied" | "stale" | "applyFailed" | null
  >(null);
  const request = useRef<AbortController | null>(null);
  const summaryHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    setSettings(null);
    if (!owner) return;
    let active = true;
    void getAiSettings(owner)
      .then((value) => {
        if (active) setSettings(value);
      })
      .catch(() => {
        if (active) setSettings("error");
      });
    return () => {
      active = false;
    };
  }, [owner]);
  useEffect(() => () => request.current?.abort(), []);
  const term =
    plan && plan.semesters.includes(semester)
      ? semester
      : plan
        ? planningSemester(plan)
        : "";
  async function ask(text: string, turns: AiTurn[]) {
    if (!plan || !owner || !text.trim()) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const base = planHash(plan),
      snapshot = plan;
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const proposal = await requestProposal(
        owner,
        {
          plan: snapshot,
          semester: term,
          goal: text.trim().slice(0, 2000),
          language,
          requirements: requirementsSummary(snapshot, language),
          history: turns.slice(-maxHistory),
        },
        controller.signal,
      );
      const sources = await loadSources(proposal.operations, controller.signal);
      if (controller.signal.aborted) return;
      const issues = operationIssues(snapshot, proposal.operations, sources);
      setResult({ proposal, base, plan: snapshot, semester: term, sources });
      setSelected(issues.map((issue) => issue === null));
      setHistory(
        [
          ...turns,
          { role: "user" as const, content: clip(text.trim()) },
          { role: "assistant" as const, content: describe(proposal) },
        ].slice(-maxHistory),
      );
      setFollowUp("");
      requestAnimationFrame(() => summaryHeading.current?.focus());
    } catch (failure) {
      if (controller.signal.aborted) return;
      setError(t.errors[failure instanceof AiError ? failure.code : "unknown"]);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(false);
      }
    }
  }
  const issues = useMemo(
    () =>
      result
        ? operationIssues(
            result.plan,
            result.proposal.operations,
            result.sources,
          )
        : [],
    [result],
  );
  const chosen = useMemo(
    () =>
      result ? result.proposal.operations.filter((_, i) => selected[i]) : [],
    [result, selected],
  );
  const impact = useMemo(():
    | { before: ImpactState; after: ImpactState }
    | "error"
    | null => {
    if (!result) return null;
    try {
      const after = applyProposal(result.plan, chosen, result.sources, {
        newId: () => crypto.randomUUID(),
      });
      return { before: impactState(result.plan), after: impactState(after) };
    } catch {
      return "error";
    }
  }, [result, chosen]);
  const stale = !!result && !!plan && planHash(plan) !== result.base;
  async function apply() {
    if (!result || !plan) return;
    if (planHash(plan) !== result.base) {
      setNotice("stale");
      return;
    }
    let after: Plan;
    try {
      after = applyProposal(plan, chosen, result.sources, {
        base: result.base,
      });
    } catch {
      setNotice("applyFailed");
      return;
    }
    const ok = await commit(after, `ai:${result.proposal.id}`);
    setNotice(ok ? "applied" : "applyFailed");
    if (ok) setResult(null);
  }

  const header = (
    <>
      <p className="eyebrow">{t.eyebrow}</p>
      <h1>{t.title}</h1>
      <p className="intro">{t.intro}</p>
    </>
  );
  if (!identity)
    return (
      <section className="page assistant-page" aria-busy={checking}>
        {header}
        {!checking && (
          <StatusNotice>
            <p>{t.signIn}</p>
            <Link className="button primary" to="/settings">
              {t.toSettings}
            </Link>
          </StatusNotice>
        )}
      </section>
    );
  if (settings === null)
    return (
      <section className="page assistant-page" aria-busy="true">
        {header}
        <p role="status">{t.loadingSettings}</p>
      </section>
    );
  if (settings === "error" || !settings.available || !settings.configured)
    return (
      <section className="page assistant-page">
        {header}
        <StatusNotice>
          <p>
            {settings === "error"
              ? t.errors.network
              : !settings.available
                ? t.unavailableServer
                : t.setup}
          </p>
          {settings !== "error" && settings.available && (
            <Link className="button primary" to="/settings">
              {t.toSettings}
            </Link>
          )}
        </StatusNotice>
      </section>
    );
  if (!plan)
    return (
      <section className="page assistant-page">
        {header}
        <StatusNotice>
          <p>{ready ? t.noPlan : t.loadingSettings}</p>
        </StatusNotice>
      </section>
    );
  const opLine = (op: AiOperation) =>
    `${t.ops[op.op]} ${op.code}${
      op.replaces ? ` (${t.replaces} ${op.replaces})` : ""
    }${op.semester && op.op !== "remove" ? ` ${t.to} ${op.semester}` : ""}`;
  return (
    <section className="page assistant-page" aria-busy={pending}>
      {header}
      <form
        className="assistant-form"
        onSubmit={(event) => {
          event.preventDefault();
          setHistory([]);
          void ask(goal, []);
        }}
      >
        <label>
          {t.semester}
          <select
            value={term}
            disabled={pending}
            onChange={(e) => setSemester(e.target.value)}
          >
            {plan.semesters.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.goal}
          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder={t.goalPlaceholder}
            maxLength={2000}
            rows={3}
            required
            disabled={pending}
          />
        </label>
        <div className="actions">
          <Button
            type="submit"
            className="primary"
            disabled={pending || !goal.trim()}
          >
            {t.ask}
          </Button>
          {pending && (
            <Button onClick={() => request.current?.abort()}>{t.cancel}</Button>
          )}
        </div>
      </form>
      <div aria-live="polite" className="assistant-live">
        {pending && <p className="notice">{t.asking}</p>}
        {notice && notice !== "stale" && <p className="notice">{t[notice]}</p>}
      </div>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      {result && (
        <section
          className="assistant-result"
          aria-labelledby="assistant-summary"
        >
          <h2 id="assistant-summary" tabIndex={-1} ref={summaryHeading}>
            {t.summary} · {result.semester}
          </h2>
          <p className="assistant-summary">{result.proposal.summary}</p>
          <p className="assistant-model">
            {t.modelUsed}: {result.proposal.model}
          </p>
          {result.proposal.warnings.length > 0 && (
            <>
              <h3>{t.warnings}</h3>
              <ul className="suggestion-warnings">
                {result.proposal.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </>
          )}
          <h3>{t.operations}</h3>
          {result.proposal.operations.length ? (
            <ul className="assistant-operations">
              {result.proposal.operations.map((op, index) => {
                const issue = issues[index];
                return (
                  <li key={`${index}-${op.op}-${op.code}`}>
                    <label>
                      <input
                        type="checkbox"
                        checked={!!selected[index]}
                        disabled={issue !== null}
                        onChange={(e) =>
                          setSelected((old) =>
                            old.map((v, i) =>
                              i === index ? e.target.checked : v,
                            ),
                          )
                        }
                      />
                      <strong>{opLine(op)}</strong>
                    </label>
                    <p>{op.rationale}</p>
                    {issue && <p className="assistant-issue">{t[issue]}</p>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p>{t.noOperations}</p>
          )}
          <h3>{t.impact}</h3>
          {impact === "error" || !impact ? (
            <p>{t.impactUnknown}</p>
          ) : (
            <dl className="suggestion-conflicts assistant-impact">
              <Figure
                label={t.remainingCredits}
                before={impact.before.remaining}
                after={impact.after.remaining}
              />
              <Figure
                label={t.missingRequirements}
                before={impact.before.openRequirements}
                after={impact.after.openRequirements}
              />
              {(["hard", "travel", "unavailable"] as const).map((kind) => (
                <Figure
                  key={kind}
                  label={`${t.conflicts}: ${t[kind]}`}
                  before={impact.before[kind]}
                  after={impact.after[kind]}
                />
              ))}
            </dl>
          )}
          {(stale || notice === "stale") && (
            <div role="alert" className="notice">
              <p>{t.stale}</p>
              <Button
                disabled={pending}
                onClick={() => {
                  const last = [...history]
                    .reverse()
                    .find((turn) => turn.role === "user");
                  void ask(last?.content ?? goal, history.slice(0, -2));
                }}
              >
                {t.rerun}
              </Button>
            </div>
          )}
          <Button
            className="primary"
            disabled={
              busy || pending || stale || !chosen.length || impact === "error"
            }
            onClick={() => void apply()}
          >
            {t.apply}
          </Button>
          <form
            className="assistant-form"
            onSubmit={(event) => {
              event.preventDefault();
              void ask(followUp, history);
            }}
          >
            <label>
              {t.followUp}
              <textarea
                value={followUp}
                onChange={(e) => setFollowUp(e.target.value)}
                placeholder={t.followUpPlaceholder}
                maxLength={2000}
                rows={2}
                disabled={pending}
              />
            </label>
            <Button type="submit" disabled={pending || !followUp.trim()}>
              {t.send}
            </Button>
          </form>
        </section>
      )}
      <Link className="text-link" to="/plan">
        {t.back}
      </Link>
    </section>
  );
}
