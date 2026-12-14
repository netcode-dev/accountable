from datetime import date, datetime

from sqlalchemy import Connection, bindparam, func, insert, select, update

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
# Names the Postgres lock that everything moving cards takes
POSITIONS_LOCK = 1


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


def lock_positions(conn: Connection) -> None:
    # Held until the transaction ends. SQLite already allows only one writer
    if conn.dialect.name == "postgresql":
        conn.execute(select(func.pg_advisory_xact_lock(POSITIONS_LOCK)))


def lock(conn: Connection, deal_id: int) -> None:
    lock_positions(conn)
    # A no-op write takes SQLite's write lock before positions are read
    if is_id(deal_id):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=deals.c.position))


def renumber(conn: Connection, ids: list[int]) -> None:
    if not ids:
        return
    # One batch, as each statement is a round trip to a hosted database
    statement = (
        update(deals)
        .where(deals.c.id == bindparam("deal_id"))
        .values(position=bindparam("new_position"))
    )
    conn.execute(statement, [{"deal_id": i, "new_position": p} for p, i in enumerate(ids)])


def column_ids(conn: Connection, stage: str, without: int | None = None) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    return [i for i in conn.scalars(query) if i != without]


def place(conn: Connection, deal_id: int, stage: str, position: int) -> None:
    ids = column_ids(conn, stage, without=deal_id)
    ids.insert(position, deal_id)
    renumber(conn, ids)


def close_gaps(conn: Connection, stage: str) -> None:
    renumber(conn, column_ids(conn, stage))


def log_stage_change(
    conn: Connection, deal_id: int, old: str, new: str, now: datetime, person_id: str
) -> None:
    conn.execute(
        insert(activities).values(
            type="stage_change",
            deal_id=deal_id,
            description=f"Moved from {old.title()} to {new.title()}",
            occurred_at=now,
            done=False,
            created_by=person_id,
            updated_by=person_id,
        )
    )


def create_deal(conn: Connection, values: dict, today: date, person_id: str) -> int:
    lock_positions(conn)
    values = new_deal_values(values, today)
    statement = insert(deals).values(**values, created_by=person_id, updated_by=person_id)
    deal_id = conn.execute(statement.returning(deals.c.id)).scalar_one()
    place(conn, deal_id, values["stage"], 0)
    return deal_id


def change_deal(
    conn: Connection,
    current,
    changes: dict,
    now: datetime,
    person_id: str,
    position: int | None = None,
) -> None:
    """Apply edits to a deal. A position is given for moves on the board."""
    changes = changed_deal_values(current, changes, now.date())
    stage = changes.get("stage", current.stage)
    stage_changed = stage != current.stage
    if changes:
        statement = update(deals).where(deals.c.id == current.id)
        conn.execute(statement.values(**changes, updated_by=person_id))
    if position is not None or stage_changed:
        place(conn, current.id, stage, position or 0)
    if stage_changed:
        close_gaps(conn, current.stage)
        log_stage_change(conn, current.id, current.stage, stage, now, person_id)
