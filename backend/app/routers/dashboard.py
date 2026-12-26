from datetime import date, timedelta
from typing import Literal
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.learning import Learning
from app.models.todo import Todo
from app.models.user import User
from app.schemas.dashboard import (
    DailyActivityPoint,
    DashboardSummaryResponse,
    DateRange,
    PeriodStats,
    ProjectBreakdown,
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def _month_bounds(target: date) -> tuple[date, date]:
    start = target.replace(day=1)
    next_month = (start.replace(day=28) + timedelta(days=4)).replace(day=1)
    end = next_month - timedelta(days=1)
    return start, end


def _week_bounds(target: date) -> tuple[date, date]:
    start = target - timedelta(days=target.weekday())
    end = start + timedelta(days=6)
    return start, end


def _compute_period_stats(
    todos: list[Todo], learnings: list[Learning]
) -> PeriodStats:
    total = len(todos)
    completed = sum(1 for t in todos if t.completed)
    pending = total - completed
    rate = round((completed / total) * 100) if total > 0 else 0

    project_keys = {
        t.project_name.strip().lower()
        for t in todos
        if t.project_name and t.project_name.strip()
    } | {
        l.project_name.strip().lower()
        for l in learnings
        if l.project_name and l.project_name.strip()
    }

    return PeriodStats(
        total_tasks=total,
        completed_tasks=completed,
        pending_tasks=pending,
        completion_rate=rate,
        learnings_count=len(learnings),
        projects_count=len(project_keys),
    )


def _compute_project_breakdown(
    todos: list[Todo], learnings: list[Learning]
) -> list[ProjectBreakdown]:
    buckets: dict[str, dict] = {}

    for todo in todos:
        if not todo.project_name or not todo.project_name.strip():
            continue
        label = todo.project_name.strip()
        key = label.lower()
        bucket = buckets.setdefault(
            key,
            {
                "project_name": label,
                "total_tasks": 0,
                "completed_tasks": 0,
                "pending_tasks": 0,
                "learnings_count": 0,
            },
        )
        bucket["project_name"] = label
        bucket["total_tasks"] += 1
        if todo.completed:
            bucket["completed_tasks"] += 1
        else:
            bucket["pending_tasks"] += 1

    for learning in learnings:
        if not learning.project_name or not learning.project_name.strip():
            continue
        label = learning.project_name.strip()
        key = label.lower()
        bucket = buckets.setdefault(
            key,
            {
                "project_name": label,
                "total_tasks": 0,
                "completed_tasks": 0,
                "pending_tasks": 0,
                "learnings_count": 0,
            },
        )
        bucket["project_name"] = label
        bucket["learnings_count"] += 1

    sorted_items = sorted(
        buckets.values(),
        key=lambda item: (
            -(item["total_tasks"] + item["learnings_count"]),
            item["project_name"].lower(),
        ),
    )
    return [ProjectBreakdown(**item) for item in sorted_items]


@router.get("/projects", response_model=list[str])
def get_project_suggestions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return sorted distinct project tags used in the user's tasks & learnings."""
    todo_projects = db.scalars(
        select(Todo.project_name)
        .where(Todo.user_id == current_user.id, Todo.project_name.is_not(None))
        .distinct()
    ).all()
    learning_projects = db.scalars(
        select(Learning.project_name)
        .where(
            Learning.user_id == current_user.id,
            Learning.project_name.is_not(None),
        )
        .distinct()
    ).all()

    seen: dict[str, str] = {}
    for name in [*todo_projects, *learning_projects]:
        if name and name.strip():
            cleaned = name.strip()
            seen.setdefault(cleaned.lower(), cleaned)

    return sorted(seen.values(), key=str.lower)


@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    today: date | None = None,
    period: Literal["today", "week", "month", "all"] = "month",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    target_today = today or date.today()
    week_start, week_end = _week_bounds(target_today)
    month_start, month_end = _month_bounds(target_today)

    if period == "all":
        all_todos = list(
            db.scalars(
                select(Todo).where(Todo.user_id == current_user.id)
            ).all()
        )
        all_learnings = list(
            db.scalars(
                select(Learning)
                .where(Learning.user_id == current_user.id)
                .order_by(Learning.learning_date.desc(), Learning.id.desc())
            ).all()
        )
    else:
        range_start = min(week_start, month_start)
        range_end = max(week_end, month_end)
        all_todos = list(
            db.scalars(
                select(Todo).where(
                    Todo.user_id == current_user.id,
                    Todo.task_date >= range_start,
                    Todo.task_date <= range_end,
                )
            ).all()
        )
        all_learnings = list(
            db.scalars(
                select(Learning)
                .where(
                    Learning.user_id == current_user.id,
                    Learning.learning_date >= range_start,
                    Learning.learning_date <= range_end,
                )
                .order_by(Learning.learning_date.desc(), Learning.id.desc())
            ).all()
        )

    today_todos = [t for t in all_todos if t.task_date == target_today]
    today_learnings = [
        l for l in all_learnings if l.learning_date == target_today
    ]

    week_todos = [
        t for t in all_todos if week_start <= t.task_date <= week_end
    ]
    week_learnings = [
        l for l in all_learnings if week_start <= l.learning_date <= week_end
    ]

    month_todos = [
        t for t in all_todos if month_start <= t.task_date <= month_end
    ]
    month_learnings = [
        l for l in all_learnings if month_start <= l.learning_date <= month_end
    ]

    if period == "today":
        scoped_todos, scoped_learnings = today_todos, today_learnings
    elif period == "week":
        scoped_todos, scoped_learnings = week_todos, week_learnings
    elif period == "month":
        scoped_todos, scoped_learnings = month_todos, month_learnings
    else:
        scoped_todos, scoped_learnings = all_todos, all_learnings

    daily_activity: list[DailyActivityPoint] = []
    for offset in range(7):
        day = week_start + timedelta(days=offset)
        day_todos = [t for t in week_todos if t.task_date == day]
        day_learnings = [l for l in week_learnings if l.learning_date == day]
        daily_activity.append(
            DailyActivityPoint(
                date=day,
                total_tasks=len(day_todos),
                completed_tasks=sum(1 for t in day_todos if t.completed),
                learnings_count=len(day_learnings),
            )
        )

    recent_learnings = list(
        db.scalars(
            select(Learning)
            .where(Learning.user_id == current_user.id)
            .order_by(Learning.learning_date.desc(), Learning.id.desc())
            .limit(8)
        ).all()
    )

    return DashboardSummaryResponse(
        today=target_today,
        period=period,
        week_range=DateRange(start=week_start, end=week_end),
        month_range=DateRange(start=month_start, end=month_end),
        today_stats=_compute_period_stats(today_todos, today_learnings),
        week_stats=_compute_period_stats(week_todos, week_learnings),
        month_stats=_compute_period_stats(month_todos, month_learnings),
        projects=_compute_project_breakdown(scoped_todos, scoped_learnings),
        daily_activity=daily_activity,
        recent_learnings=recent_learnings,
    )
