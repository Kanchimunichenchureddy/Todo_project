import os
from datetime import datetime, timedelta, timezone
import jwt
from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash
import mysql.connector
from fastapi import HTTPException, FastAPI, Request, Response, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator, EmailStr
from database import get_connection

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

JWT_SECRET_KEY = os.environ.get("JWT_SECRET")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.environ.get("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

if JWT_SECRET_KEY is None:
    raise RuntimeError("JWT_SECRET environment variable is not set")

password_hasher = PasswordHash.recommended()

# -------------------------------
# pydantic models
# >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


todos = [
    {
        "id": 1,
        "title": "i'm done with fastapi",
        "completed": False
    },
    {
        "id": 2,
        "title": "next up is deploying the project",
        "completed": False
    }
]
next_id = 3

class TodoCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):
        value = value.strip()
        if value == "":
            raise ValueError("Title cannot be empty or whitespace only")
        return value

class TodoUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    completed: bool

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):
        value = value.strip()
        if value == "":
            raise ValueError("Todo title cannot be empty")
        return value


def create_access_token(user_id: int):
    expire_time = (datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    payload = {"sub": str(user_id), "exp": expire_time}
    token = jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
    return token

def get_current_user(request: Request):
    token = request.cookies.get("access_token")
    if token is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authenticated")
        user_id = int(user_id)
    except (InvalidTokenError, ValueError, TypeError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired login")


    connection = get_connection()
    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id, email FROM users WHERE id = %s", (user_id,))
        user = cursor.fetchone()
        if user is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
        return user
    finally:
        cursor.close()
        connection.close()


@app.post("/auth/register", status_code=201)
def register(data: RegisterRequest):
    email = str(data.email).lower()
    connection = get_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""SELECT id FROM users WHERE email = %s""", (email,))
        existing_user = cursor.fetchone()
        if existing_user is not None:
            raise HTTPException(status_code=409, detail="Email already registered")
        hashed_password = password_hasher.hash(data.password)
        cursor.execute("""INSERT INTO users (email, password_hash) VALUES (%s, %s)""", (email, hashed_password))
        connection.commit()
        new_user_id = cursor.lastrowid
        return {"id": new_user_id, "email": email}
    except mysql.connector.Error as error:
        if connection is not None and connection.is_connected():
            connection.rollback()
        print("Registration Database error:", error)
        raise HTTPException(status_code=500, detail="Could not register user")
    finally:
        cursor.close()
        connection.close()


@app.post("/auth/login")
def login(data: LoginRequest, response: Response):
    email = str(data.email).lower()
    connection = get_connection()
    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute("""SELECT id, email, password_hash FROM users WHERE email = %s""", (email,))
        user = cursor.fetchone()
        if user is None:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        password_is_correct = password_hasher.verify(data.password, user["password_hash"])
        if password_is_correct is False:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        token = create_access_token(user["id"])
        
        response.set_cookie(
            key="access_token",
            value=token,
            httponly=True,
            secure=False,
            samesite="lax",
            max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            path="/"
        )
        return {"id": user["id"], "email": user["email"]}
    finally:
        cursor.close()
        connection.close()


@app.post("/auth/logout")
def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    return {"message": "Logged out successfully"}

@app.get("/auth/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

@app.get("/")
def home():
    return {"message": "backend run perfectly"}


@app.get("/todos")
def get_todos():
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT id, title, completed FROM todos ORDER BY id")
        todos = cursor.fetchall()
        connection.close()
        for todo in todos:
            todo["completed"] = bool(todo["completed"])
        return todos
    except mysql.connector.Error as error:
        print("Database error:", error)
        raise HTTPException(status_code=500, detail="database error")
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()

@app.post("/todos", status_code=201)
def create_todo(todo: TodoCreate, current_user: dict = Depends(get_current_user)):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        sql = """INSERT INTO todos (title, completed, user_id)
          VALUES(%s, %s, %s)
          """
        values = (todo.title, False, current_user["id"])
        cursor.execute(sql, values)
        connection.commit()

        new_id = cursor.lastrowid
        cursor.execute("SELECT id, title, completed FROM todos WHERE id = %s", (new_id,))
        new_todo = cursor.fetchone()
        cursor.close()
        connection.close()
        new_todo["completed"] = bool(new_todo["completed"])
        return new_todo
    except mysql.connector.Error as error:
        if (
            connection is not None
            and connection.is_connected()
        ):
            connection.rollback()
            print("Database error", error)
            raise HTTPException(status_code=500, detail="Could not create todo")
    finally:
        if cursor is not None:
            cursor.close()
        if (connection is not None
            and connection.is_connected()
        ):
            connection.close()


@app.put("/todos/{todo_id}", status_code=201)
def update_todo(todo_id: int, updated_todo: TodoUpdate):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(""" SELECT id FROM todos WHERE id=%s""", (todo_id,))
        existing_todo = cursor.fetchone()
        if existing_todo is None:
            cursor.close()
            connection.close()
            raise HTTPException(status_code=404, detail="Todo not found")

        cursor.execute(
            """UPDATE todos SET title = %s, completed = %s WHERE id=%s
            """, (updated_todo.title, updated_todo.completed, todo_id))

        connection.commit()
        cursor.execute("SELECT id, title, completed FROM todos WHERE id=%s", (todo_id,))
        todo = cursor.fetchone()
        todo["completed"] = bool(todo["completed"])
        return todo

    except HTTPException:
        raise

    except mysql.connector.Error as error:
        if (connection is not None and connection.is_connected()):
            connection.rollback()
            print("database error", error)
            raise HTTPException(status_code=500, detail="Could not update todo")

    finally:
        if cursor is not None:
            cursor.close()
        if (connection is not None
            and connection.is_connected()
        ):
            connection.close()


@app.delete("/todos/{todo_id}")
def delete_todo(todo_id: int):
    connection = None
    cursor = None
    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)
        cursor.execute("SELECT id FROM todos WHERE id=%s", (todo_id,))
        todo = cursor.fetchone()
        if todo is None:
            cursor.close()
            connection.close()
            raise HTTPException(status_code=404, detail="Todo not found")

        cursor.execute("""
        DELETE FROM todos
        WHERE id=%s
        """, (todo_id,))
        connection.commit()
        cursor.close()
        connection.close()
        return {"message": "Todo deleted successfully",
                "deleted_todo": todo}

    except HTTPException:
        raise

    except mysql.connector.Error as error:
        if (connection is not None and connection.is_connected()):
            connection.rollback()
            print("database error", error)
            raise HTTPException(status_code=500, detail="Could not delete todo")
    finally:
        if cursor is not None:
            cursor.close()
        if (connection is not None
            and connection.is_connected()
        ):
            connection.close()


            