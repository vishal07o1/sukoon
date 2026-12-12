"""
schemas.py — the shape of data going IN to and OUT of the API.

Pydantic checks incoming JSON (e.g. password too short -> automatic 422 error)
and controls exactly which fields are sent back (we never send password_hash).
"""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


# ---------- Users & login ----------
class RegisterIn(BaseModel):
    username: str = Field(min_length=3, max_length=30, pattern=r"^[a-zA-Z0-9_]+$")
    display_name: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=6, max_length=100)
    language: str = "hi"
    region: str = "IN"
    traditions: list[str] = []


class LoginIn(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)  # lets us build it from a User row

    id: int
    username: str
    display_name: str
    language: str
    region: str
    traditions: list[str]


class TokenOut(BaseModel):
    access_token: str
    user: UserOut


class PreferencesIn(BaseModel):
    """All optional: only the fields sent are changed."""
    display_name: str | None = Field(default=None, min_length=1, max_length=80)
    language: str | None = None
    region: str | None = None
    traditions: list[str] | None = None


# ---------- Feed ----------
class FeedItemOut(BaseModel):
    id: str
    tradition: str
    kind: str
    genre: str
    original: str | None
    language: str          # the language we actually returned (may fall back to English)
    title: str
    text: str
    source: str | None
    liked: bool
    score: dict[str, float] | None = None  # only filled when ?explain=true


class InteractionIn(BaseModel):
    kind: Literal["view", "like", "listen"]


# ---------- Books ----------
class BookOut(BaseModel):
    id: str
    tradition: str
    cover: str
    language: str
    title: str
    description: str
    chapter_count: int
    last_read_chapter: int | None


class ChapterOut(BaseModel):
    book_id: str
    book_title: str
    number: int
    total_chapters: int
    language: str
    title: str
    text: str


# ---------- Friends ----------
class FriendOut(BaseModel):
    id: int
    username: str
    display_name: str
    online: bool


class FriendRequestIn(BaseModel):
    username: str


class FriendRequestOut(BaseModel):
    id: int           # id of the friendship row (used to accept/decline)
    sender: FriendOut
