/**
 * CallContext — everything about video calls lives here.
 *
 * It does three jobs:
 *  1. Keeps a WebSocket open to the server (reconnects if the internet drops)
 *  2. Tracks which friends are online ("presence")
 *  3. Runs the call steps (the "state machine"):
 *
 *     CALLER                                   FRIEND
 *     startCall() -> status "calling"          receives call-offer -> status "ringing"
 *                                              accept()  -> status "connecting"
 *     receives call-answer -> "connecting"
 *     video arrives -> "in-call"               video arrives -> "in-call"
 *     hangUp() / decline() -> back to null (no call)
 *
 * Any screen can use it:  const { startCall, presence } = useCall();
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { websocketUrl } from "../api/client";
import { createPeerConnection, getCameraAndMic, startRingtone } from "../services/webrtc";
import { useAuth } from "./AuthContext";

const CallContext = createContext(null);
const RING_TIMEOUT_MS = 45_000; // stop ringing after 45 seconds

export function CallProvider({ children }) {
  const { user } = useAuth();

  // useState = things the screen shows. useRef = things event handlers need right now.
  const [call, setCallState] = useState(null); // { status, peer: { id, name } }
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [presence, setPresence] = useState({}); // { friendId: true/false }
  const [notice, setNotice] = useState(null); // { key, name } shown after a call ends
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);

  const callRef = useRef(null);
  const wsRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const pendingOfferRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const stopRingRef = useRef(null);
  const timeoutRef = useRef(null);

  const setCall = (value) => {
    callRef.current = value;
    setCallState(value);
  };

  const send = (message) => {
    const ws = wsRef.current;
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
  };

  const showNotice = (key, name) => {
    setNotice({ key, name });
    setTimeout(() => setNotice(null), 4000);
  };

  /** Stop everything and go back to "no call". */
  const cleanup = useCallback((noticeKey) => {
    const peerName = callRef.current?.peer?.name;
    stopRingRef.current?.();
    stopRingRef.current = null;
    clearTimeout(timeoutRef.current);
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    pendingOfferRef.current = null;
    pendingCandidatesRef.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setMuted(false);
    setCameraOff(false);
    setCall(null);
    if (noticeKey) showNotice(noticeKey, peerName);
  }, []);

  /** Turn on camera and create the WebRTC connection to `peerId`. */
  const setupPeer = async (peerId) => {
    const stream = await getCameraAndMic();
    localStreamRef.current = stream;
    setLocalStream(stream);
    pcRef.current = createPeerConnection({
      localStream: stream,
      onIceCandidate: (candidate) => send({ type: "ice-candidate", to: peerId, data: candidate }),
      onRemoteStream: (remote) => {
        setRemoteStream(remote);
        if (callRef.current) setCall({ ...callRef.current, status: "in-call" });
      },
      onDisconnected: () => cleanup("call.ended"),
    });
    return pcRef.current;
  };

  /** Network addresses that arrived before we were ready are added now. */
  const flushCandidates = async () => {
    for (const candidate of pendingCandidatesRef.current) {
      await pcRef.current?.addIceCandidate(candidate).catch(() => {});
    }
    pendingCandidatesRef.current = [];
  };

  // ---------- actions the screens call ----------
  const startCall = async (friend) => {
    if (callRef.current) return;
    setCall({ status: "calling", peer: { id: friend.id, name: friend.display_name } });
    try {
      const pc = await setupPeer(friend.id);
      if (callRef.current?.peer.id !== friend.id) return cleanup(); // cancelled while camera was starting
      await pc.setLocalDescription(await pc.createOffer());
      send({ type: "call-offer", to: friend.id, data: { sdp: pc.localDescription } });
      timeoutRef.current = setTimeout(() => {
        send({ type: "call-end", to: friend.id });
        cleanup("call.noAnswer");
      }, RING_TIMEOUT_MS);
    } catch {
      cleanup("call.noCamera");
    }
  };

  const accept = async () => {
    const current = callRef.current;
    if (current?.status !== "ringing") return;
    stopRingRef.current?.();
    stopRingRef.current = null;
    clearTimeout(timeoutRef.current);
    setCall({ ...current, status: "connecting" });
    try {
      const pc = await setupPeer(current.peer.id);
      await pc.setRemoteDescription(pendingOfferRef.current);
      await flushCandidates();
      await pc.setLocalDescription(await pc.createAnswer());
      send({ type: "call-answer", to: current.peer.id, data: { sdp: pc.localDescription } });
    } catch {
      send({ type: "call-reject", to: current.peer.id });
      cleanup("call.noCamera");
    }
  };

  const decline = () => {
    if (callRef.current) send({ type: "call-reject", to: callRef.current.peer.id });
    cleanup();
  };

  const hangUp = () => {
    if (callRef.current) send({ type: "call-end", to: callRef.current.peer.id });
    cleanup("call.ended");
  };

  const toggleMute = () => {
    localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = muted));
    setMuted(!muted);
  };

  const toggleCamera = () => {
    localStreamRef.current?.getVideoTracks().forEach((t) => (t.enabled = cameraOff));
    setCameraOff(!cameraOff);
  };

  // ---------- messages from the server ----------
  const handleMessage = async (msg) => {
    const current = callRef.current;
    const fromCurrentPeer = current && current.peer.id === msg.from;

    switch (msg.type) {
      case "presence":
        setPresence((p) => ({ ...p, [msg.user_id]: msg.online }));
        break;

      case "call-offer":
        if (current) {
          send({ type: "call-reject", to: msg.from, data: { reason: "busy" } });
          break;
        }
        pendingOfferRef.current = msg.data.sdp;
        setCall({ status: "ringing", peer: { id: msg.from, name: msg.from_name } });
        stopRingRef.current = startRingtone();
        timeoutRef.current = setTimeout(() => cleanup(), RING_TIMEOUT_MS);
        break;

      case "call-answer":
        if (!fromCurrentPeer || !pcRef.current) break;
        clearTimeout(timeoutRef.current);
        setCall({ ...current, status: "connecting" });
        await pcRef.current.setRemoteDescription(msg.data.sdp);
        await flushCandidates();
        break;

      case "ice-candidate":
        if (!fromCurrentPeer) break;
        if (pcRef.current?.remoteDescription) {
          await pcRef.current.addIceCandidate(msg.data).catch(() => {});
        } else {
          pendingCandidatesRef.current.push(msg.data); // not ready yet, keep for later
        }
        break;

      case "call-reject":
        if (fromCurrentPeer) cleanup(msg.data?.reason === "busy" ? "call.busy" : "call.rejected");
        break;

      case "call-end":
        if (fromCurrentPeer) cleanup(current.status === "ringing" ? null : "call.ended");
        break;

      case "call-unavailable":
        if (fromCurrentPeer) cleanup("call.unavailable");
        break;

      default:
        break;
    }
  };
  // the WebSocket always calls the newest version of handleMessage
  const handlerRef = useRef(handleMessage);
  handlerRef.current = handleMessage;

  // ---------- keep the WebSocket connected while logged in ----------
  useEffect(() => {
    if (!user) return;
    let stopped = false;
    let attempt = 0;
    let retryTimer;

    const connect = () => {
      const ws = new WebSocket(websocketUrl());
      wsRef.current = ws;
      ws.onopen = () => (attempt = 0);
      ws.onmessage = (event) => {
        try {
          handlerRef.current(JSON.parse(event.data));
        } catch {
          /* ignore bad messages */
        }
      };
      ws.onclose = (event) => {
        // 4401 = bad login, 4000 = app opened somewhere else: don't reconnect
        if (stopped || event.code === 4401 || event.code === 4000) return;
        retryTimer = setTimeout(connect, Math.min(30_000, 1000 * 2 ** attempt++)); // 1s, 2s, 4s... max 30s
      };
    };
    connect();
    const pingTimer = setInterval(() => send({ type: "ping" }), 25_000);

    return () => {
      stopped = true;
      clearInterval(pingTimer);
      clearTimeout(retryTimer);
      wsRef.current?.close();
      wsRef.current = null;
      cleanup();
    };
  }, [user?.id, cleanup]);

  return (
    <CallContext.Provider
      value={{
        call, localStream, remoteStream, presence, notice,
        startCall, accept, decline, hangUp,
        muted, toggleMute, cameraOff, toggleCamera,
      }}
    >
      {children}
    </CallContext.Provider>
  );
}

export const useCall = () => useContext(CallContext);
