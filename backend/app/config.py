"""
config.py — all settings in one place.

Values come from environment variables (or a .env file), so the same code
runs on your laptop and on a server without changes.
"""
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()  # reads backend/.env if it exists

# backend/ folder (one level above this app/ folder)
BASE_DIR = Path(__file__).resolve().parent.parent


def _database_url() -> str:
    url = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'sukoon.db'}")
    # Render/Heroku give "postgres://..." but SQLAlchemy + psycopg 3 need "postgresql+psycopg://..."
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+psycopg://", 1)
    elif url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


class Settings:
    database_url: str = _database_url()
    secret_key: str = os.getenv("SECRET_KEY", "dev-secret-change-me-this-is-not-safe-for-production")
    token_expire_minutes: int = int(os.getenv("TOKEN_EXPIRE_MINUTES", str(60 * 24 * 30)))
    cors_origins: list[str] = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    # Folder with all the books, verses and stories (JSON files)
    content_dir: Path = BASE_DIR / "content"


settings = Settings()
