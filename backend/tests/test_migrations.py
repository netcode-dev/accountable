import io
import shutil

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
from app import clock
from app.db import (
    ROOT,
    activities,
    database_path,
    deals,
    downgrade,
    make_engine,
    metadata,
    migration_config,
    organizations,
    upgrade,
)
from sqlalchemy import BigInteger, insert, inspect, select, text
from sqlalchemy.exc import IntegrityError


@pytest.fixture
def engine():
    engine = make_engine(database_path())
    yield engine
    engine.dispose()


def test_an_empty_file_upgrades_to_match_the_tables(engine):
    upgrade(engine)
    with engine.connect() as conn:
        assert compare_metadata(MigrationContext.configure(conn), metadata) == []


def test_records_survive_the_upgrade_from_the_first_version_and_back(engine):
    upgrade(engine, "0001")
    # Rows as the first version holds them
    with engine.begin() as conn:
        conn.execute(
            text(
                "INSERT INTO organizations (name, website, industry, notes, created_at)"
                " VALUES ('Kept', '', '', '', '2026-01-01 09:00:00')"
            )
        )

    for step in (upgrade, lambda e: downgrade(e, "0001")):
        step(engine)
        with engine.connect() as conn:
            assert conn.scalar(select(organizations.c.name)) == "Kept"
    assert "created_by" not in [c["name"] for c in inspect(engine).get_columns("organizations")]


def test_an_activity_still_needs_one_parent(engine):
    upgrade(engine)
    with pytest.raises(IntegrityError), engine.begin() as conn:
        conn.execute(
            insert(activities).values(type="note", description="x", occurred_at=clock.now())
        )


def test_records_survive_a_later_migration(engine, tmp_path):
    upgrade(engine)
    with engine.begin() as conn:
        conn.execute(insert(organizations).values(name="Kept"))

    # Add a revision to a copy of the migrations, then upgrade the filled database
    copy = tmp_path / "migrations"
    shutil.copytree(
        ROOT / "backend" / "migrations", copy, ignore=shutil.ignore_patterns("__pycache__")
    )
    head = ScriptDirectory(str(copy)).get_current_head()
    (copy / "versions" / "9999_extra.py").write_text(
        "from alembic import op\nimport sqlalchemy as sa\n"
        f"revision = '9999'\ndown_revision = '{head}'\n"
        "def upgrade():\n"
        "    with op.batch_alter_table('organizations') as batch:\n"
        "        batch.add_column(sa.Column('extra', sa.String()))\n"
    )
    with engine.begin() as conn:
        config = migration_config(conn)
        config.set_main_option("script_location", str(copy))
        command.upgrade(config, "head")

    assert "extra" in [c["name"] for c in inspect(engine).get_columns("organizations")]
    with engine.connect() as conn:
        assert conn.scalar(select(organizations.c.name)) == "Kept"


def test_postgres_turns_on_row_level_security_for_every_table(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:password@localhost/postgres")
    config = migration_config(None)
    config.output_buffer = io.StringIO()
    command.upgrade(config, "head", sql=True)
    sql = config.output_buffer.getvalue()

    for table in [*metadata.tables, "alembic_version"]:
        assert f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY" in sql


def test_money_is_64_bit():
    assert isinstance(deals.c.value_cents.type, BigInteger)
