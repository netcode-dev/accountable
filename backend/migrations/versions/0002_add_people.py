"""add people, and who added and changed each record

Revision ID: 0002
Revises: 0001
"""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

RECORD_TABLES = ("organizations", "contacts", "deals", "activities")
PERSON_COLUMNS = ("created_by", "updated_by")
# Every table, including Alembic's own
ALL_TABLES = ("users", *RECORD_TABLES, "alembic_version")


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("email", sa.String(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_users")),
    )
    for table in RECORD_TABLES:
        with _alter(table) as batch:
            for column in PERSON_COLUMNS:
                batch.add_column(sa.Column(column, sa.String(), nullable=True))
                batch.create_foreign_key(op.f(f"fk_{table}_{column}"), "users", [column], ["id"])
    _resize_money(sa.Integer(), sa.BigInteger())
    # With row level security and no policies, only the tables' owner reads or writes them
    if op.get_context().dialect.name == "postgresql":
        for table in ALL_TABLES:
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    _resize_money(sa.BigInteger(), sa.Integer())
    for table in RECORD_TABLES:
        with _alter(table) as batch:
            for column in PERSON_COLUMNS:
                batch.drop_constraint(op.f(f"fk_{table}_{column}"), type_="foreignkey")
                batch.drop_column(column)
    op.drop_table("users")


def _alter(table: str):
    # SQLite rebuilds a table to alter it, and does not report its check constraints
    checks = ()
    if table == "activities":
        checks = (
            sa.CheckConstraint(
                "(contact_id IS NULL) != (deal_id IS NULL)", name=op.f("ck_activities_one_parent")
            ),
        )
    return op.batch_alter_table(table, table_args=checks)


def _resize_money(old: sa.types.TypeEngine, new: sa.types.TypeEngine) -> None:
    with _alter("deals") as batch:
        batch.alter_column("value_cents", existing_type=old, type_=new, existing_nullable=False)
