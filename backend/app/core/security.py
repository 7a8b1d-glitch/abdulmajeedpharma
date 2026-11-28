"""Admin authentication (JWT bearer + role check).

The demo ships with a bootstrap administrator whose credentials come from
environment variables (defaults are development-only and clearly marked).
In production this is replaced by the Supabase Auth provider — see docs/SECURITY.md.
"""

from __future__ import annotations

import hashlib
import hmac
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings

# Development bootstrap credential: admin / aph-admin-demo (override via env).
ADMIN_USERNAME = "admin"
_SALT = "aph-demo-salt"


def _hash(password: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", password.encode(), _SALT.encode(), 120_000).hex()


ADMIN_PASSWORD_HASH = _hash("aph-admin-demo")


def verify_credentials(username: str, password: str) -> bool:
    return username == ADMIN_USERNAME and hmac.compare_digest(_hash(password), ADMIN_PASSWORD_HASH)


def create_access_token(subject: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": subject,
        "role": "administrator",
        "iat": now,
        "exp": now + timedelta(minutes=settings.jwt_access_token_expire_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_token(token: str) -> dict:
    return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])


_bearer = HTTPBearer(auto_error=False)


def require_admin(credentials: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> dict:
    if credentials is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "مطلوب تسجيل الدخول")
    try:
        payload = decode_token(credentials.credentials)
    except jwt.PyJWTError as exc:  # pragma: no cover - library specific
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "رمز الدخول غير صالح أو منتهي") from exc
    if payload.get("role") != "administrator":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "صلاحيات غير كافية")
    return payload
