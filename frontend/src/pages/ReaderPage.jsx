/**
 * ReaderPage — read one chapter. Big text, Listen button, Previous/Next.
 * The URL holds the place: /read/<book id>/<chapter number>
 */
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { booksApi } from "../api/endpoints";
import ListenButton from "../components/ListenButton";
import { TEXT_SIZES, usePreferences } from "../context/PreferencesContext";
import { useSpeech } from "../hooks/useSpeech";

const SIZE_ORDER = Object.keys(TEXT_SIZES); // ["small", "medium", "large"]

export default function ReaderPage() {
  const { bookId, chapter } = useParams();
  const number = Number(chapter);
  const navigate = useNavigate();
  const { t, ttsLanguage, textSize, setTextSize } = usePreferences();
  const { speak, stop, speakingId } = useSpeech();

  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    stop();
    setData(null);
    booksApi.chapter(bookId, number)
      .then((d) => { setData(d); window.scrollTo(0, 0); })
      .catch(() => setError(t("error.generic")));
  }, [bookId, number, stop, t]);

  const changeSize = (step) => {
    const i = SIZE_ORDER.indexOf(textSize) + step;
    if (i >= 0 && i < SIZE_ORDER.length) setTextSize(SIZE_ORDER[i]);
  };

  if (error) return <div className="page"><p className="error">{error}</p></div>;
  if (!data) return <div className="page"><p className="muted">{t("feed.loading")}</p></div>;

  const isLast = number >= data.total_chapters;
  const listenId = `${bookId}-${number}`;

  return (
    <div className="page reader">
      <div className="reader__top">
        <Link to="/library" className="btn btn--ghost">← {t("reader.back")}</Link>
        <div className="reader__size" role="group" aria-label={t("settings.textSize")}>
          <button className="btn btn--ghost" onClick={() => changeSize(-1)} aria-label="smaller text">A−</button>
          <button className="btn btn--ghost" onClick={() => changeSize(1)} aria-label="bigger text">A+</button>
        </div>
      </div>

      <p className="muted">{data.book_title} · {t("reader.chapterOf", { n: number, total: data.total_chapters })}</p>
      <h1 className="reader__title">{data.title}</h1>

      <ListenButton playing={speakingId === listenId} onStop={stop}
        onListen={() => speak(listenId, `${data.title}. ${data.text}`, ttsLanguage(data.language))} />

      <div className="reader__text">
        {data.text.split("\n").map((para, i) => <p key={i}>{para}</p>)}
      </div>

      {isLast && <p className="reader__finished">{t("reader.finished")}</p>}

      <div className="reader__nav">
        <button className="btn btn--secondary" disabled={number <= 1}
          onClick={() => navigate(`/read/${bookId}/${number - 1}`)}>← {t("reader.prev")}</button>
        {isLast ? (
          <Link className="btn btn--primary" to="/library">{t("reader.back")}</Link>
        ) : (
          <button className="btn btn--primary" onClick={() => navigate(`/read/${bookId}/${number + 1}`)}>
            {t("reader.next")} →
          </button>
        )}
      </div>
    </div>
  );
}
