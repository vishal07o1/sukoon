"""
Test setup: use a fresh temporary database so tests never touch your real data.
Run all tests with:  pytest
"""
import os
import tempfile
import uuid

import pytest

# must be set BEFORE the app is imported
_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["SECRET_KEY"] = "test-secret-key-that-is-long-enough-for-hs256"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:  # "with" runs startup: creates tables + loads content
        yield c


@pytest.fixture
def make_user(client):
    """Creates a new user and returns (token, user_dict, headers)."""
    def _make(traditions=None, language="en", region="IN", name="Test Elder"):
        username = "u_" + uuid.uuid4().hex[:8]
        r = client.post("/api/auth/register", json={
            "username": username, "display_name": name, "password": "secret123",
            "language": language, "region": region, "traditions": traditions or [],
        })
        assert r.status_code == 201, r.text
        data = r.json()
        return data["access_token"], data["user"], {"Authorization": f"Bearer {data['access_token']}"}
    return _make
