"""
recommender.py — the feed algorithm ("what card to show next").

It is a simple, explainable SCORING algorithm. Every candidate card gets points:

    score = W_language * language_match      (card exists in the user's language?)
          + W_region   * region_match        (card is popular in the user's country?)
          + W_genre    * genre_affinity      (user liked/listened to this genre before?)
          + W_tradition* tradition_affinity  (which of the user's traditions they engage with most)
          + W_seen     * seen_recently       (negative: don't repeat cards from the last 24h)
          + W_random   * random              (a little surprise so the feed isn't always the same)

Then we sort by score and "diversify" so two cards from the same tradition are
not shown back-to-back when there's an alternative nearby.

To add a new country/region you DON'T change this file: content files list the
regions where each card fits, and the user's region gives the region_match.
To change behaviour, tune the WEIGHTS below.
"""
import random
from collections import Counter
from dataclasses import dataclass, field

from ..models import ContentItem, User

WEIGHTS = {
    "language": 2.0,
    "region": 1.5,
    "genre": 3.0,
    "tradition": 2.0,
    "seen_recently": -6.0,
    "random": 1.0,
}


@dataclass
class UserHistory:
    """What we know about the user's past behaviour (built in routers/feed.py)."""
    genre_counts: Counter = field(default_factory=Counter)      # {"story": 4, "wisdom": 1}
    tradition_counts: Counter = field(default_factory=Counter)  # {"hindu": 3, "sikh": 2}
    seen_recently: set[str] = field(default_factory=set)        # item ids viewed in last 24h


def _share(counter: Counter, key: str) -> float:
    """What fraction of the user's engagement went to `key` (0.0 to 1.0)."""
    total = sum(counter.values())
    return counter[key] / total if total else 0.0


def score_item(item: ContentItem, user: User, history: UserHistory, rng: random.Random) -> dict[str, float]:
    parts = {
        "language": 1.0 if user.language in item.translations else 0.0,
        "region": 1.0 if user.region in item.regions else (0.3 if "global" in item.regions else 0.0),
        "genre": _share(history.genre_counts, item.genre),
        "tradition": _share(history.tradition_counts, item.tradition),
        "seen_recently": 1.0 if item.id in history.seen_recently else 0.0,
        "random": rng.random(),
    }
    breakdown = {name: round(WEIGHTS[name] * value, 3) for name, value in parts.items()}
    breakdown["total"] = round(sum(breakdown.values()), 3)
    return breakdown


def diversify(ranked: list[tuple[ContentItem, dict]], look_ahead: int = 3) -> list[tuple[ContentItem, dict]]:
    """Avoid the same tradition twice in a row if one of the next few cards is different."""
    pool = list(ranked)
    result: list[tuple[ContentItem, dict]] = []
    while pool:
        pick = 0
        if result:
            previous = result[-1][0].tradition
            for i, (item, _) in enumerate(pool[:look_ahead]):
                if item.tradition != previous:
                    pick = i
                    break
        result.append(pool.pop(pick))
    return result


def rank_feed(
    items: list[ContentItem], user: User, history: UserHistory, limit: int, seed: str
) -> list[tuple[ContentItem, dict]]:
    """Return the best `limit` items with their score breakdown."""
    rng = random.Random(seed)  # same seed -> same "random" numbers (makes testing possible)
    scored = [(item, score_item(item, user, history, rng)) for item in items]
    scored.sort(key=lambda pair: pair[1]["total"], reverse=True)
    return diversify(scored)[:limit]
