from fastapi import APIRouter
from sqlalchemy import func, insert, update

from .. import schemas
from ..db import contacts, deals, organizations
from ..queries import contact_query, deal_query, organization_query, rows
from ..services.deletes import delete_organization
from .common import Conn, CurrentPerson, added, get_row

router = APIRouter(prefix="/organizations", tags=["organizations"])


def one(conn, organization_id: int) -> dict:
    get_row(conn, organizations, organization_id)
    return rows(conn, organization_query().where(organizations.c.id == organization_id))[0]


@router.get("", response_model=list[schemas.Organization])
def list_organizations(conn: Conn):
    return rows(conn, organization_query().order_by(func.lower(organizations.c.name)))


@router.post("", response_model=schemas.Organization, status_code=201)
def create_organization(body: schemas.OrganizationCreate, conn: Conn, person: CurrentPerson):
    new_id = conn.execute(
        insert(organizations)
        .values(**body.model_dump(), **added(person))
        .returning(organizations.c.id)
    ).scalar_one()
    return one(conn, new_id)


@router.get("/{organization_id}", response_model=schemas.OrganizationDetail)
def get_organization(organization_id: int, conn: Conn):
    return {
        **one(conn, organization_id),
        "contacts": rows(
            conn,
            contact_query()
            .where(contacts.c.organization_id == organization_id)
            .order_by(func.lower(contacts.c.name)),
        ),
        "deals": rows(
            conn,
            deal_query()
            .where(deals.c.organization_id == organization_id)
            .order_by(deals.c.id.desc()),
        ),
    }


@router.patch("/{organization_id}", response_model=schemas.Organization)
def update_organization(
    organization_id: int, body: schemas.OrganizationUpdate, conn: Conn, person: CurrentPerson
):
    get_row(conn, organizations, organization_id)
    changes = body.model_dump(exclude_unset=True)
    if changes:
        conn.execute(
            update(organizations)
            .where(organizations.c.id == organization_id)
            .values(**changes, updated_by=person.id)
        )
    return one(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def remove_organization(organization_id: int, conn: Conn, person: CurrentPerson):
    get_row(conn, organizations, organization_id)
    delete_organization(conn, organization_id, person.id)
