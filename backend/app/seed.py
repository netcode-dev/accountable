import calendar
import random
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, Engine, Table, insert, select

from . import clock
from .config import load_env_file
from .db import (
    activities,
    contacts,
    database_target,
    deals,
    downgrade,
    make_engine,
    organizations,
    upgrade,
)
from .services.deal_rules import USUAL_PROBABILITY

ORGANIZATIONS = [
    ("Alder Foods", "Food and drink"),
    ("Bluepeak Software", "Technology"),
    ("Cedar & Co Interiors", "Design"),
    ("Foxglove Studios", "Media"),
    ("Granite Bank", "Finance"),
    ("Harbor Dental Group", "Healthcare"),
    ("Kestrel Manufacturing", "Manufacturing"),
    ("Lumen Health", "Healthcare"),
    ("Meridian Legal", "Legal"),
    ("Northwind Logistics", "Logistics"),
    ("Orchard Retail", "Retail"),
    ("Pinecrest Schools", "Education"),
    ("Ridgeway Builders", "Construction"),
    ("Solstice Energy", "Energy"),
    ("Tidewater Marine", "Logistics"),
]

PEOPLE = [
    "Priya Shah",
    "Marcus Lee",
    "Elena Rossi",
    "Tom Becker",
    "Aisha Khan",
    "Diego Alvarez",
    "Hana Sato",
    "Owen Clarke",
    "Nadia Haddad",
    "Lukas Weber",
    "Grace Okafor",
    "Mateo Silva",
    "Ingrid Larsen",
    "Ravi Menon",
    "Chloe Martin",
    "Samuel Adeyemi",
    "Mei Chen",
    "Jonas Novak",
    "Fatima Noor",
    "Liam Walsh",
    "Sofia Petrova",
    "Andre Dubois",
    "Yuki Tanaka",
    "Rosa Mendes",
    "Ethan Brooks",
    "Amara Eze",
    "Viktor Horvat",
    "Leila Farah",
    "Noah Fischer",
    "Isabel Cruz",
    "Kofi Mensah",
    "Maya Cohen",
    "Pavel Sokolov",
    "Clara Jensen",
    "Hassan Ali",
    "Julia Kowalski",
    "Felix Moreau",
    "Anika Rao",
    "Oscar Lindqvist",
    "Zoe Papadopoulos",
]

JOB_TITLES = [
    "Operations Director",
    "Head of Procurement",
    "Finance Manager",
    "IT Manager",
    "Managing Director",
    "Office Manager",
    "Project Lead",
    "Commercial Director",
]

OFFERINGS = [
    "Team expansion",
    "Training days",
    "Site rollout",
    "Support renewal",
    "Annual licence",
    "Onboarding package",
    "Platform upgrade",
    "Service plan",
    "Pilot project",
    "Consulting block",
]

NOTES = {
    "note": [
        "Prefers quarterly billing",
        "Decision expected next quarter",
        "Budget holder is on leave",
        "Wants a reference customer",
        "Comparing us with one other supplier",
        "Happy with the pilot results",
    ],
    "call": [
        "Talked through the rollout plan",
        "Left a voicemail",
        "Intro call, keen on a demo",
        "Agreed the next steps",
        "Discussed contract terms",
        "Checked in on timing",
    ],
    "email": [
        "Sent pricing for 40 seats",
        "Shared two case studies",
        "Sent the revised proposal",
        "Confirmed the demo time",
        "Answered security questions",
        "Sent a meeting summary",
    ],
}

FOLLOW_UPS = [
    (-7, "Send revised quote"),
    (-3, "Call about contract terms"),
    (-1, "Confirm pilot dates"),
    (0, "Share training outline"),
    (4, "Check budget approval"),
    (7, "Book site visit"),
    (9, "Send the order form"),
    (13, "Arrange a product demo"),
]

# Wins in each of the last 12 months, oldest first
WINS = [1, 1, 2, 1, 2, 1, 2, 2, 1, 3, 2, 2]
OPEN_DEALS = {"new": 10, "qualified": 8, "proposal": 6, "negotiation": 4}
LATE_PER_STAGE = {"new": 1, "qualified": 1, "proposal": 2, "negotiation": 1}
TOTAL_ACTIVITIES = 120


def _day_in_month(rng: random.Random, today: date, months_ago: int) -> date:
    month = today.year * 12 + today.month - 1 - months_ago
    year, month = month // 12, month % 12 + 1
    last = today.day if months_ago == 0 else calendar.monthrange(year, month)[1]
    return date(year, month, rng.randint(1, last))


def _moment(rng: random.Random, today: date, day: date) -> datetime:
    # Entries dated today sit just after midnight so none is in the future
    if day >= today:
        return datetime.combine(today, time(0, rng.randint(0, 59)))
    return datetime.combine(day, time(rng.randint(9, 17), rng.randint(0, 59)))


def _build(rng: random.Random, today: date):
    org_rows = _organizations()
    contact_rows = _contacts(rng, org_rows)
    deal_rows = _deals(rng, today, org_rows, contact_rows)
    activity_rows = _activities(rng, today, contact_rows, deal_rows)
    return org_rows, contact_rows, deal_rows, activity_rows


def _domain(organization_name: str) -> str:
    return f"{organization_name.split()[0].lower()}.example"


def _organizations() -> list[dict]:
    return [
        {
            "id": i,
            "name": name,
            "industry": industry,
            "website": f"https://www.{_domain(name)}",
            "notes": "",
        }
        for i, (name, industry) in enumerate(ORGANIZATIONS, 1)
    ]


def _contacts(rng: random.Random, org_rows: list[dict]) -> list[dict]:
    contact_rows = []
    for i, name in enumerate(PEOPLE, 1):
        org = org_rows[(i - 1) % len(org_rows)]
        # The last two have no organization yet
        org_id = org["id"] if i <= len(PEOPLE) - 2 else None
        domain = _domain(org["name"]) if org_id else "mail.example"
        contact_rows.append(
            {
                "id": i,
                "name": name,
                "organization_id": org_id,
                "email": f"{name.lower().replace(' ', '.')}@{domain}",
                "phone": f"555-01{i:02d}",
                "job_title": rng.choice(JOB_TITLES),
                "status": ("lead", "qualified", "customer")[i % 3],
            }
        )
    return contact_rows


def _deals(
    rng: random.Random, today: date, org_rows: list[dict], contact_rows: list[dict]
) -> list[dict]:
    deal_rows = []

    def add_deal(stage, expected, actual=None):
        org = rng.choice(org_rows)
        people = [c["id"] for c in contact_rows if c["organization_id"] == org["id"]]
        deal_rows.append(
            {
                "id": len(deal_rows) + 1,
                "name": OFFERINGS[len(deal_rows) % len(OFFERINGS)],
                "organization_id": org["id"],
                "contact_id": rng.choice(people),
                "stage": stage,
                "probability": USUAL_PROBABILITY[stage],
                "value_cents": rng.randrange(50, 480) * 10_000,
                "expected_close_date": expected,
                "actual_close_date": actual,
                "position": 0,
            }
        )

    for months_ago, wins in zip(range(11, -1, -1), WINS):
        for stage in ["won"] * wins + ["lost"]:
            closed = _day_in_month(rng, today, months_ago)
            add_deal(stage, closed + timedelta(days=rng.randint(-10, 10)), closed)
    for stage, count in OPEN_DEALS.items():
        for i in range(count):
            late = i < LATE_PER_STAGE[stage]
            days = -rng.randint(3, 21) if late else rng.randint(3, 110)
            add_deal(stage, today + timedelta(days=days))

    for stage in USUAL_PROBABILITY:
        column = [d for d in deal_rows if d["stage"] == stage]
        # Open columns run soonest first, closed columns most recent first
        column.sort(
            key=lambda d: d["actual_close_date"] or d["expected_close_date"],
            reverse=stage in ("won", "lost"),
        )
        for position, deal in enumerate(column):
            deal["position"] = position
    return deal_rows


def _activities(
    rng: random.Random, today: date, contact_rows: list[dict], deal_rows: list[dict]
) -> list[dict]:
    activity_rows = []

    def add_activity(
        kind, description, day, *, contact_id=None, deal_id=None, follow_up=None, done=False
    ):
        activity_rows.append(
            {
                "type": kind,
                "description": description,
                "contact_id": contact_id,
                "deal_id": deal_id,
                "occurred_at": _moment(rng, today, day),
                "follow_up_date": follow_up,
                "done": done,
            }
        )

    moved = dict.fromkeys(USUAL_PROBABILITY, 0)
    for deal in deal_rows:
        change = _last_stage_change(rng, today, deal, moved)
        if change:
            add_activity("stage_change", *change, deal_id=deal["id"])

    for offset, description in FOLLOW_UPS:
        add_activity(
            "call",
            description,
            today - timedelta(days=rng.randint(8, 20)),
            contact_id=rng.randint(1, len(contact_rows)),
            follow_up=today + timedelta(days=offset),
        )

    while len(activity_rows) < TOTAL_ACTIVITIES:
        kind = rng.choice(list(NOTES))
        day = today - timedelta(days=rng.randint(0, 90))
        # Some entries belong to deals, and some carry a completed follow-up
        parent = (
            {"deal_id": rng.randint(1, len(deal_rows))}
            if rng.random() < 0.3
            else {"contact_id": rng.randint(1, len(contact_rows))}
        )
        done = rng.random() < 0.15
        add_activity(
            kind,
            rng.choice(NOTES[kind]),
            day,
            done=done,
            follow_up=day + timedelta(days=3)
            if done and day <= today - timedelta(days=3)
            else None,
            **parent,
        )
    return activity_rows


def _last_stage_change(
    rng: random.Random, today: date, deal: dict, moved: dict[str, int]
) -> tuple[str, date] | None:
    stage = deal["stage"]
    if stage == "won":
        return "Moved from Negotiation to Won", deal["actual_close_date"]
    if stage == "lost":
        before = rng.choice(["Qualified", "Proposal", "Negotiation"])
        return f"Moved from {before} to Lost", deal["actual_close_date"]
    if stage == "new":
        return None
    stages = list(USUAL_PROBABILITY)
    before = stages[stages.index(stage) - 1]
    # One move in each stage is recent
    days_ago = rng.randint(0, 5) if moved[stage] == 0 else rng.randint(10, 45)
    moved[stage] += 1
    return f"Moved from {before.title()} to {stage.title()}", today - timedelta(days=days_ago)


def seed(engine: Engine, today: date | None = None) -> None:
    """Fill an empty database with sample data dated relative to today."""
    rows = _build(random.Random(7), today or clock.today())
    org_rows, contact_rows, deal_rows, activity_rows = rows
    with engine.begin() as conn:
        org_ids = _insert(conn, organizations, org_rows)
        contact_ids = _insert(conn, contacts, contact_rows, organization_id=org_ids)
        deal_ids = _insert(conn, deals, deal_rows, organization_id=org_ids, contact_id=contact_ids)
        _insert(conn, activities, activity_rows, contact_id=contact_ids, deal_id=deal_ids)


def _insert(conn: Connection, table: Table, rows: list[dict], **links) -> dict[int, int]:
    """Insert rows linked by sample number, returning the database id for each number."""
    values = []
    for row in rows:
        value = {key: item for key, item in row.items() if key != "id"}
        for column, ids in links.items():
            value[column] = ids.get(value[column])
        values.append(value)
    statement = insert(table).returning(table.c.id, sort_by_parameter_order=True)
    new_ids = conn.execute(statement, values).scalars()
    return dict(enumerate(new_ids, 1))


def is_empty(engine: Engine) -> bool:
    with engine.connect() as conn:
        return all(
            conn.execute(select(table.c.id).limit(1)).first() is None
            for table in (organizations, contacts, deals, activities)
        )


def reset(engine: Engine, today: date | None = None) -> None:
    """Delete everything and add the sample data again. SQLite only."""
    if engine.dialect.name != "sqlite":
        raise RuntimeError("Only a SQLite database can be reset")
    upgrade(engine)
    downgrade(engine)
    upgrade(engine)
    seed(engine, today)


def restore(engine: Engine, today: date | None = None) -> str:
    """Put the sample data back without risking a shared database. Returns what happened."""
    if engine.dialect.name == "sqlite":
        reset(engine, today)
        return "Sample data restored"
    upgrade(engine)
    if not is_empty(engine):
        return "The database has records, so nothing was changed"
    seed(engine, today)
    return "Sample data added"


if __name__ == "__main__":
    load_env_file()
    print(restore(make_engine(database_target())))
