"""Tokens signed with a test key, and clients that send them."""

from datetime import UTC, datetime, timedelta

import jwt
from app.auth import TokenCheck
from cryptography.hazmat.primitives.asymmetric import ec

SUPABASE_URL = "https://test.supabase.example"
ISSUER = f"{SUPABASE_URL}/auth/v1"
KEY = ec.generate_private_key(ec.SECP256R1())

PERSON = {"sub": "11111111-1111-1111-1111-111111111111", "email": "test@example.com"}
NAME = "Test Person"
OTHER = {"sub": "22222222-2222-2222-2222-222222222222", "email": "other@example.com"}


def token(person=PERSON, name: str | None = NAME, key=KEY, **claims) -> str:
    payload = {
        **person,
        "iss": ISSUER,
        "aud": "authenticated",
        "exp": datetime.now(UTC) + timedelta(hours=1),
        "user_metadata": {"name": name} if name else {},
        **claims,
    }
    return jwt.encode(payload, key, algorithm="ES256")


def bearer(value: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {value}"}


def token_check() -> TokenCheck:
    return TokenCheck(SUPABASE_URL, keys=lambda _: KEY.public_key())
