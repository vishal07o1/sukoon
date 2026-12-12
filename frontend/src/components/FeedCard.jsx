/**
 * FeedCard — one full-screen card in the swipe feed.
 *
 * It uses an IntersectionObserver to notice when it is on screen
 * (more than 60% visible) and tells the FeedPage via onActive().
 */
import { useEffect, useRef } from "react";
import { usePreferences } from "../context/PreferencesContext";
import ListenButton from "./ListenButton";
import TraditionBadge, { useTradition } from "./TraditionBadge";

export default function FeedCard({ item, index, isFirst, speaking, onActive, onListen, onStop, onLike }) {
  const { t } = usePreferences();
  const tradition = useTradition(item.tradition);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && onActive(item, index),
      { threshold: 0.6 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [item, index, onActive]);

  return (
    <section ref={ref} className="feed-card" style={{ "--tradition-color": tradition?.color || "#1F5F5B" }}>
      <div className="feed-card__inner">
        <TraditionBadge tradition={item.tradition} genre={item.genre} />
        <h2 className="feed-card__title">{item.title}</h2>

        {item.original && (
          <p className="feed-card__original" dir="auto">
            {item.original}
          </p>
        )}
        <p className="feed-card__text">{item.text}</p>
        {item.source && <p className="feed-card__source">— {item.source}</p>}

        <div className="feed-card__actions">
          <ListenButton playing={speaking} onListen={() => onListen(item)} onStop={onStop} />
          <button
            type="button"
            className={`btn btn--like ${item.liked ? "is-liked" : ""}`}
            aria-pressed={item.liked}
            onClick={() => onLike(item)}
          >
            <span aria-hidden="true">{item.liked ? "❤️" : "🤍"}</span> {item.liked ? t("feed.liked") : t("feed.like")}
          </button>
        </div>

        {isFirst && <p className="feed-card__hint">⬆ {t("feed.swipeHint")}</p>}
      </div>
    </section>
  );
}
