import unicodedata

from sqlalchemy import Connection, Table, select

from ..db import contacts, deals, organizations

PER_GROUP = 5
SEARCHED = {"organizations": organizations, "contacts": contacts, "deals": deals}


def fold(text: str) -> str:
    # One form for comparing, so case and the way accents are typed make no difference
    return unicodedata.normalize("NFC", text.casefold())


def search(conn: Connection, query: str) -> dict[str, list[dict]]:
    """Records whose name holds the query, a few of each kind in name order."""
    term = fold(query.strip())
    return {group: _matches(conn, table, term) for group, table in SEARCHED.items()}


def _matches(conn: Connection, table: Table, term: str) -> list[dict]:
    if not term:
        return []
    # Compared here, not in SQL, as SQLite and Postgres ignore case differently
    found = [
        row
        for row in conn.execute(select(table.c.id, table.c.name)).mappings()
        if term in fold(row["name"])
    ]
    found.sort(key=lambda row: (fold(row["name"]), row["id"]))
    return [dict(row) for row in found[:PER_GROUP]]
