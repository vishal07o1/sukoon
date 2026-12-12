/**
 * PreferencesContext — language, text size and the app "meta" lists.
 *
 *   const { t, language, meta, textSize } = usePreferences();
 *   t("feed.listen")  ->  "सुनें" or "Listen"
 *
 * Language comes from the logged-in user's profile. Before login, it comes from
 * the language button on the welcome screen (saved in localStorage).
 */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { metaApi } from "../api/endpoints";
import { translate } from "../i18n";
import { useAuth } from "./AuthContext";

const PreferencesContext = createContext(null);
const LANG_KEY = "sukoon.language";
const SIZE_KEY = "sukoon.textSize";

// text size -> base font size in px (everything else in CSS uses "rem", so it all scales)
export const TEXT_SIZES = { small: 20, medium: 24, large: 28 };

export function PreferencesProvider({ children }) {
  const { user } = useAuth();
  const [localLanguage, setLocalLanguage] = useState(localStorage.getItem(LANG_KEY) || "hi");
  const [textSize, setTextSizeState] = useState(localStorage.getItem(SIZE_KEY) || "medium");
  const [meta, setMeta] = useState(null);

  const language = user?.language || localLanguage;

  useEffect(() => {
    metaApi.get().then(setMeta).catch(() => setMeta(null));
  }, []);

  // apply text size to the whole page
  useEffect(() => {
    document.documentElement.style.fontSize = `${TEXT_SIZES[textSize]}px`;
  }, [textSize]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const chooseLanguage = (code) => {
    localStorage.setItem(LANG_KEY, code);
    setLocalLanguage(code);
  };

  const setTextSize = (size) => {
    localStorage.setItem(SIZE_KEY, size);
    setTextSizeState(size);
  };

  const t = useCallback((key, vars) => translate(language, key, vars), [language]);

  /** e.g. ttsLanguage() -> "hi-IN", used by the Listen button */
  const ttsLanguage = (code = language) =>
    meta?.languages.find((l) => l.code === code)?.tts || code;

  return (
    <PreferencesContext.Provider
      value={{ language, chooseLanguage, textSize, setTextSize, meta, t, ttsLanguage }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export const usePreferences = () => useContext(PreferencesContext);
