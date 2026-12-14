from sqlalchemy import Connection, delete, update

from ..db import activities, contacts, deals, organizations
from .deal_rules import close_gaps, lock_positions


def delete_organization(conn: Connection, organization_id: int, person_id: str) -> None:
    for table in (contacts, deals):
        conn.execute(
            update(table)
            .where(table.c.organization_id == organization_id)
            .values(organization_id=None, updated_by=person_id)
        )
    conn.execute(delete(organizations).where(organizations.c.id == organization_id))


def delete_contact(conn: Connection, contact_id: int, person_id: str) -> None:
    conn.execute(
        update(deals)
        .where(deals.c.contact_id == contact_id)
        .values(contact_id=None, updated_by=person_id)
    )
    conn.execute(delete(activities).where(activities.c.contact_id == contact_id))
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))


def delete_deal(conn: Connection, deal_id: int, stage: str) -> None:
    lock_positions(conn)
    conn.execute(delete(activities).where(activities.c.deal_id == deal_id))
    conn.execute(delete(deals).where(deals.c.id == deal_id))
    close_gaps(conn, stage)
