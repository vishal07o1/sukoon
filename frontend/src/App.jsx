/**
 * App.jsx — decides which screen to show.
 *
 * Not logged in -> WelcomePage
 * Logged in     -> pages + bottom navigation + call overlay (calls can come on any page)
 */
import { Navigate, Route, Routes } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import CallOverlay from "./components/CallOverlay";
import { useAuth } from "./context/AuthContext";
import { CallProvider } from "./context/CallContext";
import FeedPage from "./pages/FeedPage";
import FriendsPage from "./pages/FriendsPage";
import LibraryPage from "./pages/LibraryPage";
import ReaderPage from "./pages/ReaderPage";
import SettingsPage from "./pages/SettingsPage";
import WelcomePage from "./pages/WelcomePage";

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <div className="splash"><img src="/favicon.svg" alt="Sukoon" /></div>;
  if (!user) return <WelcomePage />;

  return (
    <CallProvider>
      <div className="app-shell">
        <main className="app-main">
          <Routes>
            <Route path="/" element={<FeedPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/read/:bookId/:chapter" element={<ReaderPage />} />
            <Route path="/friends" element={<FriendsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <BottomNav />
        <CallOverlay />
      </div>
    </CallProvider>
  );
}
