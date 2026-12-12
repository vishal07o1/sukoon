# Step 5 — The feed algorithm ⭐

Files: `backend/app/services/recommender.py`, `backend/app/routers/feed.py`

TikTok uses huge machine-learning models. We start with something you can **explain line by line**: a weighted scoring system. Many real products begin exactly like this.

## Step A — Filter

Only cards from the user's chosen traditions (`get_feed` in `feed.py`). If they chose none, all traditions. Cards the app already has (`exclude=`) are removed.

## Step B — Learn from history (`build_history`)

From the `interactions` table we count:

| Signal | Weight | Meaning |
|---|---|---|
| like | 2 | strong interest |
| listen | 1 | interest |
| view (last 24h) | n/a | already seen recently |

Result for Asha, for example:

```python
genre_counts     = {"story": 6, "comfort": 2}   # she likes stories
tradition_counts = {"hindu": 5, "sikh": 3}
seen_recently    = {"hindu-gita-2-47", ...}
```

## Step C — Score every card

```
score = 2.0 × language_match       1 if card exists in her language
      + 1.5 × region_match         1 if card lists her country, 0.3 if only "global"
      + 3.0 × genre_affinity       share of her engagement in this genre (0–1)
      + 2.0 × tradition_affinity   share of her engagement in this tradition (0–1)
      − 6.0 × seen_recently        1 if she viewed it in the last 24h
      + 1.0 × random               0–1, so the feed feels fresh
```

**Worked example:** card "Krishna and Sudama" (hindu, story, has Hindi, regions include IN):

```
language   2.0 × 1      = 2.00
region     1.5 × 1      = 1.50
genre      3.0 × 6/8    = 2.25   (6 of her 8 engagement points were stories)
tradition  2.0 × 5/8    = 1.25
seen       −6.0 × 0     = 0.00
random     1.0 × 0.41   = 0.41
total                   = 7.41
```

A Sikh "teaching" card she already saw today might score 2 + 1.5 + 0 + 0.75 − 6 + 0.8 = −0.95, so it goes to the bottom.

**See it live:** `GET /api/feed?explain=true` returns each card's score breakdown.

## Step D — Diversify

Sorting by score alone could show five Hindu stories in a row. `diversify()` walks down the sorted list and, if the next card has the same tradition as the previous one, swaps in one of the next 3 cards with a different tradition. A small rule, but it makes the feed feel much better.

## Why the random part uses a seed

```python
rng = random.Random(f"{user.id}-{date}-{len(excluded)}")
```

The same seed gives the same "random" numbers. So the order is stable during the day (no jumping around when the app reloads), changes every day, and **tests can predict the result**.

## How the frontend feeds the algorithm

`FeedPage.jsx`:
- card visible ≥ 60% for 2 seconds → `view`
- Listen button → `listen`
- Save button → `like` (tap again to unlike)
- 3 cards before the end → fetch 8 more, sending the ids it already has

## Ideas to improve it (great interview talking points)

1. **Time of day:** prayers in the morning, stories in the evening (add `hour` to scoring).
2. **Collaborative filtering:** "people who liked what you liked also liked…". Build a user × item matrix from `interactions` and use cosine similarity.
3. **Completion rate:** time spent on a card is a better signal than a view. Send `duration` with the view.
4. **Festivals:** boost Diwali, Gurpurab, Eid, Christmas, Paryushan and Vesak content near the date (add a `dates` field to cards).
5. **A/B test weights:** give half the users different weights and compare likes per session.

## Exercise

Change `"genre": 3.0` to `0` and run `pytest tests/test_feed_and_books.py -v`. Which test fails, and why?

Next: [06 — The React frontend](06-frontend.md)
