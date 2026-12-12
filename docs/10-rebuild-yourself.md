# Step 10 — Rebuild it yourself: a practice plan

Reading code isn't the same as being able to write it. Rebuild Sukoon in a new empty folder, **one step per day**, looking at this repo only when stuck. Each day ends with something that runs.

| Day | Build | Done when… | Read |
|---|---|---|---|
| 1 | FastAPI hello world + `/api/health` | `/docs` page opens | 01 |
| 2 | `database.py` + `User` model + register/login without tokens | user saved in SQLite | 02 |
| 3 | bcrypt + JWT + `get_current_user` | `/auth/me` returns 401 without a token | 03 |
| 4 | `ContentItem` model + loader for **one** JSON file | `/api/feed` returns all cards | 04 |
| 5 | `translations` + `pick()` + user language | Hindi user gets Hindi | 02, 04 |
| 6 | `Interaction` model + like/view endpoint | likes saved | 05 |
| 7 | `recommender.py`: start with only genre + seen | liked genres rise to the top | 05 |
| 8 | Add language/region/tradition/random weights + `diversify` + `explain` | write 3 tests for it | 05 |
| 9 | React + Vite, `api/client.js`, Welcome page | can register from the browser | 06 |
| 10 | Feed page with scroll-snap + FeedCard | swipe works | 06 |
| 11 | i18n (`t()`), Listen button (`useSpeech`) | app switches language; reads aloud | 06 |
| 12 | Books + Reader + reading progress | "continue chapter 2" works | — |
| 13 | Friends: requests, accept, list | two users become friends | — |
| 14 | WebSocket + `ConnectionManager` + presence | green dot appears live | 07 |
| 15 | Call signaling + WebRTC in CallContext | first video call 🎉 | 07 |
| 16 | Deploy | live link works on your phone | 08 |

## Questions an interviewer may ask (answer them out loud)

1. Why does the video not go through your server? What is STUN, and when do you need TURN?
2. Your `ConnectionManager` is a Python dict. What breaks with 3 server instances, and how would you fix it?
3. Why store translations as JSON instead of columns? What's the downside?
4. Walk me through your feed algorithm. How would you know if a change made it better?
5. How do you stop someone from calling a stranger?
6. Why bcrypt and not SHA-256 for passwords?
7. What happens if an ICE candidate arrives before the answer?
8. How did you design for elderly users? (font scaling with rem, 56px targets, text + icons, read aloud, 30-day login)

If you can answer all 8 in your own words, you own this project.
