/**
 * TraditionBadge — small coloured label like "🕉️ Hindu · Wisdom".
 * Colours and names come from backend/content/meta.json.
 */
import { localName } from "../i18n";
import { usePreferences } from "../context/PreferencesContext";

export function useTradition(id) {
  const { meta } = usePreferences();
  return meta?.traditions.find((t) => t.id === id);
}

export default function TraditionBadge({ tradition, genre }) {
  const { meta, language } = usePreferences();
  const info = useTradition(tradition);
  if (!info) return null;
  const genreName = genre ? localName(meta.genres[genre], language) : null;
  return (
    <span className="badge" style={{ "--badge-color": info.color }}>
      <span aria-hidden="true">{info.icon}</span> {localName(info.name, language)}
      {genreName && <> · {genreName}</>}
    </span>
  );
}
