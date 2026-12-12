/**
 * FriendsPage — my username, add a friend, friend requests, friends list with Video call.
 */
import { useCallback, useEffect, useState } from "react";
import { friendsApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useCall } from "../context/CallContext";
import { usePreferences } from "../context/PreferencesContext";

export default function FriendsPage() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const { startCall, presence } = useCall();

  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState({ text: "", error: false });

  const refresh = useCallback(async () => {
    try {
      const [f, r] = await Promise.all([friendsApi.list(), friendsApi.requests()]);
      setFriends(f);
      setRequests(r);
    } catch {
      setMessage({ text: t("error.network"), error: true });
    }
  }, [t]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 30_000); // check for new requests every 30s
    return () => clearInterval(timer);
  }, [refresh]);

  const addFriend = async (event) => {
    event.preventDefault();
    try {
      const { status } = await friendsApi.send(username);
      setMessage({ text: status === "accepted" ? t("friends.nowFriends") : t("friends.requestSent"), error: false });
      setUsername("");
      refresh();
    } catch (err) {
      setMessage({ text: err.message, error: true });
    }
  };

  const respond = async (request, accept) => {
    await (accept ? friendsApi.accept(request.id) : friendsApi.decline(request.id));
    refresh();
  };

  const remove = async (friend) => {
    if (!window.confirm(t("friends.confirmRemove", { name: friend.display_name }))) return;
    await friendsApi.remove(friend.id);
    refresh();
  };

  // live presence from the WebSocket wins over the (older) value from the list
  const isOnline = (friend) => presence[friend.id] ?? friend.online;
  const sorted = [...friends].sort((a, b) => isOnline(b) - isOnline(a));

  return (
    <div className="page">
      <section className="panel panel--highlight">
        <p className="muted">{t("friends.myUsername")}</p>
        <p className="my-username">{user.username}</p>
        <p>{t("friends.shareHint")}</p>
      </section>

      <form className="panel" onSubmit={addFriend}>
        <h2 className="panel__title">{t("friends.addFriend")}</h2>
        <div className="row">
          <input className="input" required value={username} autoCapitalize="none"
            placeholder={t("friends.addPlaceholder")} aria-label={t("friends.addPlaceholder")}
            onChange={(e) => setUsername(e.target.value)} />
          <button className="btn btn--primary">{t("friends.send")}</button>
        </div>
        {message.text && <p className={message.error ? "error" : "success"} role="status">{message.text}</p>}
      </form>

      {requests.length > 0 && (
        <section className="panel">
          <h2 className="panel__title">{t("friends.requests")}</h2>
          {requests.map((r) => (
            <div key={r.id} className="person">
              <div className="person__avatar" aria-hidden="true">{r.sender.display_name.charAt(0)}</div>
              <div className="person__info"><strong>{r.sender.display_name}</strong><small>@{r.sender.username}</small></div>
              <div className="person__actions">
                <button className="btn btn--accept btn--small" onClick={() => respond(r, true)}>{t("friends.accept")}</button>
                <button className="btn btn--ghost btn--small" onClick={() => respond(r, false)}>{t("friends.decline")}</button>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="panel">
        <h2 className="panel__title">{t("friends.yourFriends")}</h2>
        {friends.length === 0 && <p className="empty">{t("friends.noFriends")}</p>}
        {sorted.map((f) => {
          const online = isOnline(f);
          return (
            <div key={f.id} className="person">
              <div className={`person__avatar ${online ? "is-online" : ""}`} aria-hidden="true">{f.display_name.charAt(0)}</div>
              <div className="person__info">
                <strong>{f.display_name}</strong>
                <small className={online ? "online" : ""}>{online ? `● ${t("friends.online")}` : t("friends.offline")}</small>
              </div>
              <div className="person__actions">
                <button className="btn btn--accept btn--small" disabled={!online} onClick={() => startCall(f)}>
                  📹 {t("friends.call")}
                </button>
                <button className="btn btn--ghost btn--small" onClick={() => remove(f)} aria-label={t("friends.remove")}>✕</button>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
