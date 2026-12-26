"""API Security & Authentication dependency for GTNIC Enterprise Agent.

Provides both stateless HMAC-SHA256 Bearer session tokens (for web login & demo
accounts) and X-API-Key authentication (for programmatic/CLI access). Production
always requires GTNIC_API_KEY (or AUTH_SECRET); unauthenticated development mode
must be explicitly opted into with ALLOW_UNAUTHENTICATED_DEV=true.
"""
import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Any, Optional

from fastapi import HTTPException, Security, status
from fastapi.security import APIKeyHeader, HTTPAuthorizationCredentials, HTTPBearer

from src import config
from src.core.notify import current_actor

API_KEY_HEADER = APIKeyHeader(name="X-API-Key", auto_error=False)
BEARER_SCHEME = HTTPBearer(auto_error=False)

_EPHEMERAL_SECRET = secrets.token_hex(32)
TOKEN_TTL_SECONDS = 86400  # 24 jam

_DEFAULT_DEMO_USERS: dict[str, dict[str, str]] = {
    "demo": {
        "password": "demo123",
        "name": "Demo Juri",
        "role": "admin",
        "label": "Demo Juri (Admin)",
    },
    "approver": {
        "password": "approver123",
        "name": "Marketing Lead",
        "role": "approver",
        "label": "Marketing Lead (Approver)",
    },
    "editor": {
        "password": "editor123",
        "name": "Content Strategist",
        "role": "editor",
        "label": "Content Strategist (Editor)",
    },
}


def get_configured_api_key() -> str:
    return config.opt("GTNIC_API_KEY", "").strip()


def is_demo_login_enabled() -> bool:
    return config.opt("DEMO_LOGIN_ENABLED", "true").strip().lower() != "false"


def _get_token_secret() -> str:
    secret = config.opt("AUTH_SECRET", "").strip() or get_configured_api_key()
    return secret or _EPHEMERAL_SECRET


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def _get_users_map() -> dict[str, dict[str, str]]:
    users: dict[str, dict[str, str]] = {}
    if is_demo_login_enabled():
        demo_pw_override = config.opt("DEMO_PASSWORD", "").strip()
        for uname, info in _DEFAULT_DEMO_USERS.items():
            entry = dict(info)
            if uname == "demo" and demo_pw_override:
                entry["password"] = demo_pw_override
            users[uname] = entry

    raw_extra = config.opt("AUTH_USERS_JSON", "").strip()
    if raw_extra:
        try:
            extra = json.loads(raw_extra)
            if isinstance(extra, dict):
                for uname, info in extra.items():
                    if isinstance(info, dict) and info.get("password"):
                        users[str(uname).strip()] = {
                            "password": str(info["password"]),
                            "name": str(info.get("name") or uname),
                            "role": str(info.get("role") or "editor"),
                            "label": str(info.get("label") or info.get("name") or uname),
                        }
        except ValueError:
            pass
    return users


def list_demo_accounts() -> list[dict[str, str]]:
    if not is_demo_login_enabled():
        return []
    return [
        {"username": uname, "name": info["name"], "role": info["role"], "label": info["label"]}
        for uname, info in _DEFAULT_DEMO_USERS.items()
    ]


def authenticate_user(username: str, password: str) -> Optional[dict[str, str]]:
    uname = (username or "").strip()
    pw = password or ""
    if not uname or not pw:
        return None
    user = _get_users_map().get(uname)
    if not user or not hmac.compare_digest(pw, user["password"]):
        return None
    return {"username": uname, "name": user["name"], "role": user["role"]}


def authenticate_demo(role: str = "admin") -> Optional[dict[str, str]]:
    if not is_demo_login_enabled():
        return None
    target_role = (role or "admin").strip().lower()
    for uname, info in _DEFAULT_DEMO_USERS.items():
        if info["role"] == target_role:
            return {"username": uname, "name": info["name"], "role": info["role"]}
    info = _DEFAULT_DEMO_USERS["demo"]
    return {"username": "demo", "name": info["name"], "role": info["role"]}


def create_access_token(user: dict[str, str], ttl_seconds: int = TOKEN_TTL_SECONDS) -> str:
    header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    now = int(time.time())
    payload_dict: dict[str, Any] = {
        "sub": user["username"],
        "name": user["name"],
        "role": user["role"],
        "iat": now,
        "exp": now + ttl_seconds,
    }
    payload = _b64url_encode(json.dumps(payload_dict, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header}.{payload}".encode("ascii")
    sig = hmac.new(_get_token_secret().encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header}.{payload}.{_b64url_encode(sig)}"


def decode_access_token(token: str) -> Optional[dict[str, str]]:
    parts = (token or "").strip().split(".")
    if len(parts) != 3:
        return None
    header_b64, payload_b64, sig_b64 = parts
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_sig = hmac.new(_get_token_secret().encode("utf-8"), signing_input, hashlib.sha256).digest()
    try:
        actual_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(actual_sig, expected_sig):
            return None
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception:
        return None
    if not isinstance(payload, dict) or int(payload.get("exp") or 0) < int(time.time()):
        return None
    sub = str(payload.get("sub") or "").strip()
    if not sub:
        return None
    return {
        "username": sub,
        "name": str(payload.get("name") or sub),
        "role": str(payload.get("role") or "editor"),
    }


def _is_open_dev_mode() -> bool:
    configured = get_configured_api_key()
    if configured:
        return False
    environment = os.getenv("APP_ENV", os.getenv("ENVIRONMENT", "development")).strip().lower()
    if environment in {"production", "prod"}:
        return False
    return os.getenv("ALLOW_UNAUTHENTICATED_DEV", "").lower() == "true"


def _ensure_auth_configured() -> None:
    if get_configured_api_key():
        return
    environment = os.getenv("APP_ENV", os.getenv("ENVIRONMENT", "development")).strip().lower()
    if environment in {"production", "prod"}:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Autentikasi API belum dikonfigurasi untuk production.",
        )
    if os.getenv("ALLOW_UNAUTHENTICATED_DEV", "").lower() != "true":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Set GTNIC_API_KEY atau aktifkan mode development terbuka secara eksplisit.",
        )


def get_current_user(
    api_key: Optional[str] = Security(API_KEY_HEADER),
    credentials: Optional[HTTPAuthorizationCredentials] = Security(BEARER_SCHEME),
) -> dict[str, str]:
    bearer_token = credentials.credentials if isinstance(credentials, HTTPAuthorizationCredentials) else None
    if bearer_token:
        user = decode_access_token(bearer_token)
        if user:
            return user
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesi login tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    configured = get_configured_api_key()
    if api_key and configured and hmac.compare_digest(api_key.strip(), configured):
        return {"username": "api_user", "name": "API Client", "role": "admin"}

    if _is_open_dev_mode():
        return {"username": "dev_user", "name": "Developer", "role": "admin"}

    _ensure_auth_configured()
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Autentikasi diperlukan. Silakan login terlebih dahulu.",
        headers={"WWW-Authenticate": "Bearer"},
    )


async def verify_api_key(
    api_key: Optional[str] = Security(API_KEY_HEADER),
    credentials: Optional[HTTPAuthorizationCredentials] = Security(BEARER_SCHEME),
) -> bool:
    """Verifies either Bearer session token (web login) or X-API-Key header."""
    bearer_token = credentials.credentials if isinstance(credentials, HTTPAuthorizationCredentials) else None
    if bearer_token:
        user = decode_access_token(bearer_token)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Sesi login tidak valid atau sudah kedaluwarsa. Silakan login ulang.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        current_actor.set(f"{user['name']} ({user['role']})")
        return True

    configured = get_configured_api_key()
    if not configured:
        _ensure_auth_configured()
        current_actor.set("api_user")
        return True

    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Silakan login atau sertakan header 'X-API-Key' untuk endpoint terproteksi.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not hmac.compare_digest(api_key.strip(), configured):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="API Key tidak valid atau tidak memiliki otorisasi.",
        )

    current_actor.set("api_user")
    return True
