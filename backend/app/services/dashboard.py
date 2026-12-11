from datetime import date
from typing import TypedDict

from sqlalchemy import Connection, select

from ..db import activities, deals
from ..queries import activity_query, deal_query, newest_first, rows
from .deal_rules import OPEN_STAGES, STAGES


class MonthWon(TypedDict):
    month: str
    deals: int
    revenue_cents: int


def last_months(today: date, count: int = 12) -> list[str]:
    current = today.year * 12 + today.month - 1
    return [f"{m // 12}-{m % 12 + 1:02d}" for m in range(current - count + 1, current + 1)]


def dashboard(conn: Connection, today: date) -> dict:
    all_deals = conn.execute(select(deals)).all()
    open_deals = [d for d in all_deals if d.stage in OPEN_STAGES]

    # Won deals by month of actual close
    months = {m: MonthWon(month=m, deals=0, revenue_cents=0) for m in last_months(today)}
    for deal in all_deals:
        if deal.stage == "won" and deal.actual_close_date:
            month = months.get(deal.actual_close_date.strftime("%Y-%m"))
            if month:
                month["deals"] += 1
                month["revenue_cents"] += deal.value_cents

    # Each funnel stage includes the value that reached it or went beyond
    reached = STAGES[: STAGES.index("won") + 1]
    funnel = [
        {
            "stage": stage,
            "value_cents": sum(d.value_cents for d in all_deals if d.stage in reached[i:]),
        }
        for i, stage in enumerate(reached)
    ]

    closing_soon = rows(
        conn,
        deal_query()
        .where(deals.c.stage.in_(OPEN_STAGES), deals.c.expected_close_date.is_not(None))
        .order_by(deals.c.expected_close_date, deals.c.id)
        .limit(6),
    )

    due = rows(
        conn,
        activity_query()
        .where(activities.c.follow_up_date.is_not(None), activities.c.done.is_(False))
        .order_by(activities.c.follow_up_date, activities.c.id),
    )

    return {
        "open_deals": len(open_deals),
        "open_value_cents": sum(d.value_cents for d in open_deals),
        "expected_revenue_cents": sum(d.value_cents * d.probability for d in open_deals) / 100,
        "months": list(months.values()),
        "funnel": funnel,
        "closing_soon": closing_soon,
        "follow_ups": {
            "overdue": [a for a in due if a["follow_up_date"] < today],
            "upcoming": [a for a in due if a["follow_up_date"] >= today],
        },
        "recent_activity": rows(conn, newest_first(activity_query()).limit(10)),
    }
