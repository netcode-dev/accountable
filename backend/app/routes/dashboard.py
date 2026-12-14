from fastapi import APIRouter

from .. import clock, schemas
from ..services.dashboard import dashboard
from .common import Conn

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=schemas.Dashboard)
def get_dashboard(conn: Conn):
    return dashboard(conn, clock.today())
