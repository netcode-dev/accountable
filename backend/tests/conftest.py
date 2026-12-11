from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.db import database_path, downgrade, make_engine, metadata, upgrade
from app.main import create_app


@pytest.fixture(autouse=True)
def isolated_database(tmp_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "test.db"))


@pytest.fixture
def client():
    """The app on an empty database, so no sample data is added."""
    engine = make_engine(database_path())
    upgrade(engine)
    engine.dispose()
    with TestClient(create_app(), base_url="http://localhost") as client:
        yield client


@pytest.fixture
def api(client):
    return Api(client)


@pytest.fixture
def today():
    return date.today()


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
        return self.post("activities", description=description, type=fields.pop("type", "call"), **fields)

    def move(self, deal, stage, position=0):
        return self.post(f"deals/{deal['id']}/move", expect=200, stage=stage, position=position)

    def column(self, stage):
        deals = [d for d in self.get("deals") if d["stage"] == stage]
        deals.sort(key=lambda d: d["position"])
        assert [d["position"] for d in deals] == list(range(len(deals)))
        return [d["name"] for d in deals]
