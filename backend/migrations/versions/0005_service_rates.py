"""Exact provider rate units and auditable review of social offers."""
from alembic import op

revision = '0005_service_rates'
down_revision = '0004_customer_care'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('ALTER TABLE services ADD COLUMN rate_unit bigint CHECK(rate_unit BETWEEN 1 AND 1000000)')
    op.execute('ALTER TABLE services ADD COLUMN rate_cost_thb text')
    op.execute('ALTER TABLE services ADD COLUMN markup_bps bigint CHECK(markup_bps BETWEEN 0 AND 100000)')
    op.execute("""CREATE TABLE social_offer_history(
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,service_id bigint NOT NULL REFERENCES services(id),
        provider_rate text NOT NULL,rate_unit bigint NOT NULL,retail_rate bigint NOT NULL,
        markup_bps bigint NOT NULL,actor_id bigint NOT NULL REFERENCES users(id),
        review_note text NOT NULL,created timestamptz NOT NULL DEFAULT now())""")


def downgrade():
    raise RuntimeError('Preserve provider rate history and order snapshots before rollback')
