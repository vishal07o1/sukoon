# Step 3 — Login: passwords and tokens

Files: `backend/app/security.py`, `backend/app/routers/auth.py`, `frontend/src/context/AuthContext.jsx`

## 1. Never store passwords

```python
hash_password("secret123")  ->  "$2b$12$Kx9...long random-looking string"
```

bcrypt is a **one-way** function: you can't turn the hash back into the password. To check a login we hash what the user typed and compare (`verify_password`). If the database leaks, attackers don't get real passwords. bcrypt is also deliberately slow, which makes guessing millions of passwords expensive.

## 2. Tokens instead of sending the password every time

After login the server returns a **JWT** (JSON Web Token):

```
eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIzIiwiZXhwIjoxNzk5MDAwMDAwfQ.Xy7...
      header                payload {"sub": "3", "exp": ...}        signature
```

- The payload says "this is user 3, valid until <date>".
- The signature is made with `SECRET_KEY`. If anyone changes the payload (e.g. to user 4), the signature no longer matches and `decode_token` returns `None`.
- Tokens last 30 days (`TOKEN_EXPIRE_MINUTES`) because asking elders to log in often is a bad experience.

## 3. Protecting routes with one line

```python
@router.get("/feed")
def get_feed(user: User = Depends(get_current_user)):
    ...
```

`Depends(get_current_user)` runs **before** the route. It reads the `Authorization: Bearer <token>` header, decodes it, loads the user from the database, or stops with **401**. Every protected route gets the current `user` for free. This is FastAPI's "dependency injection".

## 4. The frontend side

- `api/client.js` saves the token in `localStorage` and adds it to every request.
- `AuthContext.jsx` on app start: if a token exists, call `/auth/me`. If it works, the user is logged in; if not (expired), delete the token and show the Welcome page.
- `App.jsx` shows `<WelcomePage>` when there is no user, otherwise the app.

## 5. Validation for free

`schemas.RegisterIn` says the username must match `^[a-zA-Z0-9_]+$` and the password must have at least 6 characters. FastAPI rejects bad input with **422** before your code runs. `validate_preferences()` in `auth.py` also checks that the traditions, language and country exist in `content/meta.json`.

## Exercise

1. Register at http://localhost:8000/docs and copy the token.
2. Paste it into https://jwt.io. You'll see `{"sub": "1", "exp": ...}`. The payload is **readable, not secret**, so never put private data in it.
3. Change one character of the token and call `/api/auth/me` → 401.

Next: [04 — Content](04-content.md)
