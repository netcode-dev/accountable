from typing import Annotated

from fastapi import APIRouter, Query

from .. import schemas
from ..services.search import search
from .common import Conn

router = APIRouter(prefix="/search", tags=["search"])


@router.get("", response_model=schemas.SearchResults)
def get_search(conn: Conn, q: Annotated[str, Query(max_length=200)] = ""):
    return search(conn, q)
