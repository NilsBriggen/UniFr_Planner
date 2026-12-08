"""Durable Zurich schedules, restricted operational facts and redacted JSON events."""

from collections.abc import Callable
from datetime import datetime, timedelta, timezone
import hashlib
import json
import sys
import time
from typing import Any
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.parse import urlsplit
from uuid import uuid4
from zoneinfo import ZoneInfo

from sqlalchemy import Column, Engine, JSON, String, Table, insert, select, text, update

from .database import metadata

runs = Table(
    "operations_run",
    metadata,
    Column("id", String(64), primary_key=True),
    Column("job", String(32), nullable=False),
    Column("due_at", String(40), nullable=False),
    Column("started_at", String(40), nullable=False),
    Column("finished_at", String(40)),
    Column("outcome", String(32), nullable=False),
    Column("details", JSON, nullable=False),
)
state = Table(
    "operations_state",
    metadata,
    Column("key", String(64), primary_key=True),
    Column("value", JSON, nullable=False),
)


# Regular catalogue import. 05:00 coincided with UniFr re-indexing (overlapping listing pages).
CATALOGUE_HOUR = 9
# Document review: transient failures retry a bounded number of times, then wait a week.
DOCUMENT_MAX_RETRIES = 2


def event(kind: str, **fields: Any) -> None:
    print(json.dumps({"event": kind, **fields}, separators=(",", ":")), file=sys.stderr, flush=True)


def next_due(job: str, now: datetime) -> datetime:
    local = now.astimezone(ZoneInfo("Europe/Zurich"))
    candidate = local.replace(
        hour=CATALOGUE_HOUR if job == "catalogue" else 4,
        minute=0 if job == "catalogue" else 30,
        second=0,
        microsecond=0,
    )
    if candidate <= local:
        candidate += timedelta(days=1)
    if job == "documents":
        candidate += timedelta(days=(0 - candidate.weekday()) % 7)
    return candidate.astimezone(timezone.utc)


def put_state(engine: Engine, key: str, value: Any) -> None:
    with engine.begin() as connection:
        if connection.execute(select(state.c.key).where(state.c.key == key)).first():
            connection.execute(update(state).where(state.c.key == key).values(value=value))
        else:
            connection.execute(insert(state).values(key=key, value=value))


def tick(
    engine: Engine,
    now: datetime,
    execute: Callable[[str], dict[str, Any]],
    *,
    allow_sqlite: bool = False,
) -> None:
    """One coordinator owns a tick; importer additionally acquires its existing lock."""
    if engine.dialect.name != "postgresql" and not allow_sqlite:
        raise ValueError("Scheduler requires PostgreSQL locking")
    anchor = time.monotonic()

    def current_time() -> datetime:
        return now + timedelta(seconds=max(0, int(time.monotonic() - anchor)))

    with engine.connect() as lock:
        postgres = engine.dialect.name == "postgresql"
        if postgres:
            acquired = lock.scalar(text("SELECT pg_try_advisory_lock(854712092)"))
            lock.commit()
            if not acquired:
                raise RuntimeError("Scheduler already active")
        try:
            # A crashed process cannot leave its run looking successful forever.
            with engine.begin() as connection:
                connection.execute(
                    update(runs)
                    .where(runs.c.outcome == "running")
                    .values(
                        outcome="failure",
                        finished_at=now.isoformat(),
                        details={"reason": "interrupted"},
                    )
                )
            for job in ("catalogue", "documents"):
                started_at = current_time()
                key = f"next:{job}"
                with engine.connect() as connection:
                    due = connection.scalar(select(state.c.value).where(state.c.key == key))
                if due is None:
                    due = (
                        started_at if job == "catalogue" else next_due(job, started_at)
                    ).isoformat()
                    put_state(engine, key, due)
                if started_at < datetime.fromisoformat(due):
                    continue
                identifier = str(uuid4())
                with engine.begin() as connection:
                    connection.execute(
                        insert(runs).values(
                            id=identifier,
                            job=job,
                            due_at=due,
                            started_at=started_at.isoformat(),
                            outcome="running",
                            details={},
                        )
                    )
                event("job_started", job=job, job_id=identifier, due_at=due)
                try:
                    details = execute(job)
                    outcome = details.get("outcome", "failure")
                    if outcome not in ("success", "rejected", "failure"):
                        outcome = "failure"
                except Exception as error:
                    outcome, details = "failure", {"reason": type(error).__name__}
                finished = current_time()
                with engine.begin() as connection:
                    connection.execute(
                        update(runs)
                        .where(runs.c.id == identifier)
                        .values(
                            outcome=outcome,
                            details=details,
                            finished_at=finished.isoformat(),
                        )
                    )
                retry_key = f"failures:{job}"
                with engine.connect() as connection:
                    failures = (
                        connection.scalar(select(state.c.value).where(state.c.key == retry_key))
                        or 0
                    )
                # changed_review_required (documents "rejected") needs a human, never a retry.
                retry = outcome == "failure" or (job == "catalogue" and outcome == "rejected")
                if job == "documents" and (
                    int(failures) >= DOCUMENT_MAX_RETRIES
                    or any(
                        isinstance(item, dict) and item.get("status") == "changed_review_required"
                        for item in details.get("documents", [])
                    )
                ):
                    retry = False
                failures = min(int(failures) + 1, 3) if retry else 0
                put_state(engine, retry_key, failures)
                due_at = next_due(job, finished)
                if retry:
                    due_at = min(due_at, finished + timedelta(minutes=(15, 60, 240)[failures - 1]))
                put_state(engine, key, due_at.isoformat())
                event("job_finished", job=job, job_id=identifier, outcome=outcome)
        finally:
            if postgres:
                lock.execute(text("SELECT pg_advisory_unlock(854712092)"))
                lock.commit()


def catalogue_job(backup: Callable[[], object], synchronize: Callable[[], Any]) -> dict[str, Any]:
    backup()
    report = synchronize()
    return {
        "outcome": "success" if report.published else "rejected",
        "snapshot_id": report.snapshot_id,
        "import_outcome": report.outcome,
    }


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(
        self, req: Any, fp: Any, code: int, msg: str, headers: Any, newurl: str
    ) -> None:
        return None


def fetch_document(url: str) -> bytes:
    if urlsplit(url).scheme != "https":
        raise ValueError("Document sources require HTTPS")
    with build_opener(NoRedirect()).open(url, timeout=30) as response:
        data = response.read(20_000_001)
        if len(data) > 20_000_000 or not data:
            raise ValueError("Invalid document size")
        return bytes(data)


def check_documents(
    documents: list[dict[str, str]], fetch: Callable[[str], bytes] = fetch_document
) -> dict[str, Any]:
    results = []
    for document in documents:
        try:
            digest = hashlib.sha256(fetch(document["url"])).hexdigest()
            status = "unchanged" if digest == document["sha256"] else "changed_review_required"
            results.append({"id": document["id"], "status": status, "sha256": digest})
        except Exception as error:
            results.append(
                {
                    "id": document.get("id", "unknown"),
                    "status": "failure",
                    "reason": type(error).__name__,
                }
            )
    # A detected change outranks unavailable documents so it keeps the weekly cadence.
    outcome = (
        "failure"
        if not results
        else "rejected"
        if any(r["status"] == "changed_review_required" for r in results)
        else "failure"
        if any(r["status"] == "failure" for r in results)
        else "success"
    )
    return {"outcome": outcome, "documents": results}


def assess_monitor(
    *,
    free_bytes: int,
    database_bytes: int,
    database_limit: int,
    latest_backup: datetime | None,
    now: datetime | None = None,
    minimum_free: int = 1_073_741_824,
) -> dict[str, Any]:
    now = now or datetime.now(timezone.utc)
    alerts = []
    if free_bytes < minimum_free:
        alerts.append("disk_low")
    if database_bytes > database_limit:
        alerts.append("database_large")
    if latest_backup is None or now - latest_backup > timedelta(hours=26):
        alerts.append("backup_missing_or_stale")
    return {
        "outcome": "failure" if alerts else "success",
        "alerts": alerts,
        "free_bytes": free_bytes,
        "database_bytes": database_bytes,
        "checked_at": now.isoformat(),
    }


def alert_text(payload: dict[str, Any]) -> tuple[str, str]:
    """Readable title and body so ntfy-style hooks show a notification, not raw JSON."""
    kind = str(payload.get("event", "alert"))
    title = f"UniFr Planner: {kind}"
    lines = [f"{key}: {value}" for key, value in payload.items() if key != "event"]
    if isinstance(payload.get("alerts"), list):
        lines = [
            f"alerts: {', '.join(map(str, payload['alerts']))}",
            *[line for line in lines if not line.startswith("alerts:")],
        ]
    return title, "\n".join(lines) or kind


def send_alert(url: str, payload: dict[str, Any]) -> str:
    """POST an alert.

    ntfy-style hooks (hostname contains ``ntfy``, or ``?format=text``) get a plain-text
    body plus ``Title`` header, e.g. ``https://ntfy.briggen.dev/<topic>``. Any other URL
    receives the JSON payload (``?format=json`` forces that for an ntfy host).
    """
    if not url:
        return "disabled"
    parsed = urlsplit(url)
    if parsed.scheme != "https" and not (
        parsed.scheme == "http" and parsed.hostname in ("127.0.0.1", "localhost")
    ):
        raise ValueError("Alert hook requires HTTPS or local loopback")
    flags = parsed.query.split("&") if parsed.query else []
    plain = "format=text" in flags or (
        "ntfy" in (parsed.hostname or "") and "format=json" not in flags
    )
    if "format=text" in flags or "format=json" in flags:
        url = parsed._replace(
            query="&".join(q for q in flags if q not in ("format=text", "format=json"))
        ).geturl()
    if plain:
        title, body = alert_text(payload)
        request = Request(
            url,
            data=body.encode(),
            headers={
                "Content-Type": "text/plain; charset=utf-8",
                "Title": title,
                "Priority": "high",
                "Tags": "warning",
            },
            method="POST",
        )
    else:
        request = Request(
            url,
            data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
    try:
        with build_opener(NoRedirect()).open(request, timeout=10) as response:
            return "delivered" if 200 <= response.status < 300 else "failed"
    except Exception:
        event("alert_delivery_failed")
        return "failed"
