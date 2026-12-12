# Step 2 — Database and the multi-language design

Files: `backend/app/database.py`, `backend/app/models.py`

## The tables

```
users ──< interactions >── content_items          (what each user viewed / liked / listened to)
users ──< reading_progress >── books ──< chapters  (last chapter read in each book)
users ──< friendships >── users                    (requester → addressee, pending/accepted)
```

| Table | What one row means |
|---|---|
| `users` | one person: username, hashed password, language, country, chosen traditions |
| `content_items` | one feed card: a verse, prayer, story or teaching |
| `books` / `chapters` | a book and its chapters, in order |
| `interactions` | "user 3 liked card X at 10:15". The algorithm learns from these |
| `reading_progress` | "user 3 is on chapter 2 of the Ramayana book" |
| `friendships` | a friend request; becomes `accepted` when the other person says yes |

## SQLAlchemy in 30 seconds

```python
class User(Base):                                  # a table
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)        # a column
    username: Mapped[str] = mapped_column(String(40), unique=True)
```

In a route you get a `db` session and use it:

```python
user = db.get(User, 5)                                         # find by id
user = db.scalar(select(User).where(User.username == "asha"))  # find by condition
db.add(User(...)); db.commit()                                 # insert
```

## ⭐ The key design decision: `translations` as JSON

The simple way would be:

```
content_items: id | title_en | text_en | title_hi | text_hi
```

But then **every new language needs new columns** (title_pa, text_pa, title_ur...) and a database migration. Instead, each row has one JSON column:

```json
"translations": {
  "en": {"title": "Do your duty", "text": "...", "source": "Bhagavad Gita 2.47"},
  "hi": {"title": "अपना कर्म करो", "text": "...", "source": "भगवद्गीता 2.47"}
}
```

Adding Punjabi = adding a `"pa": {...}` key in the content file. No table change, no code change.

`services/localize.py → pick(translations, "pa")` returns Punjabi if it exists, otherwise falls back to English. So the app never breaks when a translation is missing.

The same idea is used for `regions: ["IN", "GB", "global"]`: a card can belong to many countries without a separate table.

**Trade-off (good to say in interviews):** JSON columns are flexible but harder to search inside with SQL. That's fine here because we filter by `tradition` (a normal indexed column) and do the rest in Python. With millions of cards you would move translations into their own table: `content_translations(item_id, language, title, text)`.

## Why SQLite now, PostgreSQL later?

SQLite is a single file: zero setup, perfect for learning and tests. For production with many users writing at once, use PostgreSQL. You only change `DATABASE_URL` in `.env`; SQLAlchemy hides the difference (see `config.py`).

## Exercise

Open `sukoon.db` with [DB Browser for SQLite](https://sqlitebrowser.org/), like a card in the app, and find your new row in `interactions`.

Next: [03 — Login](03-auth.md)
