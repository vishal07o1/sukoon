/**
 * WelcomePage — first screen: choose language, then log in or create an account.
 */
import { useState } from "react";
import LanguageSwitch from "../components/LanguageSwitch";
import RegionSelect from "../components/RegionSelect";
import TraditionPicker from "../components/TraditionPicker";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";

export default function WelcomePage() {
  const { login, register } = useAuth();
  const { t, language, chooseLanguage } = usePreferences();

  const [mode, setMode] = useState("register"); // "register" | "login"
  const [form, setForm] = useState({ display_name: "", username: "", password: "", traditions: [], region: "IN" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const update = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(form.username.trim(), form.password);
      else await register({ ...form, username: form.username.trim(), language });
    } catch (err) {
      setError(err.status ? err.message : t("error.network"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="welcome">
      <header className="welcome__header">
        <img src="/favicon.svg" alt="" className="welcome__logo" />
        <h1>{t("app.name")}</h1>
        <p>{t("app.tagline")}</p>
      </header>

      <section className="panel">
        <h2 className="panel__title">{t("welcome.chooseLanguage")}</h2>
        <LanguageSwitch value={language} onChange={chooseLanguage} />
      </section>

      <form className="panel" onSubmit={submit}>
        {mode === "register" && (
          <label className="field">
            <span>{t("welcome.yourName")}</span>
            <input className="input" required value={form.display_name}
              onChange={(e) => update("display_name")(e.target.value)} autoComplete="name" />
          </label>
        )}

        <label className="field">
          <span>{t("welcome.username")}</span>
          <input className="input" required value={form.username} autoCapitalize="none"
            autoComplete="username" pattern="[A-Za-z0-9_]{3,30}"
            onChange={(e) => update("username")(e.target.value)} />
          {mode === "register" && <small>{t("welcome.usernameHint")}</small>}
        </label>

        <label className="field">
          <span>{t("welcome.password")}</span>
          <input className="input" type="password" required minLength={6} value={form.password}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            onChange={(e) => update("password")(e.target.value)} />
          {mode === "register" && <small>{t("welcome.passwordHint")}</small>}
        </label>

        {mode === "register" && (
          <>
            <div className="field">
              <span>{t("welcome.chooseTraditions")}</span>
              <small>{t("welcome.traditionsHint")}</small>
              <TraditionPicker value={form.traditions} onChange={update("traditions")} />
            </div>
            <label className="field">
              <span>{t("welcome.chooseRegion")}</span>
              <RegionSelect value={form.region} onChange={update("region")} />
            </label>
          </>
        )}

        {error && <p className="error" role="alert">{error}</p>}

        <button className="btn btn--primary btn--block" disabled={busy}>
          {mode === "login" ? t("welcome.login") : t("welcome.start")}
        </button>
        <button type="button" className="btn btn--link"
          onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
          {mode === "login" ? t("welcome.register") : t("welcome.haveAccount")}
        </button>
      </form>
    </div>
  );
}
