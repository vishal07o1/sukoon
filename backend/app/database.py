"""
database.py — connects SQLAlchemy to the database.

- engine:       the connection to the database file/server
- SessionLocal: makes a "session" = one conversation with the database
- Base:         every table class in models.py inherits from this
- get_db():     FastAPI gives each request its own session, then closes it
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import settings

# SQLite needs this flag because FastAPI may use the session from another thread
connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}

engine = create_engine(settings.database_url, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
