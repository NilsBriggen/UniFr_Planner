"""Bounded tool-using planning agent; the model can only read the catalogue and propose.

Every proposed operation is revalidated server-side against the submitted plan and the
published catalogue. Prompts, tool traffic and responses are never logged.
"""

from __future__ import annotations

import json
import time
from typing import Any, Literal

from pydantic import BaseModel, ValidationError

from .ai_providers import Message, Provider, ProviderError, Tool, ToolCall, Turn
from .catalogue_projection import canonical_code
from .catalogue_read import CatalogueFilters, CatalogueReadService, CourseDetail

MAX_ROUNDS = 12
DEADLINE_SECONDS = 300.0
MAX_TOOL_RESULT_CHARS = 12_000
MAX_REQUIREMENTS_CHARS = 30_000
MAX_OPERATIONS = 20
LANGUAGES = {"de": "German", "fr": "French", "en": "English"}


class ProposedOperation(BaseModel):
    op: Literal["add", "remove", "move", "swap"]
    code: str
    semester: str | None
    replaces: str | None
    rationale: str


class AgentResult(BaseModel):
    summary: str
    operations: list[ProposedOperation]
    warnings: list[str]


SYSTEM_PROMPT = """You are the planning assistant of UniFr Planner, a study planner for \
students of the University of Fribourg (Switzerland).

Your job: propose changes to the course composition of ONE target semester of the \
student's plan so that it better fits their goal and degree requirements.

Rules:
- You are read-only. You cannot change the plan; you can only call propose_changes once \
with a proposal the student will review and apply or reject.
- Propose changes for the target semester only. "add", "move" and "swap" must use the \
target semester; "remove" uses semester null.
- Never remove, move or replace courses that are pinned or completed.
- Strongly prefer courses that are offered in the target term (check with the tools). \
Courses not offered in the target term will be rejected.
- Use the catalogue tools to verify course codes; never invent codes.
- Respect the degree requirements summary and the student's ECTS target when given.
- Write the summary and every rationale in {language}, concise (one or two sentences \
per rationale).
- Finish by calling propose_changes. An empty operations list is fine if no change \
helps; explain why in the summary.
"""


def _schema(properties: dict[str, Any], required: list[str]) -> dict[str, Any]:
    return {
        "type": "object",
        "properties": properties,
        "required": required,
        "additionalProperties": False,
    }


TOOLS = [
    Tool(
        "search_courses",
        "Search the published course catalogue. All filters optional; returns up to 25 "
        "courses with their offerings (terms, ECTS, languages, level, schedule).",
        _schema(
            {
                "q": {"type": "string", "description": "Text in code, title or lecturer"},
                "term": {"type": "string", "description": "e.g. SS-2027"},
                "faculty": {"type": "string"},
                "language": {"type": "string", "description": "two-letter code, e.g. de"},
                "level": {"type": "string", "description": "e.g. Bachelor"},
                "ects_min": {"type": "number"},
                "ects_max": {"type": "number"},
                "available_day": {
                    "type": "integer",
                    "description": "0=Monday..6=Sunday: only courses meeting on that day",
                },
                "limit": {"type": "integer", "minimum": 1, "maximum": 25},
            },
            [],
        ),
    ),
    Tool(
        "get_course",
        "Full details of one course by exact code.",
        _schema({"code": {"type": "string"}}, ["code"]),
    ),
    Tool(
        "list_terms",
        "List catalogue terms, faculties, languages and levels usable as filters.",
        _schema({}, []),
    ),
    Tool(
        "semester_offerings",
        "Compact list (code, title, ECTS, languages) of courses offered in a term.",
        _schema(
            {
                "term": {"type": "string"},
                "q": {"type": "string"},
                "limit": {"type": "integer", "minimum": 1, "maximum": 50},
            },
            ["term"],
        ),
    ),
    Tool(
        "propose_changes",
        "Terminal: submit the proposal for the target semester. Call exactly once.",
        _schema(
            {
                "summary": {"type": "string"},
                "operations": {
                    "type": "array",
                    "items": _schema(
                        {
                            "op": {"type": "string", "enum": ["add", "remove", "move", "swap"]},
                            "code": {
                                "type": "string",
                                "description": "Course to add/remove/move; for swap the "
                                "course to ADD",
                            },
                            "semester": {"type": ["string", "null"]},
                            "replaces": {
                                "type": ["string", "null"],
                                "description": "swap only: planned course code removed",
                            },
                            "rationale": {"type": "string"},
                        },
                        ["op", "code", "rationale"],
                    ),
                },
            },
            ["summary", "operations"],
        ),
    ),
]


def _clip(value: Any, limit: int) -> str:
    text = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False)
    return text if len(text) <= limit else text[: limit - 20] + " …[truncated]"


def _title(titles: dict[str, str], language: str) -> str:
    return titles.get(language) or titles.get("en") or next(iter(titles.values()), "")


def _course_json(course: CourseDetail, language: str, *, detailed: bool) -> dict[str, Any]:
    offerings = []
    for offering in course.offerings[: 6 if detailed else 3]:
        item: dict[str, Any] = {
            "terms": list(offering.terms),
            "ects": offering.ects,
            "languages": list(offering.languages),
            "levels": list(offering.levels),
            "faculty": offering.faculty_domain,
            "schedule": offering.schedule_summary[:200],
        }
        if detailed:
            item.update(
                lecturer=offering.lecturer[:200],
                assessment=offering.assessment[:400],
                prerequisites=offering.prerequisites[:400],
                equivalents=offering.equivalents[:300],
                programmes=[a.programme[:120] for a in offering.assignments[:8]],
            )
        offerings.append(item)
    return {"code": course.code, "title": _title(course.titles, language), "offerings": offerings}


def _norm(code: str) -> str:
    return canonical_code(code.strip().upper())


class Agent:
    def __init__(
        self,
        provider: Provider,
        catalogue: CatalogueReadService | None,
        *,
        plan: dict[str, Any],
        semester: str,
        goal: str,
        language: str,
        requirements: dict[str, Any] | None,
        history: list[dict[str, str]],
        clock: Any = time.monotonic,
    ) -> None:
        self.provider = provider
        self.catalogue = (
            catalogue if catalogue and catalogue.status.availability == "available" else None
        )
        self.plan = plan
        self.semester = semester
        self.goal = goal
        self.language = language
        self.requirements = requirements
        self.history = history
        self.clock = clock
        self.scenario = next(
            (s for s in plan["scenarios"] if s["id"] == plan["activeScenarioId"]),
            plan["scenarios"][0],
        )
        self._courses: dict[str, CourseDetail | None] = {}

    # ---- context -------------------------------------------------------------------
    def context(self) -> str:
        def course(c: dict[str, Any]) -> dict[str, Any]:
            return {
                "code": c["code"],
                "title": _title(c["titles"], self.language),
                "ects": c.get("ects"),
                "status": c["status"],
                "semester": c.get("semester"),
                "pinned": bool(c.get("pinned")),
            }

        plan = {
            "name": self.plan.get("name"),
            "programme": self.plan.get("programme"),
            "targetEcts": self.plan.get("targetEcts"),
            "degreeSelection": self.plan.get("degreeSelection"),
            "semesters": self.plan["semesters"],
            "planningSemester": self.plan.get("planningSemester"),
            "activeScenario": {
                "name": self.scenario["name"],
                "courses": [course(c) for c in self.scenario["courses"]],
            },
            "otherScenarios": [
                {"name": s["name"], "courseCount": len(s["courses"])}
                for s in self.plan["scenarios"]
                if s is not self.scenario
            ],
        }
        parts = [
            f"Target semester: {self.semester}",
            f"Respond in: {LANGUAGES[self.language]}",
            "Plan (the ACTIVE scenario is the one to change):\n" + _clip(plan, 60_000),
            "Degree requirements summary:\n"
            + (
                _clip(self.requirements, MAX_REQUIREMENTS_CHARS)
                if self.requirements
                else "(none provided)"
            ),
        ]
        if self.history:
            transcript = "\n".join(
                f"{item['role']}: {item['content']}" for item in self.history[-10:]
            )
            parts.append("Earlier conversation:\n" + _clip(transcript, 40_000))
        parts.append("Student's goal:\n" + self.goal)
        return "\n\n".join(parts)

    # ---- tools ---------------------------------------------------------------------
    def course(self, code: str) -> CourseDetail | None:
        key = _norm(code)
        if key not in self._courses:
            found = self.catalogue.course(key) if self.catalogue and key else None
            if found is None and self.catalogue and key != code.strip():
                found = self.catalogue.course(code.strip())
            self._courses[key] = found
        return self._courses[key]

    def run_tool(self, call: ToolCall) -> str:
        if self.catalogue is None:
            return "error: catalogue unavailable"
        args = call.arguments
        try:
            if call.name == "search_courses":
                filters: dict[str, Any] = {
                    key: args[key]
                    for key in ("q", "term", "faculty", "language", "level", "ects_min", "ects_max")
                    if args.get(key) not in (None, "")
                }
                if args.get("available_day") is not None:
                    filters.update(
                        available_day=args["available_day"],
                        available_from="00:00",
                        available_until="23:59",
                    )
                filters["limit"] = max(1, min(int(args.get("limit") or 10), 25))
                page = self.catalogue.course_list(CatalogueFilters(**filters))
                return _clip(
                    {
                        "total": page.total,
                        "courses": [
                            _course_json(c, self.language, detailed=False) for c in page.items
                        ],
                    },
                    MAX_TOOL_RESULT_CHARS,
                )
            if call.name == "get_course":
                found = self.course(str(args.get("code", "")))
                if found is None:
                    return "error: no such course"
                return _clip(_course_json(found, self.language, detailed=True), 8000)
            if call.name == "list_terms":
                terms = self.catalogue.terms()
                return _clip(
                    {
                        "terms": terms.terms,
                        "faculties": terms.faculties,
                        "languages": terms.languages,
                        "levels": terms.levels,
                    },
                    6000,
                )
            if call.name == "semester_offerings":
                page = self.catalogue.course_list(
                    CatalogueFilters(
                        term=str(args.get("term", "")) or None,
                        q=str(args.get("q") or ""),
                        limit=max(1, min(int(args.get("limit") or 30), 50)),
                    )
                )
                rows = [
                    {
                        "code": c.code,
                        "title": _title(c.titles, self.language),
                        "ects": c.offerings[0].ects if c.offerings else None,
                        "languages": list(c.offerings[0].languages) if c.offerings else [],
                    }
                    for c in page.items
                ]
                return _clip({"total": page.total, "courses": rows}, MAX_TOOL_RESULT_CHARS)
        except (ValidationError, ValueError, TypeError):
            return "error: invalid arguments"
        return "error: unknown tool"

    # ---- validation ----------------------------------------------------------------
    def _planned(self, code: str) -> dict[str, Any] | None:
        key = _norm(code)
        return next((c for c in self.scenario["courses"] if _norm(c["code"]) == key), None)

    def _offered(self, code: str) -> CourseDetail | None:
        found = self.course(code)
        if found and any(self.semester in o.terms for o in found.offerings):
            return found
        return None

    def validate(self, raw: Any) -> AgentResult:
        if not isinstance(raw, dict):
            raw = {}
        warnings: list[str] = []
        operations: list[ProposedOperation] = []
        items = raw.get("operations") if isinstance(raw.get("operations"), list) else []
        assert isinstance(items, list)
        if len(items) > MAX_OPERATIONS:
            warnings.append(f"Only the first {MAX_OPERATIONS} operations were kept.")
        seen: set[tuple[str, str]] = set()
        for item in items[:MAX_OPERATIONS]:
            problem, operation = self._check(item)
            if operation is not None:
                key = (operation.op, operation.code)
                if key in seen:
                    continue
                seen.add(key)
                operations.append(operation)
            else:
                warnings.append(problem)
        summary = str(raw.get("summary") or "").strip()[:4000]
        return AgentResult(summary=summary, operations=operations, warnings=warnings)

    def _check(self, item: Any) -> tuple[str, ProposedOperation | None]:
        if not isinstance(item, dict):
            return "Dropped a malformed operation.", None
        op = item.get("op")
        code = str(item.get("code") or "").strip()[:200]
        rationale = str(item.get("rationale") or "").strip()[:1000]
        label = f"{op} {code}".strip()
        if op not in ("add", "remove", "move", "swap") or not code:
            return f"Dropped malformed operation '{label[:100]}'.", None
        semester = item.get("semester")
        if op != "remove" and semester not in (None, self.semester):
            return f"Dropped '{label}': only {self.semester} may be changed.", None

        def movable(target: str) -> str | None:
            planned = self._planned(target)
            if planned is None:
                return f"Dropped '{label}': {target} is not in the active scenario."
            if planned.get("pinned") or planned["status"] == "completed":
                return f"Dropped '{label}': {target} is pinned or completed."
            return None

        if op == "remove":
            if error := movable(code):
                return error, None
            planned = self._planned(code)
            assert planned is not None
            return "", ProposedOperation(
                op="remove", code=planned["code"], semester=None, replaces=None, rationale=rationale
            )
        found = self._offered(code)
        if found is None:
            if self.course(code) is None:
                return f"Dropped '{label}': unknown course.", None
            return f"Dropped '{label}': not offered in {self.semester}.", None
        replaces: str | None = None
        if op == "add":
            planned = self._planned(code)
            if planned is not None and planned.get("semester") == self.semester:
                return f"Dropped '{label}': already planned in {self.semester}.", None
        elif op == "move":
            if error := movable(code):
                return error, None
            planned = self._planned(code)
            assert planned is not None
            if planned.get("semester") == self.semester:
                return f"Dropped '{label}': already in {self.semester}.", None
        else:
            target = str(item.get("replaces") or "").strip()
            if not target:
                return f"Dropped '{label}': swap needs a course to replace.", None
            if error := movable(target):
                return error, None
            planned = self._planned(target)
            assert planned is not None
            replaces = planned["code"]
        return "", ProposedOperation(
            op=op,
            code=found.code,
            semester=self.semester,
            replaces=replaces,
            rationale=rationale,
        )

    # ---- loop ----------------------------------------------------------------------
    def run(self) -> AgentResult:
        start = self.clock()
        system = SYSTEM_PROMPT.format(language=LANGUAGES[self.language])
        messages: list[Message] = [{"role": "user", "text": self.context()}]
        last_text = ""
        nudged = False
        for _ in range(MAX_ROUNDS):
            remaining = DEADLINE_SECONDS - (self.clock() - start)
            if remaining <= 1:
                raise ProviderError("provider_timeout")
            turn: Turn = self.provider.complete(system, messages, TOOLS, min(remaining, 60.0))
            if turn.text:
                last_text = turn.text
            proposal = next((c for c in turn.calls if c.name == "propose_changes"), None)
            if proposal is not None:
                return self.validate(proposal.arguments)
            if turn.text or turn.calls:
                messages.append({"role": "assistant", "text": turn.text, "calls": turn.calls})
            if turn.calls:
                messages.append(
                    {"role": "tool", "results": [(c.id, self.run_tool(c)) for c in turn.calls]}
                )
            elif not nudged:
                nudged = True
                messages.append(
                    {"role": "user", "text": "Please submit your proposal with propose_changes."}
                )
            else:
                break
        if last_text:
            return AgentResult(
                summary=last_text.strip()[:4000],
                operations=[],
                warnings=["The assistant did not submit structured changes."],
            )
        raise ProviderError("provider_error")
