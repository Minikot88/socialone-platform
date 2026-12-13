"""Preserve legacy SQLite schema 7 records in PostgreSQL."""
from pathlib import Path

from alembic import op

revision = "0001_sqlite7"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    schema = Path(__file__).with_name("0001_schema.sql").read_text(encoding="utf-8")
    for statement in schema.strip().rstrip(";").split(";"):
        op.execute(statement.strip())
    op.execute("""
        CREATE FUNCTION record_order_event() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            INSERT INTO order_events(order_id,status) VALUES(NEW.id,NEW.status);
            RETURN NEW;
        END
        $$
    """)
    op.execute("""
        CREATE TRIGGER record_order_creation AFTER INSERT ON orders
        FOR EACH ROW EXECUTE FUNCTION record_order_event()
    """)
    op.execute("""
        CREATE TRIGGER record_order_update AFTER UPDATE OF status ON orders
        FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status)
        EXECUTE FUNCTION record_order_event()
    """)
    op.execute("""
        CREATE FUNCTION record_price_history() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            INSERT INTO price_history(service_id,previous,current) VALUES(NEW.id,OLD.price,NEW.price);
            RETURN NEW;
        END
        $$
    """)
    op.execute("""
        CREATE TRIGGER record_price_update AFTER UPDATE OF price ON services
        FOR EACH ROW WHEN (OLD.price IS DISTINCT FROM NEW.price)
        EXECUTE FUNCTION record_price_history()
    """)
    op.execute("""
        CREATE TABLE sqlite_imports (
            snapshot_sha256 text PRIMARY KEY CHECK (length(snapshot_sha256) = 64),
            imported_at timestamptz NOT NULL DEFAULT now()
        )
    """)


def downgrade() -> None:
    raise RuntimeError("Export and reconcile PostgreSQL writes before selecting the preserved legacy runtime")
