def linked(api):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    deal = api.deal(organization_id=organization["id"], contact_id=contact["id"])
    api.activity("On contact", contact_id=contact["id"])
    api.activity("On deal", deal_id=deal["id"])
    return organization, contact, deal


def logged(api):
    return sorted(a["description"] for a in api.get("dashboard")["recent_activity"])


def test_deleting_an_organization_unlinks_and_keeps(api):
    organization, contact, deal = linked(api)
    api.delete(f"organizations/{organization['id']}")
    assert api.get(f"contacts/{contact['id']}")["organization_id"] is None
    assert api.get(f"deals/{deal['id']}")["organization_id"] is None
    assert logged(api) == ["On contact", "On deal"]


def test_deleting_a_contact_unlinks_deals_and_deletes_its_activities(api):
    _, contact, deal = linked(api)
    api.delete(f"contacts/{contact['id']}")
    kept = api.get(f"deals/{deal['id']}")
    assert kept["contact_id"] is None and kept["organization_id"] is not None
    assert logged(api) == ["On deal"]


def test_deleting_a_deal_deletes_its_activities(api):
    _, contact, deal = linked(api)
    api.delete(f"deals/{deal['id']}")
    api.get(f"contacts/{contact['id']}")
    assert logged(api) == ["On contact"]


def test_deleting_an_activity_deletes_only_it(api):
    _, contact, deal = linked(api)
    entry = api.get(f"deals/{deal['id']}")["activities"][0]
    api.delete(f"activities/{entry['id']}")
    api.get(f"deals/{deal['id']}")
    assert logged(api) == ["On contact"]
