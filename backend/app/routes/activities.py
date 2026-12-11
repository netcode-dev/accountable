from datetime import datetime

from fastapi import APIRouter
from sqlalchemy import delete, insert, update

from .. import schemas
from ..db import activities, contacts, deals
from ..queries import activity_query, rows
from .common import Conn, check_link, get_row, invalid

router = APIRouter(prefix="/activities", tags=["activities"])


def one(conn, activity_id: int) -> dict:
    return rows(conn, activity_query().where(activities.c.id == activity_id))[0]


def get_editable(conn, activity_id: int):
    activity = get_row(conn, activities, activity_id)
    if activity.type == "stage_change":
        raise invalid("type", "Stage changes cannot be edited or deleted")
    return activity


@router.post("", response_model=schemas.Activity, status_code=201)
def create_activity(body: schemas.ActivityCreate, conn: Conn):
    check_link(conn, contacts, body.contact_id, "contact_id")
    check_link(conn, deals, body.deal_id, "deal_id")
    values = body.model_dump()
    values["occurred_at"] = values["occurred_at"] or datetime.now()
    result = conn.execute(insert(activities).values(**values))
    return one(conn, result.inserted_primary_key[0])


@router.patch("/{activity_id}", response_model=schemas.Activity)
def update_activity(activity_id: int, body: schemas.ActivityUpdate, conn: Conn):
    get_editable(conn, activity_id)
    changes = body.model_dump(exclude_unset=True)
    if changes:
        conn.execute(update(activities).where(activities.c.id == activity_id).values(**changes))
    return one(conn, activity_id)


@router.delete("/{activity_id}", status_code=204)
def remove_activity(activity_id: int, conn: Conn):
    get_editable(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))
