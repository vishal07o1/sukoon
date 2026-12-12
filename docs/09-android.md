# Step 9 — Roadmap: the Android app

The backend is a normal JSON API, so **the Android app reuses it unchanged**. Only the screens are new.

## Two ways to build it

| | Option A: Capacitor (recommended first) | Option B: React Native |
|---|---|---|
| What | Wraps the **existing** React app in an Android app | Rewrites the screens with native components |
| Code reuse | ~95% | API layer, i18n files, logic ideas |
| Time | Days | Weeks |
| Feel | Very good for this kind of app | Most native |
| Video calls | WebRTC works in Android WebView | `react-native-webrtc` |

**Plan:** ship Option A to the Play Store first (fast, real users), and learn React Native later if needed.

## Option A in steps

```bash
cd frontend
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init Sukoon com.vishal.sukoon --web-dir dist
npm run build
npx cap add android
npx cap open android        # opens Android Studio → Run on a phone
```

Then:
1. **Permissions** in `android/app/src/main/AndroidManifest.xml`: `INTERNET`, `CAMERA`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`.
2. **API address**: set `VITE_API_URL` to your deployed backend before `npm run build`. The phone can't reach `localhost` on your laptop.
3. **Text-to-speech**: the WebView supports `speechSynthesis` on most phones. For reliability use the `@capacitor-community/text-to-speech` plugin and switch inside `useSpeech.js` only. That's why it's a separate hook.

## Features that need native Android

| Feature | How |
|---|---|
| Ring even when the app is closed | Firebase Cloud Messaging: backend sends a push when `call-offer` is sent to an offline user; the app shows a full-screen incoming-call notification |
| Daily verse reminder at 7am | `@capacitor/local-notifications` |
| Offline reading | Cache books in `@capacitor/preferences` or SQLite |
| Bigger system font support | Respect Android's font scale (already works because the app uses rem) |

## Backend changes needed for Android

- `POST /api/devices` to save each phone's FCM push token (new table `devices(user_id, token)`).
- In `calls.py`: when `manager.send()` returns `False` for a `call-offer`, send a push notification instead of `call-unavailable`.

Next: [10 — Rebuild it yourself](10-rebuild-yourself.md)
