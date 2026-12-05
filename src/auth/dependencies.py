"""Fail-closed Auth0 JWT dependency for the FastAPI application."""
import os
from functools import lru_cache
from typing import Optional

import requests
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import jwk, jwt
from jose.utils import base64url_decode

AUTH0_DOMAIN = os.getenv("AUTH0_DOMAIN", "").strip()
AUTH0_AUDIENCE = os.getenv("AUTH0_API_AUDIENCE", "").strip()
ENVIRONMENT = os.getenv("ENV", "development").strip().lower()
def auth_disabled_from_env(value: Optional[str]) -> bool:
    return (value or "false").strip().lower() == "true"


AUTH_DISABLED = auth_disabled_from_env(os.getenv("AUTH_DISABLED"))
ALGORITHMS = ["RS256"]
http_bearer = HTTPBearer(auto_error=False)


def validate_auth_settings(auth_disabled: bool, environment: str) -> None:
    """Permit bypass only in explicitly selected non-production environments."""
    if auth_disabled and environment not in {"development", "dev", "local", "test"}:
        raise RuntimeError(
            "AUTH_DISABLED=true is permitted only in development, local, or test environments."
        )


validate_auth_settings(AUTH_DISABLED, ENVIRONMENT)


def _raise_unauthorized(detail: str = "Unauthorized") -> None:
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


@lru_cache(maxsize=1)
def get_jwks() -> dict:
    url = f"https://{AUTH0_DOMAIN}/.well-known/jwks.json"
    response = requests.get(url, timeout=10)
    response.raise_for_status()
    return response.json()


def verify_jwt(token: str) -> dict:
    if AUTH_DISABLED:
        return {"sub": "dev-user", "scope": ""}

    if not AUTH0_DOMAIN or not AUTH0_AUDIENCE:
        _raise_unauthorized("Authentication is not configured.")

    try:
        unverified_header = jwt.get_unverified_header(token)
        kid = unverified_header.get("kid")
        public_key = next(
            (jwk.construct(key) for key in get_jwks().get("keys", []) if key.get("kid") == kid),
            None,
        )
        if public_key is None:
            _raise_unauthorized("Invalid token header (kid).")

        message, encoded_sig = token.rsplit(".", 1)
        decoded_sig = base64url_decode(encoded_sig.encode("utf-8"))
        if not public_key.verify(message.encode("utf-8"), decoded_sig):
            _raise_unauthorized("Invalid token signature.")

        return jwt.decode(
            token,
            public_key,
            algorithms=ALGORITHMS,
            audience=AUTH0_AUDIENCE,
            issuer=f"https://{AUTH0_DOMAIN}/",
        )
    except HTTPException:
        raise
    except Exception:
        _raise_unauthorized("Invalid token.")


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(http_bearer),
) -> dict:
    if AUTH_DISABLED:
        return {"sub": "dev-user", "scope": ""}
    if credentials is None or credentials.scheme.lower() != "bearer":
        _raise_unauthorized("Missing bearer token.")
    return verify_jwt(credentials.credentials)
