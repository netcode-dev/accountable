import shutil
from contextlib import contextmanager

import pytest
import signed_in
from app import clock
from app.config import ENV_FILE, SETTINGS
from app.db import database_path, make_engine, upgrade
from app.main import create_app
from fastapi.testclient import TestClient


@pytest.fixture(scope="session")
def migrated_database(tmp_path_factory):
    """An empty database, migrated once per run."""
    path = tmp_path_factory.mktemp("database") / "migrated.db"
    engine = make_engine(path)
    upgrade(engine)
    engine.dispose()
    return path


@pytest.fixture(autouse=True)
def isolated_settings(tmp_path, monkeypatch):
    # No test reads .env or the machine's settings, so none reaches Supabase
    for name in (*SETTINGS, "RENDER_EXTERNAL_HOSTNAME"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv(ENV_FILE, "none")
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "test.db"))


@contextmanager
def running(person_token: str | None = None, **options):
    """The app, with a client signed in as the test person unless told otherwise."""
    app = create_app(token_check=signed_in.token_check(), **options)
    headers = signed_in.bearer(person_token or signed_in.token())
    with TestClient(app, base_url="http://localhost", headers=headers) as client:
        yield client


@pytest.fixture
def client(migrated_database):
    """The app on an empty database, so no sample data is added."""
    shutil.copy(migrated_database, database_path())
    with running() as client:
        yield client


@pytest.fixture
def api(client):
    return Api(client)


@pytest.fixture
def today():
    return clock.today()


class Api:
    def __init__(self, client):
        self.client = client

    def request(self, method, path, expect, **kwargs):
        response = self.client.request(method, f"/api/{path}", **kwargs)
        assert response.status_code == expect, response.text
        return response.json() if response.content else None

    def get(self, path, expect=200):
        return self.request("GET", path, expect)

    def post(self, path, expect=201, **body):
        return self.request("POST", path, expect, json=body)

    def patch(self, path, expect=200, **body):
        return self.request("PATCH", path, expect, json=body)

    def delete(self, path, expect=204):
        return self.request("DELETE", path, expect)

    def organization(self, name="Acme", **fields):
        return self.post("organizations", name=name, **fields)

    def contact(self, name="Ann", **fields):
        return self.post("contacts", name=name, **fields)

    def deal(self, name="Rollout", **fields):
        return self.post("deals", name=name, **fields)

    def activity(self, description="Called", **fields):
        return self.post(
            "activities", description=description, type=fields.pop("type", "call"), **fields
        )

    def move(self, deal, stage, position=0):
        return self.post(f"deals/{deal['id']}/move", expect=200, stage=stage, position=position)

    def column(self, stage):
        deals = [d for d in self.get("deals") if d["stage"] == stage]
        deals.sort(key=lambda d: d["position"])
        assert [d["position"] for d in deals] == list(range(len(deals)))
        return [d["name"] for d in deals]
