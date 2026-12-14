import os
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Engine,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    create_engine,
)

from . import clock
from .config import ROOT, database_url

metadata = MetaData(
    naming_convention={
        "ix": "ix_%(table_name)s_%(column_0_name)s",
        "ck": "ck_%(table_name)s_%(constraint_name)s",
        "fk": "fk_%(table_name)s_%(column_0_name)s",
        "pk": "pk_%(table_name)s",
    }
)


def _created_at() -> Column:
    return Column("created_at", DateTime, nullable=False, default=clock.now)


users = Table(
    "users",
    metadata,
    # The Supabase user id
    Column("id", String, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String, nullable=False),
    _created_at(),
)


def _record_table(name: str, *columns) -> Table:
    # Sample records have no person
    return Table(
        name,
        metadata,
        Column("id", Integer, primary_key=True),
        _created_at(),
        *columns,
        Column("created_by", ForeignKey("users.id")),
        Column("updated_by", ForeignKey("users.id")),
    )


def _text(name: str) -> Column:
    return Column(name, String, nullable=False, default="")


organizations = _record_table(
    "organizations",
    Column("name", String, nullable=False),
    _text("website"),
    _text("industry"),
    _text("notes"),
)

contacts = _record_table(
    "contacts",
    Column("name", String, nullable=False),
    _text("email"),
    _text("phone"),
    _text("job_title"),
    Column("organization_id", ForeignKey("organizations.id"), index=True),
    Column("status", String, nullable=False, default="lead"),
)

deals = _record_table(
    "deals",
    Column("name", String, nullable=False),
    Column("organization_id", ForeignKey("organizations.id"), index=True),
    Column("contact_id", ForeignKey("contacts.id"), index=True),
    Column("stage", String, nullable=False, index=True),
    Column("value_cents", BigInteger, nullable=False, default=0),
    Column("probability", Integer, nullable=False),
    Column("expected_close_date", Date),
    Column("actual_close_date", Date),
    Column("position", Integer, nullable=False, default=0),
)

activities = _record_table(
    "activities",
    Column("type", String, nullable=False),
    Column("contact_id", ForeignKey("contacts.id"), index=True),
    Column("deal_id", ForeignKey("deals.id"), index=True),
    Column("description", String, nullable=False),
    Column("occurred_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, default=False),
    CheckConstraint("(contact_id IS NULL) != (deal_id IS NULL)", name="one_parent"),
)


def is_id(value: int) -> bool:
    # Larger numbers overflow a Postgres integer
    return 0 < value < 2**31


def database_path() -> Path:
    # Relative paths start at the repo root
    return ROOT / os.environ.get("ACCOUNTABLE_DB", "data/accountable.db")


def database_target() -> str | Path:
    """The Postgres URL if one is set, otherwise the SQLite file."""
    return database_url() or database_path()


def engine_url(target: str | Path) -> str:
    return f"sqlite:///{target}" if isinstance(target, Path) else target


def make_engine(target: str | Path) -> Engine:
    if isinstance(target, Path):
        target.parent.mkdir(parents=True, exist_ok=True)
        return create_engine(engine_url(target), connect_args={"check_same_thread": False})
    # The pooler drops idle connections
    return create_engine(target, pool_pre_ping=True)


def migration_config(engine_connection) -> Config:
    config = Config(ROOT / "alembic.ini")
    config.attributes["connection"] = engine_connection
    return config


def upgrade(engine: Engine, revision: str = "head") -> None:
    with engine.begin() as conn:
        command.upgrade(migration_config(conn), revision)


def downgrade(engine: Engine, revision: str = "base") -> None:
    with engine.begin() as conn:
        command.downgrade(migration_config(conn), revision)
