# Sukoon · सुकून

**A calm, TikTok-style app where elderly people read and listen to religious texts and stories, and video-call their friends.**

Built for older readers who use phones: very large text, Hindi and English, a "Listen" button that reads everything aloud, and one-tap video calls.

| Daily feed (Hindi) | Books | Reader | Friends | Incoming call |
|---|---|---|---|---|
| ![](docs/screenshots/02_feed_hi.png) | ![](docs/screenshots/04_library.png) | ![](docs/screenshots/05_reader.png) | ![](docs/screenshots/08_friends_online.png) | ![](docs/screenshots/09_incoming_call.png) |

## Features

- **Swipe feed** of verses, prayers and stories from 6 traditions (Hindu, Sikh, Islam, Christian, Jain, Buddhist), with the original script (Sanskrit, Gurmukhi, Arabic, Pali) and a simple meaning
- **Recommendation algorithm** that learns from likes, listens and views, and takes language and country into account ([how it works](docs/05-feed-algorithm.md))
- **Book reader** with chapters, "continue reading", and text size controls
- **Listen aloud** using the phone's built-in voice (Hindi and English), slowed down for clarity
- **Friends and 1-to-1 video calls** (WebRTC), with online status and a ringing screen
- **Hindi / English** interface; new languages, countries and traditions are added through data files, with no code changes
- **Elder-friendly design**: 20–28px text, 56px+ buttons, words next to every icon, high contrast

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, plain CSS |
| Backend | Python, FastAPI, SQLAlchemy, SQLite (PostgreSQL in production) |
| Auth | bcrypt password hashing + JWT tokens |
| Real-time | WebSockets (call signaling and presence) + WebRTC (peer-to-peer video) |
| Speech | Web Speech API (text-to-speech in the browser) |
| Tests | pytest (20 API tests, including WebSocket call signaling) |

## Run it on your computer

You need **Python 3.10+** and **Node.js 18+**.

```bash
# 1. Backend (terminal 1)
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload      # http://localhost:8000/docs

# 2. Frontend (terminal 2)
cd frontend
npm install
npm run dev                        # open http://localhost:5173
```

To try a video call, open the app in two different browsers (or one normal and one private window), create two accounts, add each other as friends, and press **Video call**.

Run the tests: `cd backend && pytest`

## Project structure

```
sukoon/
├── backend/
│   ├── app/
│   │   ├── main.py                 # starts the API, loads content on startup
│   │   ├── config.py               # settings from .env
│   │   ├── database.py             # database connection
│   │   ├── models.py               # tables: User, ContentItem, Book, Chapter, Interaction, Friendship...
│   │   ├── schemas.py              # shapes of API input/output
│   │   ├── security.py             # passwords + login tokens
│   │   ├── routers/                # one file per feature: auth, feed, books, friends, calls, meta
│   │   └── services/
│   │       ├── recommender.py      # ⭐ the feed algorithm
│   │       ├── connection_manager.py  # who is online (WebSockets)
│   │       ├── content_loader.py   # copies JSON content into the database
│   │       └── localize.py         # picks the right language
│   ├── content/
│   │   ├── meta.json               # languages, countries, traditions, genres
│   │   └── traditions/*.json       # the actual verses, stories and books
│   └── tests/
├── frontend/
│   └── src/
│       ├── api/                    # talking to the backend
│       ├── context/                # shared state: login, preferences, calls
│       ├── services/webrtc.js      # video call helpers
│       ├── hooks/useSpeech.js      # read aloud
│       ├── i18n/                   # en.json, hi.json (all app text)
│       ├── components/             # FeedCard, CallOverlay, BottomNav...
│       ├── pages/                  # Welcome, Feed, Library, Reader, Friends, Settings
│       └── styles/
└── docs/                           # 📚 step-by-step guide: read this to learn how it works
```

## Learn how it works

The [`docs/`](docs/) folder explains the whole app step by step, in the order you would build it yourself:

0. [Overview: how the pieces fit](docs/00-overview.md)
1. [Setup and running](docs/01-setup.md)
2. [Database and the multi-language design](docs/02-database.md)
3. [Login: passwords and tokens](docs/03-auth.md)
4. [Content: adding traditions, countries and languages](docs/04-content.md)
5. [The feed algorithm](docs/05-feed-algorithm.md)
6. [The React frontend](docs/06-frontend.md)
7. [Video calls with WebRTC](docs/07-video-calls.md)
8. [Deploying it online](docs/08-deploy.md)
9. [Roadmap: Android app](docs/09-android.md)
10. [Rebuild it yourself: a practice plan](docs/10-rebuild-yourself.md)

## About the content

Original texts (Sanskrit, Gurmukhi, Arabic, Pali, the King James Bible) are public domain. Meanings and story retellings are original plain-language versions written for this app; they are not official translations. Before a public launch, have scholars from each tradition review the content.
