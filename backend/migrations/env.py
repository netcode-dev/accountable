from alembic import context
from app.db import database_target, engine_url, make_engine, metadata


def run(**options) -> None:
    # Batch mode lets SQLite alter existing tables
    context.configure(target_metadata=metadata, render_as_batch=True, **options)
    with context.begin_transaction():
        context.run_migrations()


# The app passes its own connection; the alembic command line opens one
connection = context.config.attributes.get("connection")
if context.is_offline_mode():
    run(url=engine_url(database_target()), literal_binds=True)
elif connection is not None:
    run(connection=connection)
else:
    with make_engine(database_target()).begin() as connection:
        run(connection=connection)
