/**
 * CallOverlay — the full-screen call screens. Shown on top of every page.
 *
 *  ringing    -> "Asha is calling you"  [Answer] [Decline]
 *  calling    -> "Calling Asha…"        [End]
 *  connecting -> "Connecting…"          [End]
 *  in-call    -> big video of friend, small video of me, [Mute] [Camera] [End]
 */
import { useEffect, useRef } from "react";
import { useCall } from "../context/CallContext";
import { usePreferences } from "../context/PreferencesContext";

function Video({ stream, muted, className }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream || null;
  }, [stream]);
  return <video ref={ref} className={className} autoPlay playsInline muted={muted} />;
}

export default function CallOverlay() {
  const { t } = usePreferences();
  const {
    call, localStream, remoteStream, notice,
    accept, decline, hangUp, muted, toggleMute, cameraOff, toggleCamera,
  } = useCall();

  if (!call) {
    return notice ? (
      <div className="toast" role="status">{t(notice.key, { name: notice.name || "" })}</div>
    ) : null;
  }

  const name = call.peer.name;

  if (call.status === "ringing") {
    return (
      <div className="call call--ringing" role="dialog" aria-modal="true">
        <div className="call__avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</div>
        <h2 className="call__title">{t("call.incoming", { name })}</h2>
        <div className="call__buttons">
          <button className="btn btn--decline" onClick={decline}>📵 {t("call.decline")}</button>
          <button className="btn btn--accept" onClick={accept}>📞 {t("call.accept")}</button>
        </div>
      </div>
    );
  }

  const inCall = call.status === "in-call";
  return (
    <div className="call call--active" role="dialog" aria-modal="true">
      {inCall ? (
        <Video stream={remoteStream} className="call__remote" />
      ) : (
        <div className="call__waiting">
          <div className="call__avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</div>
          <h2 className="call__title">
            {call.status === "calling" ? t("call.calling", { name }) : t("call.connecting")}
          </h2>
        </div>
      )}
      {localStream && <Video stream={localStream} muted className="call__local" />}

      <div className="call__controls">
        <button className="btn btn--round" onClick={toggleMute} aria-pressed={muted}>
          {muted ? "🔇" : "🎙️"}<span>{muted ? t("call.unmute") : t("call.mute")}</span>
        </button>
        <button className="btn btn--round" onClick={toggleCamera} aria-pressed={cameraOff}>
          {cameraOff ? "🚫" : "📷"}<span>{cameraOff ? t("call.cameraOn") : t("call.cameraOff")}</span>
        </button>
        <button className="btn btn--round btn--end" onClick={hangUp}>
          📵<span>{t("call.end")}</span>
        </button>
      </div>
    </div>
  );
}
