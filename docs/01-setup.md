# Step 1 — Setup and running

## Backend

```bash
cd backend
python -m venv .venv                 # a private box of Python packages for this project
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                 # optional: change settings
uvicorn app.main:app --reload
```

- `uvicorn` is the web server; `app.main:app` means "the variable `app` inside `app/main.py`".
- `--reload` restarts the server when you save a file.
- Open **http://localhost:8000/docs**. FastAPI builds this page automatically from your code. You can register, copy the token, click **Authorize**, and try every endpoint. Use it a lot while learning.

The first start creates `sukoon.db` (a SQLite file) and loads all content. Delete the file to start fresh.

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. Vite serves the React app and forwards every `/api/...` request to port 8000 (see `vite.config.js` → `proxy`). So in development the browser only sees one address and there are no CORS problems.

## Tests

```bash
cd backend
pytest -v
```

`tests/conftest.py` points the app at a temporary database, so tests never touch your real data. Try breaking something (e.g. change a weight in `recommender.py`) and watch a test fail. That's how you learn what each test protects.

## Try a video call locally

Video calls need two users. Open http://localhost:5173 in Chrome and in a private window (or another browser), make two accounts, add each other on the **Friends** tab, and press **Video call**. The browser will ask for camera permission.

> Camera access only works on `localhost` or on `https://` sites. This is a browser rule.

Next: [02 — Database](02-database.md)
