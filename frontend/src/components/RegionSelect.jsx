/**
 * RegionSelect — choose your country. The list comes from meta.json,
 * so adding a country there adds it here automatically.
 */
import { localName } from "../i18n";
import { usePreferences } from "../context/PreferencesContext";

export default function RegionSelect({ id, value, onChange }) {
  const { meta, language } = usePreferences();
  return (
    <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
      {meta?.regions.map((r) => (
        <option key={r.code} value={r.code}>
          {localName(r.name, language)}
        </option>
      ))}
    </select>
  );
}
