from alembic import context

from app.db import Base, engine

# Uses the same DATABASE_URL as the app (see app/db.py).
with engine.connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
