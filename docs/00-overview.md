# Step 0 — Overview: how the pieces fit

Before reading code, understand the big picture. Sukoon has **two programs** that talk to each other:

```
 ┌───────────────────────────┐          HTTP (JSON)           ┌───────────────────────────┐
 │  FRONTEND (React)         │  ───── GET /api/feed ───────▶  │  BACKEND (FastAPI)        │
 │  runs in the phone's      │  ◀──── [ {card}, {card} ] ───  │  runs on a server         │
 │  browser                  │                                │                           │
 │                           │        WebSocket (live)        │   ┌───────────────────┐   │
 │  pages, buttons, video    │  ◀═══ call-offer / presence ══▶ │   │ SQLite/Postgres   │   │
 └───────────────────────────┘                                │   │ users, likes...   │   │
             ▲                                                │   └───────────────────┘   │
             │  WebRTC: video goes DIRECTLY phone ↔ phone     │   content/*.json          │
             ▼  (does not pass through our server)            │   (books & verses)        │
 ┌───────────────────────────┐                                └───────────────────────────┘
 │  FRIEND'S PHONE           │
 └───────────────────────────┘
```

- The **frontend** is what the user sees. It never stores important data itself; it asks the backend.
- The **backend** owns the data: users, friends, likes, books. It also runs the feed algorithm.
- **Content** (verses, stories, books) lives in JSON files in `backend/content/`. On startup the backend copies them into the database. This keeps content easy to edit: no admin panel needed yet.

## Follow one request from start to finish

What happens when Asha opens the app and sees her first card?

1. `frontend/src/pages/FeedPage.jsx` runs `feedApi.next()`
2. `frontend/src/api/endpoints.js` → `request("/feed?limit=8&exclude=")`
3. `frontend/src/api/client.js` adds `Authorization: Bearer <token>` and calls `fetch`
4. Backend: `app/main.py` sends `/api/feed` to `app/routers/feed.py` → `get_feed()`
5. `get_feed()` needs the logged-in user → `Depends(get_current_user)` in `app/security.py` reads the token
6. It loads cards for her traditions from the database (`models.ContentItem`)
7. It summarises what she liked before (`build_history`) and calls `services/recommender.py → rank_feed()`
8. Each card is turned into her language by `services/localize.py → pick()`
9. FastAPI checks the output shape against `schemas.FeedItemOut` and sends JSON back
10. React puts each card into a `<FeedCard>` component and shows it

If you understand these 10 steps, you understand 80% of the app. Every other feature follows the same pattern: **page → api → router → database/service → JSON → page**.

## The 3 ideas that make this project interesting

| Idea | Where | Why it matters in an interview |
|---|---|---|
| Multi-language data design (`translations` JSON) | `models.py`, `content/` | Shows you designed for scale: new languages/countries without schema changes |
| Explainable recommendation algorithm | `services/recommender.py` | Shows you can design an algorithm, test it, and explain trade-offs |
| Real-time video with WebRTC + WebSocket signaling | `routers/calls.py`, `CallContext.jsx` | Shows networking knowledge: P2P, STUN/TURN, state machines |

Next: [01 — Setup](01-setup.md)
