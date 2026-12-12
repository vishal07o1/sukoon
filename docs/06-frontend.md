# Step 6 — The React frontend

Folder: `frontend/src/`

## How the folders divide the work

```
main.jsx        starts React, wraps everything in providers
App.jsx         logged out → WelcomePage, logged in → pages + nav + call overlay
api/            ONLY place that knows backend URLs
context/        shared state that many screens need
hooks/          reusable logic (read aloud)
services/       non-React helpers (WebRTC)
i18n/           every visible sentence, per language
components/     small reusable pieces (FeedCard, ListenButton...)
pages/          one file per screen
styles/         CSS
```

**Rule of thumb:** pages are thin. They use components for looks, context for shared state and `api/` for data.

## Providers (context): shared state without passing props everywhere

```jsx
<BrowserRouter>            // URLs → pages
  <AuthProvider>           // user, login(), logout()
    <PreferencesProvider>  // t(), language, text size, meta lists
      <App />              //   └ <CallProvider> only when logged in
```

Any component can call `useAuth()`, `usePreferences()` or `useCall()`. Order matters: Preferences needs the user's language, so it sits inside Auth.

## Translations: `t("feed.listen")`

`i18n/en.json` and `i18n/hi.json` hold the same keys. `t()` comes from `usePreferences()` and uses the logged-in user's language. Changing the language in Settings updates the user on the server; React re-renders and every `t()` returns the new language instantly.

## Text size for elders

`PreferencesContext` sets `document.documentElement.style.fontSize` to 20, 24 or 28px. All CSS uses **rem** (1rem = that size), so **one number scales the whole app**: text, buttons and spacing.

## The swipe feed with zero libraries

`styles/feed.css`:

```css
.feed      { overflow-y: auto; scroll-snap-type: y mandatory; }
.feed-card { height: 100%;     scroll-snap-align: start; }
```

The browser itself makes each card snap into place. `FeedCard.jsx` uses an **IntersectionObserver** ("tell me when this element is 60% visible") to know which card is on screen, so the page can record views and load more cards.

## Read aloud: `hooks/useSpeech.js`

The browser's built-in `speechSynthesis`: free, no server, works offline on most phones. Text is split into sentences (some browsers stop after ~15s of one long utterance), and the rate is 0.85 for clarity. The voice language comes from `meta.json` (`"tts": "hi-IN"`).

## Things to notice in the code

- **Optimistic UI** (`FeedPage.onLike`): the heart turns red immediately and is undone only if the server fails. The app feels fast on slow networks.
- **useRef vs useState**: `useState` re-draws the screen; `useRef` stores values that event handlers need right now without re-drawing (e.g. `loadingRef` prevents loading the same page twice).
- **Errors**: `api/client.js` turns server errors into `ApiError` with a readable message, and pages show it in large red text.

Next: [07 — Video calls](07-video-calls.md)
