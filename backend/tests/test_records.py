from datetime import datetime

import pytest
from app import clock


def test_a_name_is_enough_and_defaults_apply(api):
    organization = api.organization()
    assert (organization["website"], organization["notes"]) == ("", "")
    contact = api.contact()
    assert (contact["status"], contact["organization_id"]) == ("lead", None)
    deal = api.deal()
    assert (deal["stage"], deal["value_cents"], deal["probability"]) == ("new", 0, 10)
    assert deal["expected_close_date"] is None
    activity = api.activity(contact_id=contact["id"])
    assert activity["done"] is False
    assert abs((clock.now() - datetime.fromisoformat(activity["occurred_at"])).total_seconds()) < 60


def test_update_changes_only_what_is_sent(api):
    organization = api.organization(industry="Retail")
    updated = api.patch(f"organizations/{organization['id']}", name=" New name ")
    assert (updated["name"], updated["industry"]) == ("New name", "Retail")
    contact = api.contact(organization_id=organization["id"])
    assert contact["organization_name"] == "New name"
    updated = api.patch(f"contacts/{contact['id']}", status="customer", organization_id=None)
    assert (updated["status"], updated["organization_id"], updated["name"]) == (
        "customer",
        None,
        "Ann",
    )


def test_details_include_linked_records(api):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    deal = api.deal(organization_id=organization["id"], contact_id=contact["id"])
    detail = api.get(f"organizations/{organization['id']}")
    assert [c["name"] for c in detail["contacts"]] == ["Ann"]
    assert [d["name"] for d in detail["deals"]] == ["Rollout"]
    assert [d["name"] for d in api.get(f"contacts/{contact['id']}")["deals"]] == ["Rollout"]
    assert api.get(f"deals/{deal['id']}")["contact_name"] == "Ann"


def test_contact_timeline_includes_their_deals_newest_first(api):
    contact, other = api.contact(), api.contact("Bob")
    deal = api.deal(contact_id=contact["id"])
    api.activity("Older", contact_id=contact["id"], occurred_at="2026-01-01T10:00:00")
    api.activity("Newest", deal_id=deal["id"], occurred_at="2026-03-01T10:00:00")
    api.activity("Middle", contact_id=contact["id"], occurred_at="2026-02-01T10:00:00")
    api.activity("Not theirs", contact_id=other["id"])
    timeline = api.get(f"contacts/{contact['id']}")["activities"]
    assert [a["description"] for a in timeline] == ["Newest", "Middle", "Older"]
    assert timeline[0]["deal_name"] == "Rollout"


def test_activity_edit_and_done(api, today):
    contact = api.contact()
    activity = api.activity(contact_id=contact["id"], follow_up_date=str(today))
    updated = api.patch(
        f"activities/{activity['id']}", description="Emailed", type="email", done=True
    )
    assert (updated["description"], updated["type"], updated["done"]) == ("Emailed", "email", True)


@pytest.mark.parametrize(
    "path,body,field",
    [
        ("organizations", {}, "name"),
        ("organizations", {"name": "  "}, "name"),
        ("contacts", {"name": "A", "status": "vip"}, "status"),
        ("contacts", {"name": "A", "organization_id": 99}, "organization_id"),
        ("deals", {"name": "A", "value_cents": -1}, "value_cents"),
        ("deals", {"name": "A", "probability": 101}, "probability"),
        ("deals", {"name": "A", "probability": -1}, "probability"),
        ("deals", {"name": "A", "probability": 50.5}, "probability"),
        ("deals", {"name": "A", "stage": "maybe"}, "stage"),
        ("deals", {"name": "A", "contact_id": 99}, "contact_id"),
        ("activities", {"type": "call", "description": "x"}, None),
        ("activities", {"type": "call", "description": "x", "contact_id": 1, "deal_id": 1}, None),
        ("activities", {"description": "x", "contact_id": 1}, "type"),
        ("activities", {"type": "call", "contact_id": 1}, "description"),
        (
            "activities",
            {"type": "call", "description": "x", "contact_id": 1, "occurred_at": None},
            "occurred_at",
        ),
        ("activities", {"type": "stage_change", "description": "x", "contact_id": 1}, "type"),
    ],
)
def test_invalid_input_is_rejected(api, path, body, field):
    api.contact()
    api.deal()
    errors = api.request("POST", path, 422, json=body)["detail"]
    if field:
        assert field in errors[0]["loc"]


@pytest.mark.parametrize("path", ["organizations", "contacts", "deals"])
def test_a_name_cannot_be_cleared(api, path):
    record = api.post(path, name="A")
    api.patch(f"{path}/{record['id']}", expect=422, name=None)


@pytest.mark.parametrize("path", ["organizations", "contacts", "deals"])
def test_unknown_ids_are_not_found(api, path):
    api.get(f"{path}/99", expect=404)
    api.patch(f"{path}/99", expect=404, name="A")
    api.delete(f"{path}/99", expect=404)


def test_unknown_activity_and_move(api):
    api.patch("activities/99", expect=404, done=True)
    api.delete("activities/99", expect=404)
    api.post("deals/99/move", expect=404, stage="won", position=0)


def test_other_host_names_are_refused(client):
    assert client.get("/api/contacts", headers={"Host": "evil.example"}).status_code == 400
    assert client.get("/api/contacts", headers={"Host": "127.0.0.1:8000"}).status_code == 200


def test_huge_ids_are_missing_records(api):
    huge = 2**64
    for resource in ("organizations", "contacts", "deals"):
        api.get(f"{resource}/{huge}", expect=404)
        api.delete(f"{resource}/{huge}", expect=404)
    api.patch(f"deals/{huge}", expect=404, name="x")
    api.post(f"deals/{huge}/move", expect=404, stage="won", position=0)
    api.delete(f"activities/{huge}", expect=404)
    api.post("contacts", expect=422, name="Ann", organization_id=huge)
