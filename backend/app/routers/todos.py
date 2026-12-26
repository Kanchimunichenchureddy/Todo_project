from datetime import date, datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.todo import Todo
from app.models.user import User
from app.schemas.todo import (
    TodoCreate,
    TodoResponse,
    TodoRolloverRequest,
    TodoRolloverResponse,
    TodoUpdate,
)

router = APIRouter(prefix="/todos", tags=["Todos"])


def _get_owned_todo(todo_id: int, user_id: int, db: Session) -> Todo:
    todo = db.scalar(
        select(Todo).where(Todo.id == todo_id, Todo.user_id == user_id)
    )
    if todo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Todo not found",
        )
    return todo


@router.get("", response_model=list[TodoResponse])
def get_todos(
    task_date: date | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    project_name: str | None = None,
    completed: bool | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Todo).where(Todo.user_id == current_user.id)

    if task_date is not None:
        stmt = stmt.where(Todo.task_date == task_date)
    if start_date is not None:
        stmt = stmt.where(Todo.task_date >= start_date)
    if end_date is not None:
        stmt = stmt.where(Todo.task_date <= end_date)
    if project_name is not None and project_name.strip():
        stmt = stmt.where(
            func.lower(Todo.project_name) == project_name.strip().lower()
        )
    if completed is not None:
        stmt = stmt.where(Todo.completed == completed)

    stmt = stmt.order_by(
        Todo.task_date.desc(), Todo.completed.asc(), Todo.id.asc()
    )
    return list(db.scalars(stmt).all())


@router.post("/rollover", response_model=TodoRolloverResponse)
def rollover_pending_todos(
    payload: TodoRolloverRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Move all unfinished tasks from previous dates to today."""
    stmt = (
        update(Todo)
        .where(
            Todo.user_id == current_user.id,
            Todo.completed.is_(False),
            Todo.task_date < payload.today,
        )
        .values(task_date=payload.today)
    )
    result = db.execute(stmt)
    db.commit()
    return TodoRolloverResponse(
        moved_count=result.rowcount or 0,
        today=payload.today,
    )


@router.post(
    "",
    response_model=TodoResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_todo(
    todo_data: TodoCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    target_date = todo_data.task_date or date.today()
    new_todo = Todo(
        user_id=current_user.id,
        title=todo_data.title,
        completed=False,
        task_date=target_date,
        original_date=target_date,
        project_name=todo_data.project_name,
    )
    db.add(new_todo)
    db.commit()
    db.refresh(new_todo)
    return new_todo


@router.put("/{todo_id}", response_model=TodoResponse)
@router.patch("/{todo_id}", response_model=TodoResponse)
def update_todo(
    todo_id: int,
    updated_todo: TodoUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    todo = _get_owned_todo(todo_id, current_user.id, db)
    fields_set = updated_todo.model_fields_set

    if "title" in fields_set:
        if updated_todo.title is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Title cannot be null",
            )
        todo.title = updated_todo.title

    if "completed" in fields_set:
        if updated_todo.completed is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Completed cannot be null",
            )
        todo.completed = updated_todo.completed
        todo.completed_at = (
            datetime.now(timezone.utc) if updated_todo.completed else None
        )

    if "task_date" in fields_set and updated_todo.task_date is not None:
        todo.task_date = updated_todo.task_date

    if "project_name" in fields_set:
        todo.project_name = updated_todo.project_name

    db.commit()
    db.refresh(todo)
    return todo


@router.delete("/{todo_id}")
def delete_todo(
    todo_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    todo = _get_owned_todo(todo_id, current_user.id, db)
    deleted_id = todo.id
    db.delete(todo)
    db.commit()
    return {
        "message": "Todo deleted successfully",
        "deleted_id": deleted_id,
    }
