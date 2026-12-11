from datetime import timedelta

import pytest

USUAL = [
    ("new", 10),
    ("qualified", 25),
    ("proposal", 50),
    ("negotiation", 75),
    ("won", 100),
    ("lost", 0),
]


@pytest.mark.parametrize("stage,probability", USUAL)
def test_each_stage_sets_its_probability(api, stage, probability):
    assert api.deal(stage=stage)["probability"] == probability
    moved = api.move(api.deal("Other", stage="proposal" if stage != "proposal" else "new"), stage)
    assert moved["probability"] == probability


def test_hand_set_probability_survives_until_stage_changes(api):
    deal = api.deal(probability=33)
    assert api.patch(f"deals/{deal['id']}", name="Renamed")["probability"] == 33
    assert api.patch(f"deals/{deal['id']}", stage="new")["probability"] == 33
    assert api.move(deal, "new")["probability"] == 33
    assert api.move(deal, "qualified")["probability"] == 25


def test_stage_change_keeps_probability_sent_with_it(api):
    deal = api.deal()
    assert api.patch(f"deals/{deal['id']}", stage="proposal", probability=60)["probability"] == 60


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closing_sets_today_and_reopening_clears_it(api, today, stage):
    expected = str(today + timedelta(days=30))
    deal = api.deal(expected_close_date=expected)
    closed = api.move(deal, stage)
    assert closed["actual_close_date"] == str(today)
    assert closed["expected_close_date"] == expected
    reopened = api.move(deal, "proposal")
    assert reopened["actual_close_date"] is None
    assert reopened["expected_close_date"] == expected


def test_closing_through_the_form_with_an_empty_date_sets_today(api, today):
    deal = api.deal()
    closed = api.patch(f"deals/{deal['id']}", stage="won", actual_close_date=None)
    assert closed["actual_close_date"] == str(today)


def test_both_close_dates_can_be_edited(api):
    deal = api.deal(stage="won")
    edited = api.patch(
        f"deals/{deal['id']}", actual_close_date="2026-01-15", expected_close_date="2026-01-10"
    )
    assert (edited["actual_close_date"], edited["expected_close_date"]) == (
        "2026-01-15",
        "2026-01-10",
    )
    # Reordering a closed deal keeps its date
    assert api.move(deal, "won")["actual_close_date"] == "2026-01-15"


def timeline(api, deal):
    return [a["description"] for a in api.get(f"deals/{deal['id']}")["activities"]]


def test_stage_changes_are_recorded_from_board_and_form(api):
    deal = api.deal(stage="proposal")
    api.move(deal, "negotiation")
    api.patch(f"deals/{deal['id']}", stage="won")
    assert timeline(api, deal) == [
        "Moved from Negotiation to Won",
        "Moved from Proposal to Negotiation",
    ]
    assert api.get("dashboard")["recent_activity"][0]["type"] == "stage_change"


def test_no_entry_on_create_reorder_or_other_edits(api):
    first, deal = api.deal("A"), api.deal("B")
    api.move(deal, "new", 1)
    api.patch(f"deals/{first['id']}", name="C", stage="new")
    assert timeline(api, deal) == [] and timeline(api, first) == []


def test_stage_entries_cannot_be_edited_or_deleted(api):
    deal = api.deal()
    api.move(deal, "won")
    entry = api.get(f"deals/{deal['id']}")["activities"][0]
    api.patch(f"activities/{entry['id']}", expect=422, description="No")
    api.delete(f"activities/{entry['id']}", expect=422)


def test_a_closed_deal_keeps_a_close_date(api, today):
    deal = api.deal(stage="won")
    api.patch(f"deals/{deal['id']}", expect=422, actual_close_date=None)
    assert api.get(f"deals/{deal['id']}")["actual_close_date"] == str(today)
