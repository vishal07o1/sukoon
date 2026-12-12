/**
 * main.jsx — the starting point. Wraps the app in "providers" (shared state):
 *   Router -> Auth (who is logged in) -> Preferences (language, text size) -> App
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { PreferencesProvider } from "./context/PreferencesContext";
import "./styles/global.css";
import "./styles/feed.css";
import "./styles/pages.css";
import "./styles/call.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PreferencesProvider>
          <App />
        </PreferencesProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
