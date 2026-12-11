from sqlalchemy import Select, func, select

from .db import activities, contacts, deals, organizations


def organization_query() -> Select:
    return select(organizations)


def contact_query() -> Select:
    return select(contacts, organizations.c.name.label("organization_name")).outerjoin(
        organizations, contacts.c.organization_id == organizations.c.id
    )


def deal_query() -> Select:
    return (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
        )
        .outerjoin(organizations, deals.c.organization_id == organizations.c.id)
        .outerjoin(contacts, deals.c.contact_id == contacts.c.id)
    )


def activity_query() -> Select:
    # The organization is the deal's, or the contact's
    return (
        select(
            activities,
            contacts.c.name.label("contact_name"),
            deals.c.name.label("deal_name"),
            organizations.c.name.label("organization_name"),
        )
        .outerjoin(contacts, activities.c.contact_id == contacts.c.id)
        .outerjoin(deals, activities.c.deal_id == deals.c.id)
        .outerjoin(
            organizations,
            organizations.c.id
            == func.coalesce(deals.c.organization_id, contacts.c.organization_id),
        )
    )


def newest_first(query: Select) -> Select:
    return query.order_by(activities.c.occurred_at.desc(), activities.c.id.desc())


def rows(conn, query: Select) -> list[dict]:
    return [dict(row) for row in conn.execute(query).mappings()]
