from sqlalchemy import Connection, delete, update

from ..db import activities, contacts, deals, organizations
from .deal_rules import close_gaps


def delete_organization(conn: Connection, organization_id: int) -> None:
    for table in (contacts, deals):
        conn.execute(
            update(table)
            .where(table.c.organization_id == organization_id)
            .values(organization_id=None)
        )
    conn.execute(delete(organizations).where(organizations.c.id == organization_id))


def delete_contact(conn: Connection, contact_id: int) -> None:
    conn.execute(update(deals).where(deals.c.contact_id == contact_id).values(contact_id=None))
    conn.execute(delete(activities).where(activities.c.contact_id == contact_id))
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))


def delete_deal(conn: Connection, deal_id: int, stage: str) -> None:
    conn.execute(delete(activities).where(activities.c.deal_id == deal_id))
    conn.execute(delete(deals).where(deals.c.id == deal_id))
    close_gaps(conn, stage)
