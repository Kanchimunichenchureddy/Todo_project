from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import CORS_ORIGINS
from app.db_migrate import ensure_schema
from app.routers import auth, dashboard, learnings, todos


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_schema()
    yield


app = FastAPI(
    title="Taskly — Daily Tracker & Learning API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {"message": "backend run perfectly"}


app.include_router(auth.router)
app.include_router(todos.router)
app.include_router(learnings.router)
app.include_router(dashboard.router)
