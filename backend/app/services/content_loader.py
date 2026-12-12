"""
content_loader.py — copies the JSON content files into the database.

Runs every time the server starts. It "upserts" (update if exists, insert if new),
so editing a JSON file and restarting the server is all you need to update content.

Folder layout:
    content/meta.json              -> list of traditions, regions, languages
    content/traditions/<name>.json -> {"feed": [...cards...], "books": [...]}

To add a new tradition or a new country's content: add/extend a JSON file. No code.
"""
import json
from pathlib import Path

from sqlalchemy.orm import Session

from ..config import settings
from ..models import Book, Chapter, ContentItem


def load_meta(content_dir: Path | None = None) -> dict:
    content_dir = content_dir or settings.content_dir
    with open(content_dir / "meta.json", encoding="utf-8") as f:
        return json.load(f)


def seed_content(db: Session, content_dir: Path | None = None) -> dict[str, int]:
    content_dir = content_dir or settings.content_dir
    counts = {"items": 0, "books": 0}

    for path in sorted((content_dir / "traditions").glob("*.json")):
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        tradition = data["tradition"]

        for card in data.get("feed", []):
            item = db.get(ContentItem, card["id"]) or ContentItem(id=card["id"])
            item.tradition = tradition
            item.kind = card["kind"]
            item.genre = card["genre"]
            item.regions = card.get("regions", data.get("regions", ["global"]))
            item.original = card.get("original")
            item.translations = card["translations"]
            db.add(item)
            counts["items"] += 1

        for b in data.get("books", []):
            book = db.get(Book, b["id"]) or Book(id=b["id"])
            book.tradition = tradition
            book.regions = b.get("regions", data.get("regions", ["global"]))
            book.cover = b.get("cover", "📖")
            book.translations = b["translations"]
            # replace chapters with what's in the file
            book.chapters = [
                Chapter(number=i, translations=ch["translations"])
                for i, ch in enumerate(b["chapters"], start=1)
            ]
            db.add(book)
            counts["books"] += 1

    db.commit()
    return counts
