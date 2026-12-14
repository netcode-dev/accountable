from sqlalchemy import Connection, select
from sqlalchemy.dialects import postgresql, sqlite

from ..auth import Person
from ..db import users

INSERTS = {"postgresql": postgresql.insert, "sqlite": sqlite.insert}


def remember(conn: Connection, person: Person) -> None:
    """Add the person, or bring their name and email up to date."""
    stored = conn.execute(
        select(users.c.name, users.c.email).where(users.c.id == person.id)
    ).first()
    if stored == (person.name, person.email):
        return
    # Two first requests can arrive together, so this inserts or updates in one statement
    details = {"name": person.name, "email": person.email}
    statement = INSERTS[conn.dialect.name](users).values(id=person.id, **details)
    conn.execute(statement.on_conflict_do_update(index_elements=[users.c.id], set_=details))
