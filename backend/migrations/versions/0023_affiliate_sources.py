"""Staff-managed networks, partners and approved affiliate feed sources."""
from alembic import op

revision = "0023_affiliate_sources"
down_revision = "0022_coupon_rules"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE affiliate_networks(
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
        enabled boolean NOT NULL DEFAULT false,
        updated_by bigint NOT NULL REFERENCES users(id),
        updated_at timestamptz NOT NULL DEFAULT now()
    )""")
    op.execute("CREATE UNIQUE INDEX affiliate_network_name ON affiliate_networks(lower(btrim(name)))")
    op.execute("""CREATE TABLE affiliate_partners(
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        network_id bigint NOT NULL REFERENCES affiliate_networks(id),
        name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
        destination_host text NOT NULL CHECK (length(destination_host) BETWEEN 1 AND 253),
        enabled boolean NOT NULL DEFAULT false,
        updated_by bigint NOT NULL REFERENCES users(id),
        updated_at timestamptz NOT NULL DEFAULT now()
    )""")
    op.execute("CREATE UNIQUE INDEX affiliate_partner_name ON affiliate_partners(network_id,lower(btrim(name)))")
    op.execute("""CREATE TABLE affiliate_feeds(
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        partner_id bigint NOT NULL REFERENCES affiliate_partners(id),
        type text NOT NULL CHECK (type IN ('gear','membership')),
        source_url text NOT NULL CHECK(length(source_url) BETWEEN 1 AND 2048),
        interval_minutes integer NOT NULL CHECK(interval_minutes BETWEEN 15 AND 43200),
        enabled boolean NOT NULL DEFAULT false,
        updated_by bigint NOT NULL REFERENCES users(id),
        updated_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE(partner_id,type,source_url)
    )""")
    op.execute("""CREATE TABLE affiliate_feed_runs(
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        feed_id bigint NOT NULL REFERENCES affiliate_feeds(id),
        outcome text NOT NULL CHECK(outcome IN ('validated','blocked','drafted','failed')),
        received integer NOT NULL DEFAULT 0 CHECK(received>=0),
        drafted integer NOT NULL DEFAULT 0 CHECK(drafted>=0 AND drafted<=received),
        rejected integer NOT NULL DEFAULT 0 CHECK(rejected>=0 AND rejected+drafted<=received),
        actor_id bigint NOT NULL REFERENCES users(id),
        created_at timestamptz NOT NULL DEFAULT now()
    )""")
    op.execute("CREATE INDEX affiliate_run_history ON affiliate_feed_runs(feed_id,id DESC)")
    op.execute("ALTER TABLE affiliate_offers ADD COLUMN feed_id bigint REFERENCES affiliate_feeds(id)")


def downgrade():
    raise RuntimeError("Preserve network configuration and import history. Restore a verified snapshot instead.")
