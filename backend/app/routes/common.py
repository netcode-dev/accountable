from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy import Connection, Table, select

from ..db import is_id


def get_connection(request: Request):
    with request.app.state.engine.begin() as conn:
        yield conn


# Function scope commits before the response is sent
Conn = Annotated[Connection, Depends(get_connection, scope="function")]


def not_found() -> HTTPException:
    return HTTPException(404, "This record no longer exists")


def get_row(conn: Connection, table: Table, record_id: int):
    row = (
        conn.execute(select(table).where(table.c.id == record_id)).first()
        if is_id(record_id)
        else None
    )
    if row is None:
        raise not_found()
    return row


def invalid(field: str, message: str) -> HTTPException:
    return HTTPException(422, [{"loc": ["body", field], "msg": message}])


def check_link(conn: Connection, table: Table, record_id: int | None, field: str) -> None:
    if record_id is None:
        return
    if (
        not is_id(record_id)
        or conn.execute(select(table.c.id).where(table.c.id == record_id)).first() is None
    ):
        raise invalid(field, "This record no longer exists")
