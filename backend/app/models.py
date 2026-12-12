"""
models.py — the database tables.

Each class = one table. Each attribute = one column.

Multi-language design: text is never stored in a fixed "english_text" column.
Instead every piece of content has a `translations` JSON column like:
    {"en": {"title": "...", "text": "..."}, "hi": {"title": "...", "text": "..."}}
To support a new language (Punjabi, Urdu, Tamil...) you only add a new key in the
content files — no table changes needed.
"""
from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utcnow() -> datetime:
    # stored without timezone (SQLite doesn't keep it) but always in UTC
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    display_name: Mapped[str] = mapped_column(String(80))
    password_hash: Mapped[str] = mapped_column(String(200))
    language: Mapped[str] = mapped_column(String(10), default="hi")   # "hi", "en", ...
    region: Mapped[str] = mapped_column(String(10), default="IN")     # country code
    traditions: Mapped[list] = mapped_column(JSON, default=list)      # ["hindu", "sikh"]
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class ContentItem(Base):
    """One card in the swipe feed: a verse, short story, prayer or teaching."""
    __tablename__ = "content_items"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)   # "hindu-gita-2-47"
    tradition: Mapped[str] = mapped_column(String(30), index=True)  # "hindu"
    kind: Mapped[str] = mapped_column(String(20))                   # verse | story | prayer | teaching
    genre: Mapped[str] = mapped_column(String(20))                  # wisdom | devotion | comfort | family | story
    regions: Mapped[list] = mapped_column(JSON, default=list)       # ["IN", "NP", "global"]
    original: Mapped[str | None] = mapped_column(Text, nullable=True)  # Sanskrit/Gurmukhi/Arabic/Pali text
    translations: Mapped[dict] = mapped_column(JSON)


class Book(Base):
    __tablename__ = "books"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    tradition: Mapped[str] = mapped_column(String(30), index=True)
    regions: Mapped[list] = mapped_column(JSON, default=list)
    cover: Mapped[str] = mapped_column(String(10))       # an emoji used as a simple cover
    translations: Mapped[dict] = mapped_column(JSON)     # {"en": {"title", "description"}}

    chapters: Mapped[list["Chapter"]] = relationship(
        back_populates="book", order_by="Chapter.number", cascade="all, delete-orphan"
    )


class Chapter(Base):
    __tablename__ = "chapters"

    id: Mapped[int] = mapped_column(primary_key=True)
    book_id: Mapped[str] = mapped_column(ForeignKey("books.id"), index=True)
    number: Mapped[int]
    translations: Mapped[dict] = mapped_column(JSON)     # {"en": {"title", "text"}}

    book: Mapped[Book] = relationship(back_populates="chapters")


class Interaction(Base):
    """What a user did with a feed card. The recommendation algorithm learns from this."""
    __tablename__ = "interactions"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    item_id: Mapped[str] = mapped_column(ForeignKey("content_items.id"), index=True)
    kind: Mapped[str] = mapped_column(String(10))  # view | like | listen
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class ReadingProgress(Base):
    """Remembers the last chapter a user opened in each book ("continue reading")."""
    __tablename__ = "reading_progress"
    __table_args__ = (UniqueConstraint("user_id", "book_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    book_id: Mapped[str] = mapped_column(ForeignKey("books.id"))
    chapter_number: Mapped[int]
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)


class Friendship(Base):
    """A friend request. status = 'pending' until the other person accepts."""
    __tablename__ = "friendships"
    __table_args__ = (UniqueConstraint("requester_id", "addressee_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    requester_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    addressee_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    status: Mapped[str] = mapped_column(String(10), default="pending")  # pending | accepted
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    requester: Mapped[User] = relationship(foreign_keys=[requester_id])
    addressee: Mapped[User] = relationship(foreign_keys=[addressee_id])
