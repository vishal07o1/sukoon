"""
feed.py — the swipe feed.

    GET  /api/feed?limit=10&exclude=id1,id2&explain=true
         -> next cards for this user, ranked by services/recommender.py
    POST /api/feed/{item_id}/interact   body: {"kind": "view" | "like" | "listen"}
         -> record what the user did ("like" toggles on/off)
    GET  /api/feed/liked
         -> cards the user has liked (their "saved" list)
"""
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ContentItem, Interaction, User, utcnow
from ..schemas import FeedItemOut, InteractionIn
from ..security import get_current_user
from ..services.localize import pick
from ..services.recommender import UserHistory, rank_feed

router = APIRouter(prefix="/feed", tags=["feed"])


def build_history(db: Session, user: User) -> tuple[UserHistory, set[str]]:
    """Read the user's interactions and summarise them for the recommender."""
    history = UserHistory()
    liked: set[str] = set()
    since = utcnow() - timedelta(hours=24)

    rows = db.execute(
        select(Interaction.kind, Interaction.created_at, ContentItem.id, ContentItem.genre, ContentItem.tradition)
        .join(ContentItem, ContentItem.id == Interaction.item_id)
        .where(Interaction.user_id == user.id)
    ).all()
    for kind, created_at, item_id, genre, tradition in rows:
        if kind in ("like", "listen"):          # strong signals of interest
            weight = 2 if kind == "like" else 1
            history.genre_counts[genre] += weight
            history.tradition_counts[tradition] += weight
        if kind == "like":
            liked.add(item_id)
        if kind == "view" and created_at >= since:
            history.seen_recently.add(item_id)
    return history, liked


def to_out(item: ContentItem, language: str, liked: bool, score: dict | None = None) -> FeedItemOut:
    used_language, t = pick(item.translations, language)
    return FeedItemOut(
        id=item.id, tradition=item.tradition, kind=item.kind, genre=item.genre,
        original=item.original, language=used_language,
        title=t["title"], text=t["text"], source=t.get("source"),
        liked=liked, score=score,
    )


@router.get("", response_model=list[FeedItemOut])
def get_feed(
    limit: int = Query(10, ge=1, le=50),
    exclude: str = Query("", description="comma-separated ids the app already has"),
    explain: bool = False,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = select(ContentItem)
    if user.traditions:  # only the religions the user chose (all if none chosen)
        query = query.where(ContentItem.tradition.in_(user.traditions))
    excluded = {x for x in exclude.split(",") if x}
    candidates = [item for item in db.scalars(query) if item.id not in excluded]

    history, liked = build_history(db, user)
    seed = f"{user.id}-{utcnow():%Y-%m-%d}-{len(excluded)}"  # changes daily -> fresh order each day
    ranked = rank_feed(candidates, user, history, limit, seed)
    return [to_out(item, user.language, item.id in liked, score if explain else None) for item, score in ranked]


@router.post("/{item_id}/interact")
def interact(
    item_id: str, body: InteractionIn,
    user: User = Depends(get_current_user), db: Session = Depends(get_db),
):
    if db.get(ContentItem, item_id) is None:
        raise HTTPException(404, "Card not found")

    if body.kind == "like":
        existing = db.scalar(select(Interaction).where(
            Interaction.user_id == user.id, Interaction.item_id == item_id, Interaction.kind == "like"))
        if existing:  # second tap = unlike
            db.execute(delete(Interaction).where(Interaction.id == existing.id))
            db.commit()
            return {"liked": False}
        db.add(Interaction(user_id=user.id, item_id=item_id, kind="like"))
        db.commit()
        return {"liked": True}

    db.add(Interaction(user_id=user.id, item_id=item_id, kind=body.kind))
    db.commit()
    return {"ok": True}


@router.get("/liked", response_model=list[FeedItemOut])
def liked_items(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = db.scalars(
        select(ContentItem)
        .join(Interaction, Interaction.item_id == ContentItem.id)
        .where(Interaction.user_id == user.id, Interaction.kind == "like")
        .order_by(Interaction.created_at.desc())
    ).all()
    return [to_out(item, user.language, True) for item in items]
