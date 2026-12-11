from datetime import date

from fastapi import APIRouter

from .. import schemas
from ..services.dashboard import dashboard
from .common import Conn

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=schemas.Dashboard)
def get_dashboard(conn: Conn):
    return dashboard(conn, date.today())
