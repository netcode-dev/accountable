from datetime import date, datetime, timedelta

import pytest
from app import clock

# Late evening in UTC is already the next day in Auckland
ZONE = "Pacific/Auckland"
UTC_MOMENT = datetime(2026, 12, 14, 23, 30)
THERE = date(2026, 12, 15)


@pytest.fixture(autouse=True)
def team_in_another_day(monkeypatch):
    class Frozen(datetime):
        @classmethod
        def now(cls, tz=None):
            return UTC_MOMENT.replace(tzinfo=clock.ZoneInfo("UTC")).astimezone(tz)

    monkeypatch.setattr(clock, "datetime", Frozen)
    monkeypatch.setenv("TIME_ZONE", ZONE)


def test_today_and_now_are_the_teams():
    assert clock.today() == THERE
    assert clock.now() == datetime(2026, 12, 15, 12, 30)


def test_close_dates_and_activity_times_follow_the_team(api):
    deal = api.deal(stage="won")
    assert deal["actual_close_date"] == str(THERE)
    activity = api.activity(deal_id=deal["id"])
    assert activity["occurred_at"].startswith("2026-12-15T12:30")
    assert deal["created_at"].startswith("2026-12-15T12:30")
    assert api.get("me")["time_zone"] == ZONE


def test_late_and_overdue_follow_the_team(api):
    contact = api.contact()
    for name, days in [("Yesterday", -1), ("Today", 0)]:
        due = str(THERE + timedelta(days=days))
        api.activity(name, contact_id=contact["id"], follow_up_date=due)
    follow_ups = api.get("dashboard")["follow_ups"]
    assert [a["description"] for a in follow_ups["overdue"]] == ["Yesterday"]
    assert [a["description"] for a in follow_ups["upcoming"]] == ["Today"]
    assert api.get("dashboard")["months"][-1]["month"] == "2026-12"
