"""Bound coupon windows, usage counts and eligibility without altering existing prices."""
from alembic import op

revision = "0022_coupon_rules"
down_revision = "0021_game_account_listings"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""ALTER TABLE coupons
        ADD COLUMN starts_at timestamptz,
        ADD COLUMN expires_at timestamptz,
        ADD COLUMN usage_limit bigint CHECK (usage_limit > 0),
        ADD COLUMN per_customer_limit bigint CHECK (per_customer_limit > 0),
        ADD COLUMN minimum_subtotal bigint CHECK (minimum_subtotal > 0),
        ADD COLUMN eligible_membership text REFERENCES memberships(id),
        ADD COLUMN eligible_product_id bigint REFERENCES shop_products(id),
        ADD COLUMN eligible_game_id bigint REFERENCES game_products(id),
        ADD CONSTRAINT coupon_time_window CHECK (expires_at > starts_at),
        ADD CONSTRAINT coupon_single_market CHECK (num_nonnulls(eligible_product_id,eligible_game_id) <= 1)
    """)
    op.execute("ALTER TABLE batches ADD COLUMN coupon text REFERENCES coupons(code)")
    op.execute("ALTER TABLE orders ADD COLUMN coupon text REFERENCES coupons(code)")
    # Old batches preserve their original input. Count only valid, matching
    # codes, once per batch. Never infer a direct sale's code from its price.
    op.execute("""WITH receipts AS MATERIALIZED (
            SELECT user_id,reference,CASE WHEN pg_input_is_valid(requests,'jsonb')
                THEN CAST(requests AS jsonb) END AS body FROM batches
        ) UPDATE batches b SET coupon=c.code
        FROM receipts r JOIN coupons c ON c.code=upper(btrim(r.body->>2))
        WHERE b.user_id=r.user_id AND b.reference=r.reference
            AND jsonb_typeof(r.body)='array' AND jsonb_typeof(r.body->2)='string'
            AND c.code<>''""")
    for table in ("shop_checkouts", "game_orders", "batches", "orders"):
        op.execute(f"""CREATE INDEX {table}_coupon_user_idx ON {table}(coupon,user_id)
            WHERE coupon IS NOT NULL AND coupon<>''""")


def downgrade():
    raise RuntimeError("Forward only. Preserve redemption history and restore a verified snapshot if necessary.")
