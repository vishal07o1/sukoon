/**
 * LibraryPage — two tabs: Books (with "continue reading") and Saved verses/stories.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { booksApi, feedApi } from "../api/endpoints";
import ListenButton from "../components/ListenButton";
import TraditionBadge from "../components/TraditionBadge";
import { usePreferences } from "../context/PreferencesContext";
import { useSpeech } from "../hooks/useSpeech";

export default function LibraryPage() {
  const { t, ttsLanguage } = usePreferences();
  const navigate = useNavigate();
  const { speak, stop, speakingId } = useSpeech();

  const [tab, setTab] = useState("books");
  const [books, setBooks] = useState(null);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = tab === "books" ? booksApi.list().then(setBooks) : feedApi.liked().then(setSaved);
    load.catch(() => setError(t("error.generic")));
  }, [tab, t]);

  return (
    <div className="page">
      <div className="segmented segmented--tabs" role="tablist">
        <button role="tab" aria-selected={tab === "books"} className={tab === "books" ? "is-selected" : ""}
          onClick={() => setTab("books")}>📚 {t("library.books")}</button>
        <button role="tab" aria-selected={tab === "saved"} className={tab === "saved" ? "is-selected" : ""}
          onClick={() => setTab("saved")}>❤️ {t("library.saved")}</button>
      </div>

      {error && <p className="error">{error}</p>}

      {tab === "books" && books?.map((book) => (
        <article key={book.id} className="book-card">
          <div className="book-card__cover" aria-hidden="true">{book.cover}</div>
          <div className="book-card__body">
            <TraditionBadge tradition={book.tradition} />
            <h2>{book.title}</h2>
            <p>{book.description}</p>
            <p className="muted">{t("library.chapters", { n: book.chapter_count })}</p>
            <button className="btn btn--primary"
              onClick={() => navigate(`/read/${book.id}/${book.last_read_chapter || 1}`)}>
              {book.last_read_chapter ? t("library.continue", { n: book.last_read_chapter }) : t("library.start")}
            </button>
          </div>
        </article>
      ))}

      {tab === "saved" && saved?.length === 0 && <p className="empty">{t("library.noSaved")}</p>}
      {tab === "saved" && saved?.map((item) => (
        <article key={item.id} className="saved-card">
          <TraditionBadge tradition={item.tradition} genre={item.genre} />
          <h2>{item.title}</h2>
          <p>{item.text}</p>
          {item.source && <p className="muted">— {item.source}</p>}
          <ListenButton playing={speakingId === item.id} onStop={stop}
            onListen={() => speak(item.id, `${item.title}. ${item.text}`, ttsLanguage(item.language))} />
        </article>
      ))}
    </div>
  );
}
