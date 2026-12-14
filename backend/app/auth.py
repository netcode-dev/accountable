from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

import jwt

ALGORITHMS = ["ES256"]
AUDIENCE = "authenticated"
# Allows for small differences between Supabase's clock and this one
LEEWAY_SECONDS = 10

# Gives the public key that should have signed a token
KeySource = Callable[[str], Any]


class InvalidToken(Exception):
    pass


class KeysUnavailable(Exception):
    pass


@dataclass(frozen=True)
class Person:
    id: str
    name: str
    email: str


def supabase_keys(url: str) -> KeySource:
    client = jwt.PyJWKClient(f"{url}/auth/v1/.well-known/jwks.json")
    return lambda token: client.get_signing_key_from_jwt(token).key


class TokenCheck:
    def __init__(self, supabase_url: str, keys: KeySource | None = None):
        url = supabase_url.rstrip("/")
        self._issuer = f"{url}/auth/v1"
        self._keys = keys or supabase_keys(url)

    def person(self, token: str) -> Person:
        claims = self._claims(token)
        if claims.get("is_anonymous"):
            raise InvalidToken("Anonymous sign-ins are not allowed")
        email = claims.get("email") or ""
        name = (claims.get("user_metadata") or {}).get("name")
        name = name.strip() if isinstance(name, str) else ""
        return Person(id=claims["sub"], name=name or email, email=email)

    def _claims(self, token: str) -> dict:
        try:
            return jwt.decode(
                token,
                self._keys(token),
                algorithms=ALGORITHMS,
                audience=AUDIENCE,
                issuer=self._issuer,
                leeway=LEEWAY_SECONDS,
                options={"require": ["exp", "sub", "iss", "aud"]},
            )
        except jwt.PyJWKClientConnectionError as error:
            raise KeysUnavailable from error
        except jwt.PyJWTError as error:
            raise InvalidToken from error
