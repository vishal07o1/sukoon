/**
 * FeedPage — the TikTok-style feed. Swipe up for the next verse or story.
 *
 * How it works:
 *  1. Ask the server for 8 cards (ranked by the recommender algorithm)
 *  2. When the user is 3 cards from the end, ask for 8 more
 *     (sending the ids we already have, so we don't get them again)
 *  3. If a card stays on screen for 2 seconds we record a "view"
 *  4. Like and Listen are also recorded -> the algorithm learns
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { feedApi } from "../api/endpoints";
import FeedCard from "../components/FeedCard";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import { useSpeech } from "../hooks/useSpeech";

const VIEW_AFTER_MS = 2000;
const LOAD_MORE_WHEN_LEFT = 3;

export default function FeedPage() {
  const { user } = useAuth();
  const { t, ttsLanguage } = usePreferences();
  const { speak, stop, speakingId } = useSpeech();

  const [items, setItems] = useState([]);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState("");
  const [activeId, setActiveId] = useState(null);

  const itemsRef = useRef([]);
  const loadingRef = useRef(false);
  const viewedRef = useRef(new Set());

  const loadMore = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    try {
      const next = await feedApi.next(itemsRef.current.map((i) => i.id));
      if (next.length === 0) setFinished(true);
      itemsRef.current = [...itemsRef.current, ...next];
      setItems(itemsRef.current);
      setError("");
    } catch (err) {
      setError(err.status ? t("error.generic") : t("error.network"));
    } finally {
      loadingRef.current = false;
    }
  }, [t]);

  // start again when the user changes language or religions in Settings
  const prefsKey = `${user.language}|${user.traditions.join(",")}`;
  useEffect(() => {
    itemsRef.current = [];
    setItems([]);
    setFinished(false);
    loadMore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefsKey]);

  const onActive = useCallback((item, index) => {
    setActiveId(item.id);
    if (index >= itemsRef.current.length - LOAD_MORE_WHEN_LEFT) loadMore();
  }, [loadMore]);

  // record a "view" if the card stays on screen for 2 seconds; stop reading old card
  useEffect(() => {
    if (!activeId) return;
    if (speakingId && speakingId !== activeId) stop();
    const timer = setTimeout(() => {
      if (!viewedRef.current.has(activeId)) {
        viewedRef.current.add(activeId);
        feedApi.interact(activeId, "view").catch(() => {});
      }
    }, VIEW_AFTER_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  const onListen = (item) => {
    speak(item.id, `${item.title}. ${item.text}`, ttsLanguage(item.language));
    feedApi.interact(item.id, "listen").catch(() => {});
  };

  const onLike = async (item) => {
    const flip = (liked) =>
      setItems((list) => (itemsRef.current = list.map((i) => (i.id === item.id ? { ...i, liked } : i))));
    flip(!item.liked); // update the screen immediately
    try {
      const { liked } = await feedApi.interact(item.id, "like");
      flip(liked);
    } catch {
      flip(item.liked); // undo if it failed
    }
  };

  return (
    <div className="feed">
      {items.map((item, index) => (
        <FeedCard
          key={item.id}
          item={item}
          index={index}
          isFirst={index === 0}
          speaking={speakingId === item.id}
          onActive={onActive}
          onListen={onListen}
          onStop={stop}
          onLike={onLike}
        />
      ))}

      {items.length === 0 && !finished && !error && <div className="feed-card feed-card--message">{t("feed.loading")}</div>}

      {error && (
        <div className="feed-card feed-card--message">
          <p>{error}</p>
          <button className="btn btn--primary" onClick={loadMore}>↻</button>
        </div>
      )}

      {finished && (
        <div className="feed-card feed-card--message">
          <h2>{t("feed.endTitle")}</h2>
          <p>{t("feed.endText")}</p>
        </div>
      )}
    </div>
  );
}
