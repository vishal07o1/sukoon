/**
 * TraditionPicker — big tap-to-select chips for choosing religions.
 * Used on the sign-up screen and in Settings.
 */
import { localName } from "../i18n";
import { usePreferences } from "../context/PreferencesContext";

export default function TraditionPicker({ value, onChange }) {
  const { meta, language } = usePreferences();
  if (!meta) return null;

  const toggle = (id) =>
    onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <div className="chip-grid" role="group">
      {meta.traditions.map((tr) => {
        const selected = value.includes(tr.id);
        return (
          <button
            key={tr.id}
            type="button"
            className={`chip ${selected ? "is-selected" : ""}`}
            style={{ "--chip-color": tr.color }}
            aria-pressed={selected}
            onClick={() => toggle(tr.id)}
          >
            <span className="chip__icon" aria-hidden="true">{tr.icon}</span>
            {localName(tr.name, language)}
            {selected && <span className="chip__tick" aria-hidden="true">✓</span>}
          </button>
        );
      })}
    </div>
  );
}
