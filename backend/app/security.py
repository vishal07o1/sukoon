"""
security.py — passwords and login tokens.

1. Passwords are never saved as plain text. bcrypt turns "mypassword" into a
   one-way hash. To check a login we hash the attempt and compare.
2. After login the server gives a JWT token (a signed string containing the user id).
   The app sends it back on every request:  Authorization: Bearer <token>
   Nobody can fake a token without SECRET_KEY.
"""
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .config import settings
from .database import get_db
from .models import User

ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode(), password_hash.encode())


def create_access_token(user_id: int) -> str:
    expires = datetime.now(timezone.utc) + timedelta(minutes=settings.token_expire_minutes)
    return jwt.encode({"sub": str(user_id), "exp": expires}, settings.secret_key, algorithm=ALGORITHM)


def decode_token(token: str) -> int | None:
    """Returns the user id inside the token, or None if the token is fake/expired."""
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[ALGORITHM])
        return int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Add `user: User = Depends(get_current_user)` to any route to make it login-only."""
    not_logged_in = HTTPException(status.HTTP_401_UNAUTHORIZED, "Please log in again")
    if credentials is None:
        raise not_logged_in
    user_id = decode_token(credentials.credentials)
    user = db.get(User, user_id) if user_id else None
    if user is None:
        raise not_logged_in
    return user
