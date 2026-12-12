"""
books.py — the library and the reader.

    GET /api/books                          -> books for my traditions
    GET /api/books/{book_id}/chapters/{n}   -> one chapter (also saves "continue reading")
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Book, ReadingProgress, User, utcnow
from ..schemas import BookOut, ChapterOut
from ..security import get_current_user
from ..services.localize import pick

router = APIRouter(prefix="/books", tags=["books"])


@router.get("", response_model=list[BookOut])
def list_books(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = select(Book).order_by(Book.tradition, Book.id)
    if user.traditions:
        query = query.where(Book.tradition.in_(user.traditions))
    progress = {
        p.book_id: p.chapter_number
        for p in db.scalars(select(ReadingProgress).where(ReadingProgress.user_id == user.id))
    }
    result = []
    for book in db.scalars(query):
        language, t = pick(book.translations, user.language)
        result.append(BookOut(
            id=book.id, tradition=book.tradition, cover=book.cover, language=language,
            title=t["title"], description=t["description"],
            chapter_count=len(book.chapters), last_read_chapter=progress.get(book.id),
        ))
    # books the user has started come first
    result.sort(key=lambda b: b.last_read_chapter is None)
    return result


@router.get("/{book_id}/chapters/{number}", response_model=ChapterOut)
def read_chapter(
    book_id: str, number: int,
    user: User = Depends(get_current_user), db: Session = Depends(get_db),
):
    book = db.get(Book, book_id)
    if book is None:
        raise HTTPException(404, "Book not found")
    chapter = next((c for c in book.chapters if c.number == number), None)
    if chapter is None:
        raise HTTPException(404, "Chapter not found")

    # remember where the user is
    progress = db.scalar(select(ReadingProgress).where(
        ReadingProgress.user_id == user.id, ReadingProgress.book_id == book_id))
    if progress is None:
        db.add(ReadingProgress(user_id=user.id, book_id=book_id, chapter_number=number))
    else:
        progress.chapter_number = number
        progress.updated_at = utcnow()
    db.commit()

    language, t = pick(chapter.translations, user.language)
    _, book_t = pick(book.translations, user.language)
    return ChapterOut(
        book_id=book.id, book_title=book_t["title"], number=number,
        total_chapters=len(book.chapters), language=language,
        title=t["title"], text=t["text"],
    )
