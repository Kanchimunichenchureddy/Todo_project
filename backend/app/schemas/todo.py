from datetime import date, datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.schemas.common import normalize_project_name, strip_required_text


class TodoCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    task_date: date | None = None
    project_name: str | None = Field(default=None, max_length=100)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        return strip_required_text(value, "Title")

    @field_validator("project_name")
    @classmethod
    def validate_project_name(cls, value: str | None) -> str | None:
        return normalize_project_name(value)


class TodoUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    completed: bool | None = None
    task_date: date | None = None
    project_name: str | None = Field(default=None, max_length=100)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return strip_required_text(value, "Title")

    @field_validator("project_name")
    @classmethod
    def validate_project_name(cls, value: str | None) -> str | None:
        return normalize_project_name(value)


class TodoRolloverRequest(BaseModel):
    today: date


class TodoRolloverResponse(BaseModel):
    moved_count: int
    today: date


class TodoResponse(BaseModel):
    id: int
    title: str
    completed: bool
    task_date: date
    original_date: date
    project_name: str | None
    completed_at: datetime | None
    created_at: datetime
    is_carried_over: bool

    model_config = ConfigDict(from_attributes=True)
