"""
auth.py — register, log in, see and change my profile.

    POST  /api/auth/register  -> create account, returns token
    POST  /api/auth/login     -> returns token
    GET   /api/auth/me        -> my profile
    PATCH /api/auth/me        -> change language / region / traditions / name
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User
from ..schemas import LoginIn, PreferencesIn, RegisterIn, TokenOut, UserOut
from ..security import create_access_token, get_current_user, hash_password, verify_password
from ..services.content_loader import load_meta

router = APIRouter(prefix="/auth", tags=["auth"])


def validate_preferences(language: str | None, region: str | None, traditions: list[str] | None) -> None:
    """Only allow values that exist in content/meta.json."""
    meta = load_meta()
    if language is not None and language not in {l["code"] for l in meta["languages"]}:
        raise HTTPException(422, f"Unknown language: {language}")
    if region is not None and region not in {r["code"] for r in meta["regions"]}:
        raise HTTPException(422, f"Unknown region: {region}")
    if traditions is not None:
        known = {t["id"] for t in meta["traditions"]}
        unknown = [t for t in traditions if t not in known]
        if unknown:
            raise HTTPException(422, f"Unknown tradition: {unknown[0]}")


@router.post("/register", response_model=TokenOut, status_code=201)
def register(body: RegisterIn, db: Session = Depends(get_db)):
    validate_preferences(body.language, body.region, body.traditions)
    username = body.username.lower()
    if db.scalar(select(User).where(User.username == username)):
        raise HTTPException(status.HTTP_409_CONFLICT, "This username is already taken")

    user = User(
        username=username,
        display_name=body.display_name.strip(),
        password_hash=hash_password(body.password),
        language=body.language,
        region=body.region,
        traditions=body.traditions,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.username == body.username.lower()))
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong username or password")
    return TokenOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=UserOut)
def update_me(body: PreferencesIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    validate_preferences(body.language, body.region, body.traditions)
    # only update the fields that were actually sent
    for field, value in body.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user
