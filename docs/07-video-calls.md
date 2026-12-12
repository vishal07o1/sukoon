# Step 7 — Video calls with WebRTC

Files: `backend/app/routers/calls.py`, `backend/app/services/connection_manager.py`, `frontend/src/context/CallContext.jsx`, `frontend/src/services/webrtc.js`, `frontend/src/components/CallOverlay.jsx`

## The big idea

Video is heavy. Sending it through our server would be slow and expensive. **WebRTC** sends video **directly between the two phones**. But two phones on the internet can't find each other alone, so they first exchange a few small messages through our server. This is called **signaling**.

```
   Asha's phone                 Our server (WebSocket)            Balwant's phone
        │  call-offer {sdp} ─────────►│──────── call-offer ─────────►│  rings 🔔
        │                             │                              │  taps Answer
        │◄──────── call-answer ───────│◄─────── call-answer {sdp} ───│
        │◄═══ ice-candidate ═════════►│◄════ ice-candidate ═════════►│  (network addresses)
        │                                                            │
        │◄══════════════ VIDEO + AUDIO, direct (WebRTC) ════════════►│
```

- **SDP** (offer/answer): "I can send video in these formats, audio in these…"
- **ICE candidates**: "you might reach me at 49.36.x.x:51234, or 192.168.1.5:…"

## Backend: a message relay + presence (`calls.py`)

1. The app connects `ws://server/api/ws?token=...`. A bad token closes the socket with code 4401.
2. `ConnectionManager` remembers `{user_id: websocket}`. That's how we know who is **online**.
3. On connect/disconnect, friends get `{"type": "presence", "online": true/false}`, which drives the green dot.
4. For a message `{"type": "call-offer", "to": 7}` the server checks that 7 is an accepted friend (strangers cannot call), then forwards it with `from` and `from_name` added.
5. If the friend is offline, the caller gets `call-unavailable`.

The server never sees the video. It only passes small text messages.

## Frontend: a state machine (`CallContext.jsx`)

```
            startCall()                    call-answer           video arrives
 null ─────────────────► calling ─────────────────► connecting ─────────────► in-call
   ▲  call-offer ► ringing ──accept()──► connecting ──► in-call                  │
   └──────── decline() / hangUp() / call-end / call-reject / 45s timeout ◄───────┘
```

Each arrow is one function or one incoming message type in `handleMessage`. When you read the file, find each arrow.

Tricky parts that are handled:
- **ICE candidates can arrive before we're ready** (before Answer is tapped). They're queued in `pendingCandidatesRef` and added later (`flushCandidates`).
- **Busy:** a call-offer while already in a call is automatically rejected with `reason: "busy"`.
- **No answer:** ringing stops after 45 seconds on both sides.
- **Reconnect:** if the internet drops, the WebSocket reconnects after 1s, 2s, 4s… (max 30s).
- **Ringtone** is generated with the Web Audio API, so there's no sound file to load.

## STUN and TURN (`webrtc.js`)

- **STUN** (free Google servers) tells each phone its public internet address. Enough for most home Wi-Fi.
- **TURN** relays video when a direct route is impossible (some mobile networks and offices). Roughly 10–20% of calls need it. Set `VITE_TURN_URL`, `VITE_TURN_USERNAME` and `VITE_TURN_PASSWORD` (providers: Metered.ca free tier, Twilio, or self-hosted coturn).

## Limits of this version (and how to scale)

| Limit | Fix |
|---|---|
| `ConnectionManager` is in memory → works with **one** server process | Store presence in Redis and use Redis pub/sub to forward messages between servers |
| 1-to-1 calls only | Group calls need an SFU media server (LiveKit, mediasoup) |
| Calls only ring while the app is open | Android: Firebase Cloud Messaging push notification to wake the app (see [09](09-android.md)) |

## How it was tested

- `tests/test_friends_and_calls.py`: two fake users connect WebSockets, exchange offer/answer, get presence updates, and strangers/offline cases are covered.
- A browser test opened two Chrome windows with fake cameras, made a real call, and checked the remote video was playing.

Next: [08 — Deploying](08-deploy.md)
