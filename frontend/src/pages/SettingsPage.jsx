/**
 * SettingsPage — name, language, religions, country, text size, log out.
 * Language and text size change instantly; the rest is saved with the button.
 */
import { useState } from "react";
import LanguageSwitch from "../components/LanguageSwitch";
import RegionSelect from "../components/RegionSelect";
import TraditionPicker from "../components/TraditionPicker";
import { useAuth } from "../context/AuthContext";
import { TEXT_SIZES, usePreferences } from "../context/PreferencesContext";

export default function SettingsPage() {
  const { user, updateMe, logout } = useAuth();
  const { t, textSize, setTextSize } = usePreferences();

  const [form, setForm] = useState({
    display_name: user.display_name, traditions: user.traditions, region: user.region,
  });
  const [status, setStatus] = useState("");

  const save = async (event) => {
    event.preventDefault();
    try {
      await updateMe(form);
      setStatus(t("settings.saved"));
    } catch {
      setStatus(t("error.generic"));
    }
    setTimeout(() => setStatus(""), 3000);
  };

  return (
    <div className="page">
      <h1>{t("settings.title")}</h1>

      <section className="panel">
        <h2 className="panel__title">{t("settings.language")}</h2>
        <LanguageSwitch value={user.language} onChange={(language) => updateMe({ language })} />
      </section>

      <section className="panel">
        <h2 className="panel__title">{t("settings.textSize")}</h2>
        <div className="segmented">
          {Object.keys(TEXT_SIZES).map((size) => (
            <button key={size} className={textSize === size ? "is-selected" : ""} aria-pressed={textSize === size}
              onClick={() => setTextSize(size)} style={{ fontSize: `${TEXT_SIZES[size] / 24}rem` }}>
              {t(`settings.${size}`)}
            </button>
          ))}
        </div>
      </section>

      <form className="panel" onSubmit={save}>
        <label className="field">
          <span>{t("settings.name")}</span>
          <input className="input" required value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })} />
        </label>
        <div className="field">
          <span>{t("settings.traditions")}</span>
          <small>{t("welcome.traditionsHint")}</small>
          <TraditionPicker value={form.traditions} onChange={(traditions) => setForm({ ...form, traditions })} />
        </div>
        <label className="field">
          <span>{t("settings.region")}</span>
          <RegionSelect value={form.region} onChange={(region) => setForm({ ...form, region })} />
        </label>
        <button className="btn btn--primary btn--block">{t("settings.save")}</button>
        {status && <p className="success" role="status">{status}</p>}
      </form>

      <button className="btn btn--secondary btn--block" onClick={logout}>{t("settings.logout")}</button>
    </div>
  );
}
