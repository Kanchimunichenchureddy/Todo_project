from datetime import date
from pydantic import BaseModel
from app.schemas.learning import LearningResponse


class DateRange(BaseModel):
    start: date
    end: date


class PeriodStats(BaseModel):
    total_tasks: int
    completed_tasks: int
    pending_tasks: int
    completion_rate: int
    learnings_count: int
    projects_count: int


class ProjectBreakdown(BaseModel):
    project_name: str
    total_tasks: int
    completed_tasks: int
    pending_tasks: int
    learnings_count: int


class DailyActivityPoint(BaseModel):
    date: date
    total_tasks: int
    completed_tasks: int
    learnings_count: int


class DashboardSummaryResponse(BaseModel):
    today: date
    period: str
    week_range: DateRange
    month_range: DateRange
    today_stats: PeriodStats
    week_stats: PeriodStats
    month_stats: PeriodStats
    projects: list[ProjectBreakdown]
    daily_activity: list[DailyActivityPoint]
    recent_learnings: list[LearningResponse]
