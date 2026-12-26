from sqlalchemy import inspect, text
from app.database import Base, engine
from app.models import Learning, Todo, User  # noqa: F401


def ensure_schema() -> None:
    """Create missing tables and safely add new columns to existing ones."""
    Base.metadata.create_all(bind=engine)

    inspector = inspect(engine)

    if inspector.has_table("users"):
        user_cols = {col["name"] for col in inspector.get_columns("users")}
        with engine.begin() as conn:
            if "created_at" not in user_cols:
                conn.execute(
                    text(
                        "ALTER TABLE users ADD COLUMN created_at DATETIME "
                        "NOT NULL DEFAULT CURRENT_TIMESTAMP"
                    )
                )

    if inspector.has_table("todos"):
        todo_cols = {col["name"] for col in inspector.get_columns("todos")}
        todo_indexes = {idx["name"] for idx in inspector.get_indexes("todos")}

        with engine.begin() as conn:
            if "created_at" not in todo_cols:
                conn.execute(
                    text(
                        "ALTER TABLE todos ADD COLUMN created_at DATETIME "
                        "NOT NULL DEFAULT CURRENT_TIMESTAMP"
                    )
                )

            if "task_date" not in todo_cols:
                conn.execute(text("ALTER TABLE todos ADD COLUMN task_date DATE NULL"))
                conn.execute(
                    text(
                        "UPDATE todos SET task_date = COALESCE(DATE(created_at), CURDATE()) "
                        "WHERE task_date IS NULL"
                    )
                )
                conn.execute(
                    text("ALTER TABLE todos MODIFY COLUMN task_date DATE NOT NULL")
                )

            if "original_date" not in todo_cols:
                conn.execute(
                    text("ALTER TABLE todos ADD COLUMN original_date DATE NULL")
                )
                conn.execute(
                    text(
                        "UPDATE todos SET original_date = task_date "
                        "WHERE original_date IS NULL"
                    )
                )
                conn.execute(
                    text("ALTER TABLE todos MODIFY COLUMN original_date DATE NOT NULL")
                )

            if "project_name" not in todo_cols:
                conn.execute(
                    text(
                        "ALTER TABLE todos ADD COLUMN project_name VARCHAR(100) NULL"
                    )
                )

            if "completed_at" not in todo_cols:
                conn.execute(
                    text("ALTER TABLE todos ADD COLUMN completed_at DATETIME NULL")
                )
                conn.execute(
                    text(
                        "UPDATE todos SET completed_at = COALESCE(created_at, NOW()) "
                        "WHERE completed = 1 AND completed_at IS NULL"
                    )
                )

            if "ix_todos_user_id" not in todo_indexes:
                conn.execute(text("CREATE INDEX ix_todos_user_id ON todos (user_id)"))
            if "ix_todos_task_date" not in todo_indexes:
                conn.execute(
                    text("CREATE INDEX ix_todos_task_date ON todos (task_date)")
                )
            if "ix_todos_project_name" not in todo_indexes:
                conn.execute(
                    text("CREATE INDEX ix_todos_project_name ON todos (project_name)")
                )
