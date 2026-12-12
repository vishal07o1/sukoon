"""
main.py — where the app starts.

Run:  uvicorn app.main:app --reload
Docs: http://localhost:8000/docs   (try every API in the browser)

On startup: create tables (if missing) and load content from content/ JSON files.
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, SessionLocal, engine
from .routers import auth, books, calls, feed, friends, meta
from .services.content_loader import seed_content


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_content(db)
    yield


app = FastAPI(title="Sukoon API", version="1.0.0", lifespan=lifespan)

# Allow the frontend (a different address) to call this API from the browser
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth.router, meta.router, feed.router, books.router, friends.router, calls.router):
    app.include_router(r, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok"}
