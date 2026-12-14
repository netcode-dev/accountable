import unicodedata

import pytest

NOTHING = {"organizations": [], "contacts": [], "deals": []}


def names(api, query, group="organizations"):
    return [m["name"] for m in api.request("GET", "search", 200, params={"q": query})[group]]


def test_part_of_a_name_in_any_case_finds_each_kind(api):
    organization = api.organization("Northwind Traders")
    contact = api.contact("Winnie North")
    deal = api.deal("North rollout")
    found = api.request("GET", "search", 200, params={"q": "  nORth "})
    assert found == {
        "organizations": [{"id": organization["id"], "name": "Northwind Traders"}],
        "contacts": [{"id": contact["id"], "name": "Winnie North"}],
        "deals": [{"id": deal["id"], "name": "North rollout"}],
    }


@pytest.mark.parametrize("query", ["émile", "ÉMILE", unicodedata.normalize("NFD", "Émile")])
def test_accented_letters_ignore_case(api, query):
    api.organization("Émile & Sons")
    assert names(api, query) == ["Émile & Sons"]


def test_a_longer_case_form_matches(api):
    api.organization("Straße Works")
    assert names(api, "STRASSE") == ["Straße Works"]


@pytest.mark.parametrize("query,expected", [("%", "100% Cotton"), ("_", "snake_case Ltd")])
def test_wildcard_characters_are_matched_as_typed(api, query, expected):
    for name in ["100% Cotton", "snake_case Ltd", "Plain"]:
        api.organization(name)
    assert names(api, query) == [expected]


def test_five_of_each_in_name_order(api):
    for letter in "gbfadce":
        api.organization(f"{letter} Company")
    assert names(api, "company") == [f"{letter} Company" for letter in "abcde"]


@pytest.mark.parametrize("query", ["", "   ", "zzz", "x" * 200])
def test_no_matches(api, query):
    api.organization()
    assert api.request("GET", "search", 200, params={"q": query}) == NOTHING


def test_an_overlong_query_is_refused(api):
    api.request("GET", "search", 422, params={"q": "x" * 201})
