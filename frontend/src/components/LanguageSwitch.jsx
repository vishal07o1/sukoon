/**
 * LanguageSwitch — two big buttons: हिन्दी | English
 */
import { usePreferences } from "../context/PreferencesContext";

export default function LanguageSwitch({ value, onChange }) {
  const { meta } = usePreferences();
  const languages = meta?.languages ?? [
    { code: "hi", name: "हिन्दी" },
    { code: "en", name: "English" },
  ];
  return (
    <div className="segmented" role="group">
      {languages.map((l) => (
        <button
          key={l.code}
          type="button"
          className={value === l.code ? "is-selected" : ""}
          aria-pressed={value === l.code}
          onClick={() => onChange(l.code)}
        >
          {l.name}
        </button>
      ))}
    </div>
  );
}
