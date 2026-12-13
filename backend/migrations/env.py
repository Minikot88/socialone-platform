"""Run transactional migrations with the explicit migration identity."""
from alembic import context

from app.database.connection import build_engine


def run_migrations() -> None:
    if context.is_offline_mode():
        context.configure(dialect_name="postgresql", transactional_ddl=True)
        with context.begin_transaction():
            context.run_migrations()
        return
    engine = build_engine("SOCIALONE_MIGRATION_DATABASE_URL")
    with engine.connect() as connection:
        context.configure(connection=connection, transactional_ddl=True)
        with context.begin_transaction():
            context.run_migrations()
    engine.dispose()


run_migrations()
