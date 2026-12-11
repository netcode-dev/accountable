def make(api, stage="new", names="ABC"):
    # Created in reverse so the column reads in the given order
    return {name: api.deal(name, stage=stage) for name in reversed(names)}


def test_new_cards_go_to_the_top(api):
    make(api)
    assert api.column("new") == ["A", "B", "C"]
    api.deal("D")
    assert api.column("new") == ["D", "A", "B", "C"]


def test_reorder_within_a_column(api):
    deals = make(api)
    api.move(deals["A"], "new", 2)
    assert api.column("new") == ["B", "C", "A"]
    api.move(deals["A"], "new", 0)
    assert api.column("new") == ["A", "B", "C"]
    api.move(deals["C"], "new", 1)
    assert api.column("new") == ["A", "C", "B"]


def test_move_to_top_middle_bottom_and_empty_column(api):
    deals = make(api)
    others = make(api, "proposal", "XY")
    api.move(deals["A"], "proposal", 0)
    api.move(deals["B"], "proposal", 2)
    api.move(deals["C"], "proposal", 99)
    assert api.column("proposal") == ["A", "X", "B", "Y", "C"]
    assert api.column("new") == []
    api.move(others["X"], "negotiation", 0)
    assert api.column("negotiation") == ["X"]


def test_stage_edit_goes_to_the_top_and_closes_the_gap(api):
    deals = make(api)
    make(api, "qualified", "XY")
    api.patch(f"deals/{deals['B']['id']}", stage="qualified")
    assert api.column("qualified") == ["B", "X", "Y"]
    assert api.column("new") == ["A", "C"]


def test_other_edits_keep_the_place(api):
    deals = make(api)
    api.patch(f"deals/{deals['B']['id']}", value_cents=100)
    assert api.column("new") == ["A", "B", "C"]


def test_no_gaps_after_delete(api):
    deals = make(api)
    api.delete(f"deals/{deals['B']['id']}")
    assert api.column("new") == ["A", "C"]
