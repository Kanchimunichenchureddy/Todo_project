from datetime import date, datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.schemas.common import normalize_project_name, strip_required_text


class LearningCreate(BaseModel):
    content: str = Field(min_length=1, max_length=2000)
    learning_date: date | None = None
    project_name: str | None = Field(default=None, max_length=100)

    @field_validator("content")
    @classmethod
    def validate_content(cls, value: str) -> str:
        return strip_required_text(value, "Learning note")

    @field_validator("project_name")
    @classmethod
    def validate_project_name(cls, value: str | None) -> str | None:
        return normalize_project_name(value)


class LearningUpdate(BaseModel):
    content: str | None = Field(default=None, min_length=1, max_length=2000)
    learning_date: date | None = None
    project_name: str | None = Field(default=None, max_length=100)

    @field_validator("content")
    @classmethod
    def validate_content(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return strip_required_text(value, "Learning note")

    @field_validator("project_name")
    @classmethod
    def validate_project_name(cls, value: str | None) -> str | None:
        return normalize_project_name(value)


class LearningResponse(BaseModel):
    id: int
    content: str
    learning_date: date
    project_name: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
