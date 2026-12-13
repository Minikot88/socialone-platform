"""Expiring inventory holds, separate from immutable purchase and ledger records."""
from alembic import op

revision = '0006_stock_reservations'
down_revision = '0005_service_rates'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE shop_reservations(
        inventory_id bigint PRIMARY KEY REFERENCES shop_inventory(id),
        user_id bigint NOT NULL REFERENCES users(id),quote_hash text NOT NULL,
        expires_at timestamptz NOT NULL,created timestamptz NOT NULL DEFAULT now())""")
    op.execute('CREATE INDEX shop_reservation_expiry ON shop_reservations(expires_at)')
    op.execute('CREATE INDEX shop_reservation_owner ON shop_reservations(user_id)')


def downgrade():
    raise RuntimeError('Release active holds before rollback; preserve purchase data')
