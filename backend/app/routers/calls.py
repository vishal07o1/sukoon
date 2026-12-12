"""
calls.py — the WebSocket used for video calls ("signaling").

The VIDEO itself does NOT go through this server. It goes directly phone-to-phone
using WebRTC. But two phones can't find each other on their own, so they first
exchange small messages through this server:

    caller  --call-offer-->   server  --call-offer-->   friend
    caller  <--call-answer--  server  <--call-answer--  friend
    both    <--ice-candidate-->  (network addresses, many times)
    either  --call-end / call-reject-->

Connect with:  ws://<server>/api/ws?token=<login token>
Send:          {"type": "call-offer", "to": 7, "data": {...}}
Receive:       {"type": "call-offer", "from": 3, "from_name": "Ramesh", "data": {...}}

The server also tells your friends when you come online / go offline:
               {"type": "presence", "user_id": 3, "online": true}
"""
from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from ..database import SessionLocal
from ..models import User
from ..security import decode_token
from ..services.connection_manager import manager
from .friends import friend_ids

router = APIRouter(tags=["calls"])

SIGNAL_TYPES = {"call-offer", "call-answer", "ice-candidate", "call-end", "call-reject"}


def _friends_of(user_id: int) -> set[int]:
    # short-lived DB session: the socket may stay open for hours
    with SessionLocal() as db:
        return friend_ids(db, user_id)


async def _broadcast_presence(user_id: int, online: bool) -> None:
    for friend_id in _friends_of(user_id):
        await manager.send(friend_id, {"type": "presence", "user_id": user_id, "online": online})


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(...)):
    user_id = decode_token(token)
    with SessionLocal() as db:
        user = db.get(User, user_id) if user_id else None
        display_name = user.display_name if user else ""
    if user is None:
        await websocket.close(code=4401)  # 4401 = our code for "not logged in"
        return

    await manager.connect(user_id, websocket)
    await _broadcast_presence(user_id, True)
    try:
        while True:
            try:
                message = await websocket.receive_json()
            except ValueError:  # not valid JSON
                await websocket.send_json({"type": "error", "message": "Invalid JSON"})
                continue

            kind, to = message.get("type"), message.get("to")
            if kind == "ping":  # keeps the connection alive on some networks
                await websocket.send_json({"type": "pong"})
                continue
            if kind not in SIGNAL_TYPES or not isinstance(to, int):
                await websocket.send_json({"type": "error", "message": "Unknown message"})
                continue
            if to not in _friends_of(user_id):
                await websocket.send_json({"type": "error", "message": "You can only call friends"})
                continue

            delivered = await manager.send(to, {
                "type": kind, "from": user_id, "from_name": display_name, "data": message.get("data"),
            })
            if not delivered and kind == "call-offer":
                await websocket.send_json({"type": "call-unavailable", "from": to})
    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(user_id, websocket)
        if not manager.is_online(user_id):
            await _broadcast_presence(user_id, False)
