"""Persistent cart, immutable delivery terms, checkout receipts and refunds."""
from alembic import op

revision = '0003_commerce'
down_revision = '0002_marketplace'
branch_labels = None
depends_on = None


def upgrade():
    for sql in (
        """CREATE TABLE shop_cart(user_id bigint REFERENCES users(id),
            product_id bigint REFERENCES shop_products(id), quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 20),
            PRIMARY KEY(user_id,product_id))""",
        """CREATE TABLE shop_checkouts(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            user_id bigint NOT NULL REFERENCES users(id),request_id uuid NOT NULL,quote_hash text NOT NULL,
            subtotal bigint NOT NULL CHECK(subtotal>0),discount bigint NOT NULL CHECK(discount>=0),
            total bigint NOT NULL CHECK(total>0),coupon text NOT NULL,created timestamptz NOT NULL DEFAULT now(),
            UNIQUE(user_id,request_id),CHECK(subtotal-discount=total))""",
        "ALTER TABLE shop_orders ADD COLUMN checkout_id bigint REFERENCES shop_checkouts(id)",
        "ALTER TABLE shop_orders ADD COLUMN warranty text NOT NULL DEFAULT 'เงื่อนไขเดิม ณ วันที่ซื้อ'",
        "ALTER TABLE shop_orders ADD COLUMN state text NOT NULL DEFAULT 'delivered' CHECK(state IN ('delivered','refunded'))",
        """CREATE TABLE shop_refund_requests(order_id bigint PRIMARY KEY REFERENCES shop_orders(id),
            reason text NOT NULL,created timestamptz NOT NULL DEFAULT now())""",
        """CREATE TABLE shop_refunds(order_id bigint PRIMARY KEY REFERENCES shop_orders(id),
            actor_id bigint NOT NULL REFERENCES users(id),reason text NOT NULL,
            amount bigint NOT NULL CHECK(amount>0),created timestamptz NOT NULL DEFAULT now())""",
        "CREATE INDEX shop_checkout_orders ON shop_orders(checkout_id)",
    ):
        op.execute(sql)


def downgrade():
    raise RuntimeError('Preserve checkout receipts and reconcile refunds before rollback')
