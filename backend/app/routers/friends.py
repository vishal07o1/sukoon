"""
friends.py — friends list and friend requests.

    GET    /api/friends                          -> my friends (+ who is online)
    GET    /api/friends/requests                 -> requests sent TO me
    POST   /api/friends/requests  {"username"}   -> send a request
    POST   /api/friends/requests/{id}/accept
    POST   /api/friends/requests/{id}/decline
    DELETE /api/friends/{user_id}                -> remove a friend

Only friends can video-call each other (checked in routers/calls.py).
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Friendship, User
from ..schemas import FriendOut, FriendRequestIn, FriendRequestOut
from ..security import get_current_user
from ..services.connection_manager import manager

router = APIRouter(prefix="/friends", tags=["friends"])


def friend_ids(db: Session, user_id: int) -> set[int]:
    """Ids of everyone with an ACCEPTED friendship with this user."""
    rows = db.scalars(select(Friendship).where(
        Friendship.status == "accepted",
        or_(Friendship.requester_id == user_id, Friendship.addressee_id == user_id),
    ))
    return {f.addressee_id if f.requester_id == user_id else f.requester_id for f in rows}


def friend_out(user: User) -> FriendOut:
    return FriendOut(id=user.id, username=user.username, display_name=user.display_name,
                     online=manager.is_online(user.id))


@router.get("", response_model=list[FriendOut])
def list_friends(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ids = friend_ids(db, user.id)
    friends = db.scalars(select(User).where(User.id.in_(ids)).order_by(User.display_name)).all()
    # online friends first
    return sorted((friend_out(f) for f in friends), key=lambda f: not f.online)


@router.get("/requests", response_model=list[FriendRequestOut])
def incoming_requests(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Friendship).where(
        Friendship.addressee_id == user.id, Friendship.status == "pending"))
    return [FriendRequestOut(id=f.id, sender=friend_out(f.requester)) for f in rows]


@router.post("/requests", status_code=201)
def send_request(body: FriendRequestIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    other = db.scalar(select(User).where(User.username == body.username.lower().strip()))
    if other is None:
        raise HTTPException(404, "No one with this username")
    if other.id == user.id:
        raise HTTPException(400, "You cannot add yourself")

    existing = db.scalar(select(Friendship).where(or_(
        (Friendship.requester_id == user.id) & (Friendship.addressee_id == other.id),
        (Friendship.requester_id == other.id) & (Friendship.addressee_id == user.id),
    )))
    if existing:
        # they already asked me -> sending back means "yes"
        if existing.status == "pending" and existing.requester_id == other.id:
            existing.status = "accepted"
            db.commit()
            return {"status": "accepted"}
        return {"status": existing.status}

    db.add(Friendship(requester_id=user.id, addressee_id=other.id))
    db.commit()
    return {"status": "pending"}


def _my_request(db: Session, request_id: int, user: User) -> Friendship:
    f = db.get(Friendship, request_id)
    if f is None or f.addressee_id != user.id or f.status != "pending":
        raise HTTPException(404, "Request not found")
    return f


@router.post("/requests/{request_id}/accept")
def accept(request_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    f = _my_request(db, request_id, user)
    f.status = "accepted"
    db.commit()
    return {"status": "accepted"}


@router.post("/requests/{request_id}/decline")
def decline(request_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    f = _my_request(db, request_id, user)
    db.delete(f)
    db.commit()
    return {"status": "declined"}


@router.delete("/{friend_id}")
def remove_friend(friend_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    f = db.scalar(select(Friendship).where(or_(
        (Friendship.requester_id == user.id) & (Friendship.addressee_id == friend_id),
        (Friendship.requester_id == friend_id) & (Friendship.addressee_id == user.id),
    )))
    if f is None:
        raise HTTPException(404, "Not your friend")
    db.delete(f)
    db.commit()
    return {"status": "removed"}
