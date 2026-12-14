from datetime import date, datetime
from zoneinfo import ZoneInfo

from .config import time_zone


def now() -> datetime:
    """The team's local time, without a zone, as the database holds it."""
    return datetime.now(ZoneInfo(time_zone())).replace(tzinfo=None)


def today() -> date:
    return now().date()
