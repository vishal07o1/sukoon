# Step 4 — Content: adding traditions, countries and languages

Files: `backend/content/meta.json`, `backend/content/traditions/*.json`, `backend/app/services/content_loader.py`

## How content gets into the app

```
content/traditions/hindu.json ──┐
content/traditions/sikh.json  ──┼──► content_loader.seed_content() ──► database ──► API
...                             ┘         (runs on every server start)
```

`seed_content` does an **upsert**: if a card with that `id` exists it is updated, otherwise inserted. So to fix a typo: edit the JSON, restart the server. Done.

## Format of a tradition file

```json
{
  "tradition": "hindu",
  "regions": ["IN", "NP", "global"],          // default countries for everything below
  "feed": [
    {
      "id": "hindu-gita-2-47",                // unique, never change it once live (likes point to it)
      "kind": "verse",                        // verse | prayer | story | teaching
      "genre": "wisdom",                      // wisdom | devotion | comfort | family | story
      "original": "कर्मण्येवाधिकारस्ते ...",     // optional, shown in big text
      "translations": {
        "en": {"title": "...", "text": "...", "source": "..."},
        "hi": {"title": "...", "text": "...", "source": "..."}
      }
    }
  ],
  "books": [
    {
      "id": "hindu-ramayana-stories",
      "cover": "🏹",
      "translations": {"en": {"title": "...", "description": "..."}, "hi": {...}},
      "chapters": [ {"translations": {"en": {"title": "...", "text": "..."}, "hi": {...}}} ]
    }
  ]
}
```

## Recipe: add a new country (e.g. Malaysia)

1. `meta.json` → `regions`: add `{"code": "MY", "name": {"en": "Malaysia", "hi": "मलेशिया"}}`
2. In tradition files, add `"MY"` to the `regions` of cards that are popular there.
3. Restart. Malaysia appears in the sign-up dropdown, and the algorithm gives those cards a region bonus for Malaysian users.

## Recipe: add a new language (e.g. Punjabi `pa`)

1. `meta.json` → `languages`: add `{"code": "pa", "name": "ਪੰਜਾਬੀ", "tts": "pa-IN"}`
2. Frontend: copy `src/i18n/en.json` to `src/i18n/pa.json`, translate the values, and import it in `src/i18n/index.js`.
3. Add `"pa": {...}` translations to content gradually. Cards without Punjabi still work: they fall back to English, and the algorithm prefers cards that do have Punjabi (`language` weight).

## Recipe: add a new tradition (e.g. Zoroastrian)

1. `meta.json` → `traditions`: add `{"id": "zoroastrian", "icon": "🔥", "color": "#A0522D", "name": {...}}`
2. Create `content/traditions/zoroastrian.json` in the format above.
3. Restart. It appears as a choice on sign-up and in Settings.

## A note on accuracy and respect

Religious content matters deeply to people. The meanings in this repo are simple original renderings, labelled "(simple meaning)" or "(retold)". Before a public launch, ask a knowledgeable person from each community to review their tradition's file. The JSON format makes that easy for non-programmers.

Next: [05 — The feed algorithm](05-feed-algorithm.md)
