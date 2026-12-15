import hashlib
import hmac
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import quote

import bcrypt
import jwt

from app.core.config import settings


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode(), hashed_password.encode())


def get_password_hash(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=12)).decode()


def create_access_token(subject: str | Any) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    payload = {"sub": str(subject), "exp": expire, "type": "access"}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(subject: str | Any) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        days=settings.REFRESH_TOKEN_EXPIRE_DAYS
    )
    payload = {
        "sub": str(subject),
        "exp": expire,
        "type": "refresh",
        "jti": str(uuid.uuid4()),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_email_verification_token(
    subject: str | Any,
    email: str,
    expires_delta: timedelta | None = None,
) -> str:
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(hours=settings.EMAIL_VERIFY_TOKEN_EXPIRE_HOURS)
    )
    payload = {
        "sub": str(subject),
        "email": email,
        "exp": expire,
        "type": "email_verify",
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def build_email_verification_link(token: str) -> str:
    base = settings.FRONTEND_URL.rstrip("/")
    return f"{base}/verificar-email?token={quote(token, safe='')}"


def _password_fingerprint(password_hash: str) -> str:
    """Impressão do hash atual da senha, para o token de redefinição.

    Vincular o token ao hash faz ele perder a validade assim que a senha
    muda (uso único na prática), sem precisar de tabela de tokens usados.
    """
    return hashlib.sha256(password_hash.encode()).hexdigest()


def create_password_reset_token(
    subject: str | Any,
    email: str,
    password_hash: str,
    expires_delta: timedelta | None = None,
) -> str:
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES)
    )
    payload = {
        "sub": str(subject),
        "email": email,
        "exp": expire,
        "type": "password_reset",
        "pwd": _password_fingerprint(password_hash),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def is_password_reset_token_current(payload: dict, password_hash: str) -> bool:
    fingerprint = payload.get("pwd")
    if not fingerprint:
        return False
    return hmac.compare_digest(str(fingerprint), _password_fingerprint(password_hash))


def build_password_reset_link(token: str) -> str:
    base = settings.FRONTEND_URL.rstrip("/")
    return f"{base}/redefinir-senha?token={quote(token, safe='')}"


def decode_token(token: str) -> dict | None:
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        return payload
    except jwt.exceptions.InvalidTokenError:
        return None


def get_refresh_jti(token: str) -> str | None:
    payload = decode_token(token)
    if not payload or payload.get("type") != "refresh":
        return None
    jti = payload.get("jti")
    if not jti:
        return None
    try:
        uuid.UUID(str(jti))
    except ValueError:
        return None
    return str(jti)
