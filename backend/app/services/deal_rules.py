from datetime import date, datetime

from sqlalchemy import Connection, insert, select, update

from ..db import activities, deals, is_id

USUAL_PROBABILITY = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}
STAGES = list(USUAL_PROBABILITY)
OPEN_STAGES = STAGES[:4]
CLOSED_STAGES = STAGES[4:]


def new_deal_values(values: dict, today: date) -> dict:
    values = dict(values)
    if values.get("probability") is None:
        values["probability"] = USUAL_PROBABILITY[values["stage"]]
    closed = values["stage"] in CLOSED_STAGES
    values["actual_close_date"] = (values.get("actual_close_date") or today) if closed else None
    return values


def changed_deal_values(current, changes: dict, today: date) -> dict:
    changes = dict(changes)
    stage = changes.get("stage", current.stage)
    stage_changed = stage != current.stage
    if changes.get("probability") is None:
        changes.pop("probability", None)
        if stage_changed:
            changes["probability"] = USUAL_PROBABILITY[stage]
    if stage not in CLOSED_STAGES:
        changes["actual_close_date"] = None
    elif changes.get("actual_close_date") is None:
        changes.pop("actual_close_date", None)
        if stage_changed:
            changes["actual_close_date"] = today
    return changes


def lock(conn: Connection, deal_id: int) -> None:
    # A no-op write takes SQLite's write lock before positions are read
    if is_id(deal_id):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=deals.c.position))


def renumber(conn: Connection, ids: list[int]) -> None:
    for position, deal_id in enumerate(ids):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=position))


def column_ids(conn: Connection, stage: str, without: int | None = None) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    return [i for i in conn.scalars(query) if i != without]


def place(conn: Connection, deal_id: int, stage: str, position: int) -> None:
    ids = column_ids(conn, stage, without=deal_id)
    ids.insert(position, deal_id)
    renumber(conn, ids)


def close_gaps(conn: Connection, stage: str) -> None:
    renumber(conn, column_ids(conn, stage))


def log_stage_change(conn: Connection, deal_id: int, old: str, new: str, now: datetime) -> None:
    conn.execute(
        insert(activities).values(
            type="stage_change",
            deal_id=deal_id,
            description=f"Moved from {old.title()} to {new.title()}",
            occurred_at=now,
            done=False,
        )
    )


def create_deal(conn: Connection, values: dict, today: date) -> int:
    values = new_deal_values(values, today)
    deal_id = conn.execute(insert(deals).values(**values).returning(deals.c.id)).scalar_one()
    place(conn, deal_id, values["stage"], 0)
    return deal_id


def change_deal(
    conn: Connection, current, changes: dict, now: datetime, position: int | None = None
) -> None:
    """Apply edits to a deal. A position is given for moves on the board."""
    changes = changed_deal_values(current, changes, now.date())
    stage = changes.get("stage", current.stage)
    stage_changed = stage != current.stage
    if changes:
        conn.execute(update(deals).where(deals.c.id == current.id).values(**changes))
    if position is not None or stage_changed:
        place(conn, current.id, stage, position or 0)
    if stage_changed:
        close_gaps(conn, current.stage)
        log_stage_change(conn, current.id, current.stage, stage, now)
