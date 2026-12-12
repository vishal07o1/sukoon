"""
connection_manager.py — keeps track of who is online for video calls.

When the app opens, it connects a WebSocket (a connection that stays open, so the
server can push messages to the phone instantly). We store one socket per user:

    active = {user_id: websocket}

Note: this lives in the server's memory, so it works with ONE server process.
For many servers you would move it to Redis (see docs/07-video-calls.md).
"""
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        self.active: dict[int, WebSocket] = {}

    async def connect(self, user_id: int, websocket: WebSocket) -> None:
        await websocket.accept()
        old = self.active.get(user_id)
        self.active[user_id] = websocket
        if old is not None:  # same user opened the app in a second tab/phone
            try:
                await old.close(code=4000)
            except RuntimeError:
                pass

    def disconnect(self, user_id: int, websocket: WebSocket) -> None:
        # only remove if it's still the same socket (not a newer one)
        if self.active.get(user_id) is websocket:
            del self.active[user_id]

    def is_online(self, user_id: int) -> bool:
        return user_id in self.active

    async def send(self, user_id: int, message: dict) -> bool:
        """Send a JSON message to a user. Returns False if they are offline."""
        websocket = self.active.get(user_id)
        if websocket is None:
            return False
        try:
            await websocket.send_json(message)
            return True
        except RuntimeError:
            return False


manager = ConnectionManager()
