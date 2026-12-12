"""
localize.py — pick the right language from a `translations` dict.

    translations = {"en": {...}, "hi": {...}}
    pick(translations, "hi")  -> ("hi", {...hindi...})
    pick(translations, "pa")  -> ("en", {...english...})   # no Punjabi yet, fall back
"""
FALLBACK_LANGUAGE = "en"


def pick(translations: dict, language: str) -> tuple[str, dict]:
    if language in translations:
        return language, translations[language]
    if FALLBACK_LANGUAGE in translations:
        return FALLBACK_LANGUAGE, translations[FALLBACK_LANGUAGE]
    # last resort: whatever language exists
    first = next(iter(translations))
    return first, translations[first]
