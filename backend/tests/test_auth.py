def test_register_login_and_me(client, make_user):
    token, user, headers = make_user(traditions=["hindu"], language="hi")
    assert user["language"] == "hi"

    r = client.post("/api/auth/login", json={"username": user["username"], "password": "secret123"})
    assert r.status_code == 200
    assert r.json()["user"]["id"] == user["id"]

    r = client.get("/api/auth/me", headers=headers)
    assert r.json()["traditions"] == ["hindu"]


def test_wrong_password(client, make_user):
    _, user, _ = make_user()
    r = client.post("/api/auth/login", json={"username": user["username"], "password": "nope123"})
    assert r.status_code == 401


def test_duplicate_username(client, make_user):
    _, user, _ = make_user()
    r = client.post("/api/auth/register", json={
        "username": user["username"], "display_name": "X", "password": "secret123"})
    assert r.status_code == 409


def test_unknown_tradition_rejected(client):
    r = client.post("/api/auth/register", json={
        "username": "baddata1", "display_name": "X", "password": "secret123", "traditions": ["martian"]})
    assert r.status_code == 422


def test_update_preferences(client, make_user):
    _, _, headers = make_user()
    r = client.patch("/api/auth/me", headers=headers, json={"language": "hi", "traditions": ["sikh", "jain"]})
    assert r.status_code == 200
    assert r.json()["traditions"] == ["sikh", "jain"]


def test_requires_login(client):
    assert client.get("/api/feed").status_code == 401
    assert client.get("/api/feed", headers={"Authorization": "Bearer fake"}).status_code == 401
