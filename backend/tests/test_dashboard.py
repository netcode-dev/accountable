from datetime import date, timedelta

from app.services.dashboard import last_months


def test_last_months_cross_the_year():
    months = last_months(date(2027, 2, 1))
    assert (len(months), months[0], months[-1]) == (12, "2026-03", "2027-02")


def test_empty_dashboard(api):
    data = api.get("dashboard")
    assert (data["open_deals"], data["open_value_cents"], data["expected_revenue_cents"]) == (
        0,
        0,
        0,
    )
    assert len(data["months"]) == 12 and all(m["deals"] == 0 for m in data["months"])
    assert data["closing_soon"] == [] and data["recent_activity"] == []


def test_won_by_month_includes_empty_months(api, today):
    last_month = today.replace(day=1) - timedelta(days=1)
    api.deal("A", stage="won", value_cents=1000)
    api.deal("B", stage="won", value_cents=500, actual_close_date=str(last_month))
    api.deal("Old", stage="won", value_cents=9, actual_close_date=str(today - timedelta(days=400)))
    api.deal("L", stage="lost", value_cents=7)
    months = api.get("dashboard")["months"]
    assert (months[-1]["deals"], months[-1]["revenue_cents"]) == (1, 1000)
    assert (months[-2]["deals"], months[-2]["revenue_cents"]) == (1, 500)
    assert sum(m["deals"] for m in months) == 2


def test_open_totals_and_funnel(api):
    api.deal("N", value_cents=100_00)
    api.deal("P", stage="proposal", value_cents=200_00, probability=33)
    api.deal("W", stage="won", value_cents=400_00)
    api.deal("L", stage="lost", value_cents=800_00)
    data = api.get("dashboard")
    assert (data["open_deals"], data["open_value_cents"]) == (2, 300_00)
    assert data["expected_revenue_cents"] == 100_00 * 0.10 + 200_00 * 0.33
    funnel = {f["stage"]: f["value_cents"] for f in data["funnel"]}
    assert funnel == {
        "new": 700_00,
        "qualified": 600_00,
        "proposal": 600_00,
        "negotiation": 400_00,
        "won": 400_00,
    }


def test_follow_ups_split_at_today_and_leave_when_done(api, today):
    contact = api.contact()
    for name, days in [("Late", -1), ("Today", 0), ("Soon", 3)]:
        api.activity(
            name, contact_id=contact["id"], follow_up_date=str(today + timedelta(days=days))
        )
    api.activity("None", contact_id=contact["id"])
    follow_ups = api.get("dashboard")["follow_ups"]
    assert [a["description"] for a in follow_ups["overdue"]] == ["Late"]
    assert [a["description"] for a in follow_ups["upcoming"]] == ["Today", "Soon"]
    api.patch(f"activities/{follow_ups['overdue'][0]['id']}", done=True)
    assert api.get("dashboard")["follow_ups"]["overdue"] == []


def test_closing_soon_is_six_open_deals_late_first(api, today):
    for days in [30, -5, 10, 20, -1, 40, 50, 60]:
        api.deal(str(days), expected_close_date=str(today + timedelta(days=days)))
    api.deal("No date")
    api.deal("Won", stage="won", expected_close_date=str(today - timedelta(days=9)))
    soon = api.get("dashboard")["closing_soon"]
    assert [d["name"] for d in soon] == ["-5", "-1", "10", "20", "30", "40"]


def test_recent_activity_is_the_ten_latest(api):
    deal = api.deal()
    for day in range(1, 13):
        api.activity(str(day), deal_id=deal["id"], occurred_at=f"2026-01-{day:02d}T09:00:00")
    api.move(deal, "won")
    recent = api.get("dashboard")["recent_activity"]
    assert len(recent) == 10
    assert recent[0]["type"] == "stage_change"
    assert [a["description"] for a in recent[1:3]] == ["12", "11"]
