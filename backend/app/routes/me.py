from fastapi import APIRouter

from .. import schemas
from ..config import time_zone
from .common import CurrentPerson

router = APIRouter(prefix="/me", tags=["me"])


@router.get("", response_model=schemas.Me)
def get_me(person: CurrentPerson):
    return {"id": person.id, "name": person.name, "email": person.email, "time_zone": time_zone()}
