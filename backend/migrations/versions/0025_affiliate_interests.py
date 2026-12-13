"""Opt-in personal affiliate collections and separately reviewed price changes."""
from alembic import op

revision = "0025_affiliate_interests"
down_revision = "0024_order_coupon_receipts"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE affiliate_interests (
        user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        offer_id bigint NOT NULL REFERENCES affiliate_offers(id) ON DELETE CASCADE,
        saved_at timestamptz,
        viewed_at timestamptz,
        subscribed_at timestamptz,
        PRIMARY KEY(user_id,offer_id),
        CHECK(subscribed_at IS NULL OR saved_at IS NOT NULL)
    )""")
    op.execute("""CREATE INDEX affiliate_recent_by_user
        ON affiliate_interests(user_id,viewed_at DESC) WHERE viewed_at IS NOT NULL""")
    op.execute("""CREATE INDEX affiliate_subscribed
        ON affiliate_interests(offer_id,subscribed_at,user_id) WHERE subscribed_at IS NOT NULL""")
    op.execute("""ALTER TABLE affiliate_offer_reviews
        ADD COLUMN previous_price_minor bigint,
        ADD COLUMN proposed_price_minor bigint,
        ADD CONSTRAINT affiliate_review_prices CHECK (
            (previous_price_minor IS NULL AND proposed_price_minor IS NULL) OR
            (previous_price_minor IS NOT NULL AND proposed_price_minor IS NOT NULL
             AND previous_price_minor BETWEEN 0 AND 1000000000000
             AND proposed_price_minor BETWEEN 1 AND 1000000000000
             AND proposed_price_minor<>previous_price_minor))""")
    op.execute("""ALTER TABLE market_outbox
        DROP CONSTRAINT market_outbox_audience,
        ADD COLUMN affiliate_review_id bigint REFERENCES affiliate_offer_reviews(id),
        ADD CONSTRAINT market_outbox_audience CHECK (
            (affiliate_review_id IS NULL AND kind NOT IN ('AFFILIATE_NEW_PRODUCT','AFFILIATE_PRICE_CHANGE')
             AND ((user_id IS NOT NULL AND game IS NULL AND product_id IS NULL)
               OR (user_id IS NULL AND (game IS NOT NULL OR product_id IS NOT NULL)))) OR
            (affiliate_review_id IS NOT NULL AND kind IN ('AFFILIATE_NEW_PRODUCT','AFFILIATE_PRICE_CHANGE')
             AND user_id IS NULL AND game IS NULL AND product_id IS NULL))""")
    op.execute("""CREATE UNIQUE INDEX affiliate_alert_per_review
        ON market_outbox(affiliate_review_id) WHERE affiliate_review_id IS NOT NULL""")


def downgrade():
    raise RuntimeError("Preserve customer choices and review history. Restore a verified snapshot instead.")
