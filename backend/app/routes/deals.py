from fastapi import APIRouter

from .. import clock, schemas
from ..db import activities, contacts, deals, organizations
from ..queries import activity_query, deal_query, newest_first, rows
from ..services import deal_rules
from ..services.deletes import delete_deal
from .common import Conn, CurrentPerson, check_link, get_row, invalid

router = APIRouter(prefix="/deals", tags=["deals"])


def one(conn, deal_id: int) -> dict:
    get_row(conn, deals, deal_id)
    return rows(conn, deal_query().where(deals.c.id == deal_id))[0]


def check_links(conn, values: dict) -> None:
    check_link(conn, organizations, values.get("organization_id"), "organization_id")
    check_link(conn, contacts, values.get("contact_id"), "contact_id")


@router.get("", response_model=list[schemas.Deal])
def list_deals(conn: Conn):
    return rows(conn, deal_query().order_by(deals.c.position, deals.c.id))


@router.post("", response_model=schemas.Deal, status_code=201)
def create_deal(body: schemas.DealCreate, conn: Conn, person: CurrentPerson):
    values = body.model_dump()
    check_links(conn, values)
    return one(conn, deal_rules.create_deal(conn, values, clock.today(), person.id))


@router.get("/{deal_id}", response_model=schemas.DealDetail)
def get_deal(deal_id: int, conn: Conn):
    return {
        **one(conn, deal_id),
        "activities": rows(
            conn, newest_first(activity_query().where(activities.c.deal_id == deal_id))
        ),
    }


@router.patch("/{deal_id}", response_model=schemas.Deal)
def update_deal(deal_id: int, body: schemas.DealUpdate, conn: Conn, person: CurrentPerson):
    deal_rules.lock(conn, deal_id)
    current = get_row(conn, deals, deal_id)
    changes = body.model_dump(exclude_unset=True)
    check_links(conn, changes)
    # A deal that stays closed keeps a close date
    stays_closed = (
        current.stage in deal_rules.CLOSED_STAGES
        and changes.get("stage", current.stage) == current.stage
    )
    if stays_closed and "actual_close_date" in changes and changes["actual_close_date"] is None:
        raise invalid("actual_close_date", "Enter the close date")
    deal_rules.change_deal(conn, current, changes, clock.now(), person.id)
    return one(conn, deal_id)


@router.post("/{deal_id}/move", response_model=schemas.Deal)
def move_deal(deal_id: int, body: schemas.DealMove, conn: Conn, person: CurrentPerson):
    deal_rules.lock(conn, deal_id)
    current = get_row(conn, deals, deal_id)
    deal_rules.change_deal(
        conn, current, {"stage": body.stage}, clock.now(), person.id, position=body.position
    )
    return one(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def remove_deal(deal_id: int, conn: Conn):
    deal_rules.lock(conn, deal_id)
    current = get_row(conn, deals, deal_id)
    delete_deal(conn, deal_id, current.stage)
