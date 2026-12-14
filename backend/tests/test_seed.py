import shutil
from collections import Counter
from datetime import date

import pytest
from app.db import activities, contacts, database_path, deals, make_engine, organizations, users
from app.seed import reset, restore
from app.services.dashboard import last_months
from conftest import running
from sqlalchemy import func, select

# The start of a month, a year end and a leap day are the awkward dates
DAYS = [date(2026, 12, 10), date(2027, 3, 1), date(2026, 12, 31), date(2028, 2, 29), date.today()]


@pytest.mark.parametrize("today", DAYS)
def test_sample_data_is_realistic_on_any_day(today):
    engine = make_engine(database_path())
    reset(engine, today)
    with engine.connect() as conn:
        orgs = conn.execute(select(organizations)).all()
        people = conn.execute(select(contacts)).all()
        all_deals = conn.execute(select(deals)).all()
        logged = conn.execute(select(activities)).all()
        people_signed_in = conn.scalar(select(func.count()).select_from(users))
    engine.dispose()

    assert people_signed_in == 0
    assert all(r.created_by is None for rows in (orgs, people, all_deals, logged) for r in rows)
    assert (len(orgs), len(people), len(all_deals), len(logged)) == (15, 40, 60, 120)
    assert len({o.industry for o in orgs}) >= 5
    assert {c.status for c in people} == {"lead", "qualified", "customer"}
    assert {d.stage for d in all_deals} == {
        "new",
        "qualified",
        "proposal",
        "negotiation",
        "won",
        "lost",
    }
    for stage in ("won", "lost"):
        months = {d.actual_close_date.strftime("%Y-%m") for d in all_deals if d.stage == stage}
        assert months == set(last_months(today))
    assert all(d.actual_close_date <= today for d in all_deals if d.actual_close_date)
    assert any(
        d.actual_close_date is None and d.expected_close_date < today
        for d in all_deals
        if d.stage == "new"
    )
    due = [a.follow_up_date for a in logged if a.follow_up_date and not a.done]
    assert any(d < today for d in due) and any(d >= today for d in due)
    assert max(a.occurred_at for a in logged).date() <= today
    assert any(a.type == "stage_change" for a in logged)
    # Each contact belongs to the organization its email address names
    by_id = {o.id: o for o in orgs}
    assert all(
        by_id[c.organization_id].name.split()[0].lower() in c.email
        for c in people
        if c.organization_id
    )
    contact_orgs = {c.id: c.organization_id for c in people}
    assert all(contact_orgs[d.contact_id] == d.organization_id for d in all_deals)
    positions = Counter((d.stage, d.position) for d in all_deals)
    assert max(positions.values()) == 1


def names():
    with running() as client:
        return [o["name"] for o in client.get("/api/organizations").json()]


def empty_organizations():
    with running() as client:
        listed = client.get("/api/organizations").json()
        for organization in listed:
            client.delete(f"/api/organizations/{organization['id']}")
    return len(listed)


def test_a_new_database_is_filled_and_restarts_keep_changes():
    assert empty_organizations() == 15
    with running() as client:
        client.post("/api/organizations", json={"name": "Mine"})
    assert names() == ["Mine"]


def test_an_emptied_database_stays_empty_and_reset_restores(migrated_database):
    shutil.copy(migrated_database, database_path())
    assert names() == []
    engine = make_engine(database_path())
    reset(engine)
    engine.dispose()
    assert len(names()) == 15


def test_on_postgres_only_an_empty_database_is_filled(migrated_database, monkeypatch):
    shutil.copy(migrated_database, database_path())
    engine = make_engine(database_path())
    # The rule turns on the dialect's name alone, so SQLite can stand in
    monkeypatch.setattr(engine.dialect, "name", "postgresql")

    def counted():
        with engine.connect() as conn:
            return conn.scalar(select(func.count()).select_from(organizations))

    assert restore(engine) == "Sample data added"
    assert restore(engine) == "The database has records, so nothing was changed"
    assert counted() == 15
    with pytest.raises(RuntimeError):
        reset(engine)
    engine.dispose()
