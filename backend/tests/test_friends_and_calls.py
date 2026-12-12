import pytest
from starlette.websockets import WebSocketDisconnect


def befriend(client, a, b):
    """a sends request to b, b accepts."""
    _, _, ha = a
    _, ub, hb = b
    assert client.post("/api/friends/requests", headers=ha, json={"username": ub["username"]}).json()["status"] == "pending"
    reqs = client.get("/api/friends/requests", headers=hb).json()
    assert len(reqs) == 1
    assert client.post(f"/api/friends/requests/{reqs[0]['id']}/accept", headers=hb).status_code == 200


def test_friend_flow(client, make_user):
    a, b = make_user(name="Asha"), make_user(name="Balwant")
    befriend(client, a, b)
    friends_of_a = client.get("/api/friends", headers=a[2]).json()
    assert [f["display_name"] for f in friends_of_a] == ["Balwant"]

    assert client.delete(f"/api/friends/{b[1]['id']}", headers=a[2]).status_code == 200
    assert client.get("/api/friends", headers=a[2]).json() == []


def test_cannot_add_self_or_unknown(client, make_user):
    _, user, headers = make_user()
    assert client.post("/api/friends/requests", headers=headers, json={"username": user["username"]}).status_code == 400
    assert client.post("/api/friends/requests", headers=headers, json={"username": "nobody_here"}).status_code == 404


def test_mutual_request_auto_accepts(client, make_user):
    a, b = make_user(), make_user()
    client.post("/api/friends/requests", headers=a[2], json={"username": b[1]["username"]})
    r = client.post("/api/friends/requests", headers=b[2], json={"username": a[1]["username"]})
    assert r.json()["status"] == "accepted"


def test_call_signaling_between_friends(client, make_user):
    a, b = make_user(name="Asha"), make_user(name="Balwant")
    befriend(client, a, b)

    with client.websocket_connect(f"/api/ws?token={a[0]}") as ws_a:
        with client.websocket_connect(f"/api/ws?token={b[0]}") as ws_b:
            # A is told that B came online
            assert ws_a.receive_json() == {"type": "presence", "user_id": b[1]["id"], "online": True}
            # B shows as online in A's friend list
            assert client.get("/api/friends", headers=a[2]).json()[0]["online"] is True

            ws_a.send_json({"type": "call-offer", "to": b[1]["id"], "data": {"sdp": "fake-offer"}})
            msg = ws_b.receive_json()
            assert msg == {"type": "call-offer", "from": a[1]["id"], "from_name": "Asha", "data": {"sdp": "fake-offer"}}

            ws_b.send_json({"type": "call-answer", "to": a[1]["id"], "data": {"sdp": "fake-answer"}})
            assert ws_a.receive_json()["type"] == "call-answer"
        # B closed the app -> A is told B went offline
        assert ws_a.receive_json() == {"type": "presence", "user_id": b[1]["id"], "online": False}


def test_cannot_call_strangers(client, make_user):
    a, b = make_user(), make_user()
    with client.websocket_connect(f"/api/ws?token={a[0]}") as ws_a:
        ws_a.send_json({"type": "call-offer", "to": b[1]["id"], "data": {}})
        assert ws_a.receive_json()["type"] == "error"


def test_offline_friend_unavailable(client, make_user):
    a, b = make_user(), make_user()
    befriend(client, a, b)
    with client.websocket_connect(f"/api/ws?token={a[0]}") as ws_a:
        ws_a.send_json({"type": "call-offer", "to": b[1]["id"], "data": {}})
        assert ws_a.receive_json() == {"type": "call-unavailable", "from": b[1]["id"]}


def test_bad_token_rejected(client):
    with pytest.raises(WebSocketDisconnect):
        with client.websocket_connect("/api/ws?token=fake") as ws:
            ws.receive_json()
