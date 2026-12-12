/**
 * i18n — "internationalisation": showing the app in many languages.
 *
 * Every visible sentence has a key like "feed.listen".
 * en.json and hi.json map that key to the sentence in each language.
 *
 * To add a new language (e.g. Punjabi):
 *   1. copy en.json to pa.json and translate the right-hand side
 *   2. import it below and add it to DICTIONARIES
 *   3. add {"code": "pa", ...} to backend/content/meta.json
 */
import en from "./en.json";
import hi from "./hi.json";

const DICTIONARIES = { en, hi };

export function translate(language, key, vars = {}) {
  const dict = DICTIONARIES[language] || en;
  let text = dict[key] ?? en[key] ?? key; // fall back to English, then to the key itself
  for (const [name, value] of Object.entries(vars)) {
    text = text.replaceAll(`{${name}}`, value);
  }
  return text;
}

/** Picks the right language from {"en": "...", "hi": "..."} objects in meta.json */
export function localName(names, language) {
  return names?.[language] ?? names?.en ?? "";
}
