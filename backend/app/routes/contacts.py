from fastapi import APIRouter
from sqlalchemy import func, insert, or_, select, update

from .. import schemas
from ..db import activities, contacts, deals, organizations
from ..queries import activity_query, contact_query, deal_query, newest_first, rows
from ..services.deletes import delete_contact
from .common import Conn, CurrentPerson, added, check_link, get_row

router = APIRouter(prefix="/contacts", tags=["contacts"])


def one(conn, contact_id: int) -> dict:
    get_row(conn, contacts, contact_id)
    return rows(conn, contact_query().where(contacts.c.id == contact_id))[0]


@router.get("", response_model=list[schemas.Contact])
def list_contacts(conn: Conn):
    return rows(conn, contact_query().order_by(func.lower(contacts.c.name)))


@router.post("", response_model=schemas.Contact, status_code=201)
def create_contact(body: schemas.ContactCreate, conn: Conn, person: CurrentPerson):
    check_link(conn, organizations, body.organization_id, "organization_id")
    new_id = conn.execute(
        insert(contacts).values(**body.model_dump(), **added(person)).returning(contacts.c.id)
    ).scalar_one()
    return one(conn, new_id)


@router.get("/{contact_id}", response_model=schemas.ContactDetail)
def get_contact(contact_id: int, conn: Conn):
    contact = one(conn, contact_id)
    # The timeline covers the contact and the deals they are main contact on
    their_deals = select(deals.c.id).where(deals.c.contact_id == contact_id)
    timeline = activity_query().where(
        or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(their_deals))
    )
    return {
        **contact,
        "deals": rows(
            conn, deal_query().where(deals.c.contact_id == contact_id).order_by(deals.c.id.desc())
        ),
        "activities": rows(conn, newest_first(timeline)),
    }


@router.patch("/{contact_id}", response_model=schemas.Contact)
def update_contact(contact_id: int, body: schemas.ContactUpdate, conn: Conn, person: CurrentPerson):
    get_row(conn, contacts, contact_id)
    changes = body.model_dump(exclude_unset=True)
    check_link(conn, organizations, changes.get("organization_id"), "organization_id")
    if changes:
        conn.execute(
            update(contacts)
            .where(contacts.c.id == contact_id)
            .values(**changes, updated_by=person.id)
        )
    return one(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def remove_contact(contact_id: int, conn: Conn, person: CurrentPerson):
    get_row(conn, contacts, contact_id)
    delete_contact(conn, contact_id, person.id)
