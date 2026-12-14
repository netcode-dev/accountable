from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy import Connection, Table, select

from ..auth import InvalidToken, KeysUnavailable, Person
from ..db import is_id
from ..services import people


def get_connection(request: Request):
    with request.app.state.engine.begin() as conn:
        yield conn


# Function scope commits before the response is sent
Conn = Annotated[Connection, Depends(get_connection, scope="function")]


def unauthorized() -> HTTPException:
    return HTTPException(401, "Sign in to continue", headers={"WWW-Authenticate": "Bearer"})


def checked_person(request: Request) -> Person:
    """Who the request's token says is asking. Reads no database."""
    check = request.app.state.token_check
    if check is None:
        raise HTTPException(503, "Sign-in is not set up")
    scheme, _, token = request.headers.get("Authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise unauthorized()
    try:
        return check.person(token)
    except InvalidToken:
        raise unauthorized() from None
    except KeysUnavailable:
        raise HTTPException(503, "Sign-in could not be checked. Try again.") from None


def current_person(person: Annotated[Person, Depends(checked_person)], conn: Conn) -> Person:
    people.remember(conn, person)
    return person


CurrentPerson = Annotated[Person, Depends(current_person)]


def added(person: Person) -> dict[str, str]:
    return {"created_by": person.id, "updated_by": person.id}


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
