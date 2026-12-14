from datetime import UTC, datetime, timedelta

import jwt
import pytest
import signed_in
from app.auth import TokenCheck
from app.main import create_app
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.routing import APIRoute
from fastapi.testclient import TestClient

BAD_TOKENS = {
    "missing": None,
    "not a token": "nonsense",
    "expired": signed_in.token(exp=datetime.now(UTC) - timedelta(minutes=5)),
    "wrongly signed": signed_in.token(key=ec.generate_private_key(ec.SECP256R1())),
    "wrong issuer": signed_in.token(iss="https://other.supabase.example/auth/v1"),
    "wrong audience": signed_in.token(aud="anon"),
    "anonymous": signed_in.token(is_anonymous=True),
}


def api_calls(app):
    """Every method and path under /api, with 1 for any id."""
    for path, operations in app.openapi()["paths"].items():
        for method in operations:
            yield method.upper(), path.format(organization_id=1, contact_id=1, deal_id=1,
                                              activity_id=1)  # fmt: skip


@pytest.mark.parametrize("value", BAD_TOKENS.values(), ids=BAD_TOKENS.keys())
def test_every_route_but_health_refuses(client, value):
    client.headers.pop("Authorization")
    headers = signed_in.bearer(value) if value else {}
    calls = list(api_calls(client.app))
    assert ("GET", "/api/me") in calls
    for method, path in calls:
        status = client.request(method, path, headers=headers).status_code
        assert status == (200 if path == "/api/health" else 401), f"{method} {path}"


def test_keys_that_cannot_be_fetched_give_503(migrated_database):
    def unreachable(_):
        raise jwt.PyJWKClientConnectionError("No route to Supabase")

    check = TokenCheck(signed_in.SUPABASE_URL, keys=unreachable)
    with TestClient(create_app(token_check=check), base_url="http://localhost") as client:
        response = client.get("/api/me", headers=signed_in.bearer(signed_in.token()))
    assert response.status_code == 503


def test_without_supabase_settings_nobody_can_sign_in():
    with TestClient(create_app(), base_url="http://localhost") as client:
        assert client.get("/api/me", headers=signed_in.bearer("x")).status_code == 503
        assert client.get("/api/health").status_code == 200


def test_the_api_describes_itself_to_nobody(client):
    assert not any(
        isinstance(r, APIRoute) and r.path in ("/docs", "/openapi.json") for r in client.app.routes
    )
    for path in ("/openapi.json", "/redoc"):
        assert "openapi" not in client.get(path).text


def test_me_is_the_person_in_the_token(api):
    assert api.get("me") == {
        "id": signed_in.PERSON["sub"],
        "name": signed_in.NAME,
        "email": signed_in.PERSON["email"],
        "time_zone": "UTC",
    }
