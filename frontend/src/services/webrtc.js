/**
 * webrtc.js — small helpers for the phone-to-phone video connection.
 *
 * WebRTC needs to know how to find a route between two phones on the internet:
 *  - STUN server: tells a phone its public address (free Google servers below)
 *  - TURN server: relays the video when a direct route is impossible
 *    (strict office/mobile networks). Optional — set it in .env.local.
 */
export function iceServers() {
  const servers = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
  const turnUrl = import.meta.env.VITE_TURN_URL;
  if (turnUrl) {
    servers.push({
      urls: turnUrl,
      username: import.meta.env.VITE_TURN_USERNAME,
      credential: import.meta.env.VITE_TURN_PASSWORD,
    });
  }
  return servers;
}

/** Ask for camera + microphone. Big friendly video for faces, echo cancellation for audio. */
export function getCameraAndMic() {
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
    audio: { echoCancellation: true, noiseSuppression: true },
  });
}

/**
 * Creates the connection and wires up its events.
 *   onIceCandidate(candidate) -> send it to the other person through the server
 *   onRemoteStream(stream)    -> show the other person's video
 *   onDisconnected()          -> the connection dropped
 */
export function createPeerConnection({ localStream, onIceCandidate, onRemoteStream, onDisconnected }) {
  const pc = new RTCPeerConnection({ iceServers: iceServers() });

  localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));

  pc.onicecandidate = (event) => {
    if (event.candidate) onIceCandidate(event.candidate.toJSON());
  };
  pc.ontrack = (event) => onRemoteStream(event.streams[0]);
  pc.onconnectionstatechange = () => {
    if (["failed", "closed"].includes(pc.connectionState)) onDisconnected();
  };
  return pc;
}

/** A gentle ringtone made with the Web Audio API (no sound file needed). */
export function startRingtone() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return () => {};
  const ctx = new AudioCtx();
  const ring = () => {
    [0, 0.4].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + offset + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.35);
    });
    navigator.vibrate?.([300, 100, 300]);
  };
  ring();
  const timer = setInterval(ring, 2000);
  return () => {
    clearInterval(timer);
    ctx.close();
  };
}
