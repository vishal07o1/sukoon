# Step 8 — Deploying it online (free)

A live link on your resume matters more than anything else. Plan:

```
Frontend  → Vercel   (https://sukoon.vercel.app)
Backend   → Render   (https://sukoon-api.onrender.com)
Database  → Neon or Render PostgreSQL (free)
```

## 1. Database (Neon)

1. Sign up at https://neon.tech → create a project → copy the connection string (`postgresql://...`).
2. That's it. `config.py` converts it to the format SQLAlchemy needs.

> Why not SQLite on Render? Render's free disk is wiped on every deploy and restart, so users would disappear.

## 2. Backend (Render)

1. https://render.com → **New → Web Service** → connect your GitHub repo `sukoon`.
2. Settings:
   - Root directory: `backend`
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Environment variables:
   - `DATABASE_URL` = your Neon string
   - `SECRET_KEY` = a long random string (`python -c "import secrets; print(secrets.token_hex(32))"`)
   - `CORS_ORIGINS` = `https://sukoon.vercel.app` (your frontend URL; add it after step 3)
4. Deploy, then open `https://<your-api>.onrender.com/api/health` → `{"status": "ok"}`.

> The free plan sleeps after 15 minutes without visits; the first request then takes ~30s. That's fine for a portfolio.

## 3. Frontend (Vercel)

1. https://vercel.com → **Add New Project** → import `sukoon`.
2. Root directory: `frontend`. Framework: Vite (auto-detected).
3. Environment variable: `VITE_API_URL` = `https://<your-api>.onrender.com`
4. Deploy. (`frontend/vercel.json` is already included: it tells Vercel to serve `index.html` for every URL, so refreshing `/friends` doesn't give a 404.)

5. Go back to Render and set `CORS_ORIGINS` to the Vercel URL.

## 4. Check everything

- Register on your phone and on your laptop, add each other, and make a video call over mobile data.
- If the call connects on Wi-Fi but not on mobile data, you need a TURN server (see [07](07-video-calls.md)).

## 5. Put it on your resume

> **Sukoon**: Multilingual devotional content app for elderly users | React, FastAPI, WebRTC, PostgreSQL
> - Built a TikTok-style feed with an explainable recommendation algorithm (weighted scoring on language, region, genre and tradition affinity, recency penalty, diversity re-ranking)
> - Implemented 1-to-1 video calling with WebRTC and WebSocket signaling, including presence, busy/timeout handling and reconnection
> - Designed a schema-free localisation model (JSON translations) supporting new languages and regions without migrations; 20 pytest tests

Next: [09 — Android](09-android.md)
