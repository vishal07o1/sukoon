/**
 * BottomNav — four big buttons at the bottom, like most phone apps.
 * Large icons AND words, because icons alone confuse many elders.
 */
import { NavLink } from "react-router-dom";
import { usePreferences } from "../context/PreferencesContext";

const TABS = [
  { to: "/", icon: "🪔", label: "nav.feed" },
  { to: "/library", icon: "📖", label: "nav.library" },
  { to: "/friends", icon: "👥", label: "nav.friends" },
  { to: "/settings", icon: "⚙️", label: "nav.settings" },
];

export default function BottomNav() {
  const { t } = usePreferences();
  return (
    <nav className="bottom-nav">
      {TABS.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end={tab.to === "/"} className="bottom-nav__item">
          <span className="bottom-nav__icon" aria-hidden="true">{tab.icon}</span>
          <span>{t(tab.label)}</span>
        </NavLink>
      ))}
    </nav>
  );
}
