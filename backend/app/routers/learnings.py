from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.learning import Learning
from app.models.user import User
from app.schemas.learning import (
    LearningCreate,
    LearningResponse,
    LearningUpdate,
)

router = APIRouter(prefix="/learnings", tags=["Learnings"])


def _get_owned_learning(
    learning_id: int, user_id: int, db: Session
) -> Learning:
    learning = db.scalar(
        select(Learning).where(
            Learning.id == learning_id, Learning.user_id == user_id
        )
    )
    if learning is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Learning note not found",
        )
    return learning


@router.get("", response_model=list[LearningResponse])
def get_learnings(
    learning_date: date | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    project_name: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Learning).where(Learning.user_id == current_user.id)

    if learning_date is not None:
        stmt = stmt.where(Learning.learning_date == learning_date)
    if start_date is not None:
        stmt = stmt.where(Learning.learning_date >= start_date)
    if end_date is not None:
        stmt = stmt.where(Learning.learning_date <= end_date)
    if project_name is not None and project_name.strip():
        stmt = stmt.where(
            func.lower(Learning.project_name) == project_name.strip().lower()
        )

    stmt = stmt.order_by(Learning.learning_date.desc(), Learning.id.desc())
    return list(db.scalars(stmt).all())


@router.post(
    "",
    response_model=LearningResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_learning(
    data: LearningCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    target_date = data.learning_date or date.today()
    entry = Learning(
        user_id=current_user.id,
        content=data.content,
        learning_date=target_date,
        project_name=data.project_name,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.put("/{learning_id}", response_model=LearningResponse)
@router.patch("/{learning_id}", response_model=LearningResponse)
def update_learning(
    learning_id: int,
    data: LearningUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = _get_owned_learning(learning_id, current_user.id, db)
    fields_set = data.model_fields_set

    if "content" in fields_set:
        if data.content is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Learning note cannot be null",
            )
        entry.content = data.content

    if "learning_date" in fields_set and data.learning_date is not None:
        entry.learning_date = data.learning_date

    if "project_name" in fields_set:
        entry.project_name = data.project_name

    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{learning_id}")
def delete_learning(
    learning_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = _get_owned_learning(learning_id, current_user.id, db)
    deleted_id = entry.id
    db.delete(entry)
    db.commit()
    return {
        "message": "Learning note deleted successfully",
        "deleted_id": deleted_id,
    }
