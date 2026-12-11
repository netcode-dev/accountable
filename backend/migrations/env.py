from alembic import context

from app.db import database_path, make_engine, metadata


def run(connection) -> None:
    # Batch mode lets SQLite alter existing tables
    context.configure(connection=connection, target_metadata=metadata, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()


# The app passes its own connection; the alembic command line opens one
connection = context.config.attributes.get("connection")
if connection is not None:
    run(connection)
else:
    with make_engine(database_path()).begin() as connection:
        run(connection)
