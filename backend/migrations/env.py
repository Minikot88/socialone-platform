"""Run transactional migrations with the explicit migration identity."""
from alembic import context

from app.database.connection import build_engine
from app.models import metadata, schemas


def include_name(name, type_, parent_names):
    """Autogenerate only the explicit domain schemas; preserve legacy public DDL."""
    if type_ == "schema":
        return name in schemas
    if type_ == "table":
        schema_name = parent_names.get("schema_name")
        return schema_name in schemas
    return True


def run_migrations() -> None:
    if context.is_offline_mode():
        context.configure(
            dialect_name="postgresql",
            target_metadata=metadata,
            include_schemas=True,
            include_name=include_name,
            transactional_ddl=True,
        )
        with context.begin_transaction():
            context.run_migrations()
        return
    engine = build_engine("SOCIALONE_MIGRATION_DATABASE_URL")
    with engine.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=metadata,
            include_schemas=True,
            include_name=include_name,
            transactional_ddl=True,
        )
        with context.begin_transaction():
            context.run_migrations()
    engine.dispose()


run_migrations()
