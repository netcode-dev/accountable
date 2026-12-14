import signed_in
from app.db import activities, contacts, database_path, deals, make_engine, organizations, users
from conftest import running
from sqlalchemy import select

MINE = signed_in.PERSON["sub"]
THEIRS = signed_in.OTHER["sub"]


def other_person():
    return signed_in.token(signed_in.OTHER, name="Other Person")


def as_other(client):
    """Send the rest of the requests as a second person."""
    client.headers.update(signed_in.bearer(other_person()))


def stored(table, record_id):
    engine = make_engine(database_path())
    with engine.connect() as conn:
        query = select(table.c.created_by, table.c.updated_by).where(table.c.id == record_id)
        row = conn.execute(query).one()
    engine.dispose()
    return tuple(row)


def test_new_records_name_who_added_them(api):
    organization = api.organization()
    contact = api.contact()
    deal = api.deal()
    activity = api.activity(contact_id=contact["id"])
    for record in (organization, contact, deal, activity):
        assert record["added_by"] == signed_in.NAME
    for table, record in [
        (organizations, organization),
        (contacts, contact),
        (deals, deal),
        (activities, activity),
    ]:
        assert stored(table, record["id"]) == (MINE, MINE)


def test_edits_and_mark_done_record_who_changed(client, api):
    organization = api.organization()
    contact = api.contact()
    deal = api.deal()
    activity = api.activity(contact_id=contact["id"])

    as_other(client)
    api.patch(f"organizations/{organization['id']}", name="New")
    api.patch(f"contacts/{contact['id']}", name="New")
    api.patch(f"deals/{deal['id']}", name="New")
    updated = api.patch(f"activities/{activity['id']}", done=True)

    assert updated["added_by"] == signed_in.NAME
    for table, record in [
        (organizations, organization),
        (contacts, contact),
        (deals, deal),
        (activities, activity),
    ]:
        assert stored(table, record["id"]) == (MINE, THEIRS)


def test_a_move_changes_only_the_moved_card(client, api):
    first, moved = api.deal("A"), api.deal("B")

    as_other(client)
    api.move(moved, "won")

    assert stored(deals, moved["id"]) == (MINE, THEIRS)
    # The other card is renumbered, which is not a change
    assert stored(deals, first["id"]) == (MINE, MINE)
    [entry] = api.get(f"deals/{moved['id']}")["activities"]
    assert entry["added_by"] == "Other Person"


def test_unlinking_by_a_delete_counts_as_a_change(client, api):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    deal = api.deal(organization_id=organization["id"])
    with_contact = api.deal("Theirs", contact_id=contact["id"])

    as_other(client)
    api.delete(f"organizations/{organization['id']}")
    assert stored(contacts, contact["id"]) == (MINE, THEIRS)
    assert stored(deals, deal["id"]) == (MINE, THEIRS)

    api.delete(f"contacts/{contact['id']}")
    assert stored(deals, with_contact["id"]) == (MINE, THEIRS)


def test_a_request_cannot_set_the_person(api):
    record = api.organization()
    for field in ("created_by", "updated_by", "added_by"):
        api.post("organizations", expect=422, name="A", **{field: THEIRS})
        api.patch(f"organizations/{record['id']}", expect=422, **{field: THEIRS})


def test_a_new_name_shows_on_earlier_records(client, api):
    record = api.organization()
    client.headers.update(signed_in.bearer(signed_in.token(name="Renamed Person")))
    assert api.get(f"organizations/{record['id']}")["added_by"] == "Renamed Person"


def test_without_a_name_the_email_is_shown(client, api):
    client.headers.update(signed_in.bearer(signed_in.token(name=None)))
    assert api.organization()["added_by"] == signed_in.PERSON["email"]


def test_every_list_names_who_added_each_record(api):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    api.deal(organization_id=organization["id"], contact_id=contact["id"])
    api.activity(contact_id=contact["id"])
    detail = api.get(f"organizations/{organization['id']}")
    for record in [detail, *detail["contacts"], *detail["deals"]]:
        assert record["added_by"] == signed_in.NAME
    for listed in ("organizations", "contacts", "deals"):
        assert api.get(listed)[0]["added_by"] == signed_in.NAME
    assert api.get("dashboard")["recent_activity"][0]["added_by"] == signed_in.NAME


def test_sample_records_have_no_person():
    with running() as client:
        for listed in ("organizations", "contacts", "deals"):
            assert client.get(f"/api/{listed}").json()[0]["added_by"] is None
        assert client.get("/api/me").json()["name"] == signed_in.NAME
    engine = make_engine(database_path())
    with engine.connect() as conn:
        assert conn.scalars(select(users.c.id)).all() == [MINE]
    engine.dispose()
