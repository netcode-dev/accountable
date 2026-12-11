import shutil

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
from app.db import (
    ROOT,
    database_path,
    make_engine,
    metadata,
    migration_config,
    organizations,
    upgrade,
)
from sqlalchemy import insert, inspect, select


def test_an_empty_file_upgrades_to_match_the_tables():
    engine = make_engine(database_path())
    upgrade(engine)
    with engine.connect() as conn:
        assert compare_metadata(MigrationContext.configure(conn), metadata) == []
    engine.dispose()


def test_records_survive_a_later_migration(tmp_path):
    engine = make_engine(database_path())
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
    engine.dispose()
