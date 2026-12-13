"""Distinguish a confirmed empty coupon from unknown historical direct-order input."""
from alembic import op

revision = "0024_order_coupon_receipts"
down_revision = "0023_affiliate_sources"
branch_labels = None
depends_on = None


def upgrade():
    # Pre-0022 direct orders retained the total, but never retained the submitted code.
    # An explicit coupon on an interim 0022/23 receipt remains authoritative as well.
    op.execute("ALTER TABLE orders ADD COLUMN coupon_recorded boolean NOT NULL DEFAULT false")


def downgrade():
    raise RuntimeError("Do not discard replay information. Restore a verified snapshot instead.")
