/**
 * ListenButton — one big button: "Listen" when quiet, "Stop" while reading aloud.
 */
import { usePreferences } from "../context/PreferencesContext";

export default function ListenButton({ playing, onListen, onStop }) {
  const { t } = usePreferences();
  return (
    <button
      type="button"
      className={`btn btn--listen ${playing ? "is-playing" : ""}`}
      onClick={playing ? onStop : onListen}
      aria-pressed={playing}
    >
      <span aria-hidden="true">{playing ? "⏹" : "🔊"}</span> {playing ? t("feed.stop") : t("feed.listen")}
    </button>
  );
}
