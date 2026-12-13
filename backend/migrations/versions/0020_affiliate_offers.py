"""Add an isolated, review-gated outbound affiliate offer catalog."""
from alembic import op

revision = '0020_affiliate_offers'
down_revision = '0019_notification_schedule'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE affiliate_offers (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        type text NOT NULL CHECK(type IN ('gear','membership')),
        provider_name text NOT NULL CHECK(length(btrim(provider_name)) BETWEEN 1 AND 120),
        provider_product_id text NOT NULL CHECK(length(btrim(provider_product_id)) BETWEEN 1 AND 160),
        title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 160),
        category text NOT NULL CHECK(length(btrim(category)) BETWEEN 1 AND 80),
        brand text,
        merchant text NOT NULL CHECK(length(btrim(merchant)) BETWEEN 1 AND 120),
        description text NOT NULL CHECK(length(btrim(description)) BETWEEN 1 AND 4000),
        price_minor bigint CHECK(price_minor IS NULL OR price_minor>=0),
        currency text CHECK(currency IS NULL OR currency ~ '^[A-Z]{3}$'),
        original_price_minor bigint CHECK(original_price_minor IS NULL OR original_price_minor>=0),
        discount_percent numeric(5,2) CHECK(discount_percent IS NULL OR discount_percent BETWEEN 0 AND 100),
        availability text CHECK(availability IS NULL OR availability IN ('available','limited','unavailable','unknown')),
        availability_checked_at timestamptz,
        region text NOT NULL CHECK(length(btrim(region)) BETWEEN 1 AND 80),
        platforms jsonb NOT NULL DEFAULT '[]'::jsonb CHECK(jsonb_typeof(platforms)='array'),
        specifications jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(specifications)='object'),
        features jsonb NOT NULL DEFAULT '[]'::jsonb CHECK(jsonb_typeof(features)='array'),
        subscription_period text,
        renewal_terms text,
        cancellation_info text,
        source_name text NOT NULL CHECK(length(btrim(source_name)) BETWEEN 1 AND 160),
        source_url text NOT NULL CHECK(source_url ~* '^https://'),
        last_updated timestamptz NOT NULL,
        destination_url text NOT NULL CHECK(destination_url ~* '^https://'),
        image_url text CHECK(image_url IS NULL OR image_url ~* '^https://'),
        image_rights_note text,
        image_rights_source_url text CHECK(image_rights_source_url IS NULL OR image_rights_source_url ~* '^https://'),
        image_rights_checked_at timestamptz,
        image_rights_expires_at timestamptz,
        state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','published','archived')),
        created_by bigint NOT NULL REFERENCES users(id),
        updated_by bigint NOT NULL REFERENCES users(id),
        reviewed_by bigint REFERENCES users(id),
        created timestamptz NOT NULL DEFAULT now(),
        updated timestamptz NOT NULL DEFAULT now(),
        published_at timestamptz,
        CHECK((price_minor IS NULL)=(currency IS NULL)),
        CHECK((original_price_minor IS NULL)=(discount_percent IS NULL)),
        CHECK(discount_percent IS NULL OR (price_minor IS NOT NULL AND original_price_minor>=price_minor)),
        CHECK(availability IS NULL OR availability IN ('unknown') OR availability_checked_at IS NOT NULL),
        CHECK(image_url IS NULL OR (image_rights_note IS NOT NULL AND image_rights_source_url IS NOT NULL AND image_rights_checked_at IS NOT NULL)),
        CHECK(image_url IS NOT NULL OR (image_rights_note IS NULL AND image_rights_source_url IS NULL AND image_rights_checked_at IS NULL AND image_rights_expires_at IS NULL)),
        CHECK(type<>'membership' OR (subscription_period IS NOT NULL AND renewal_terms IS NOT NULL AND cancellation_info IS NOT NULL)),
        CHECK(type<>'gear' OR (subscription_period IS NULL AND renewal_terms IS NULL AND cancellation_info IS NULL)),
        UNIQUE(provider_name,provider_product_id,type,region)
    )""")
    op.execute("CREATE INDEX affiliate_published_offers ON affiliate_offers(type,last_updated DESC,id DESC) WHERE state='published'")
    op.execute("""CREATE TABLE affiliate_offer_reviews (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        offer_id bigint NOT NULL REFERENCES affiliate_offers(id),
        fingerprint text NOT NULL CHECK(fingerprint ~ '^[a-f0-9]{64}$'),
        submitted_by bigint NOT NULL REFERENCES users(id),
        submitted_at timestamptz NOT NULL DEFAULT now(),
        decided_by bigint REFERENCES users(id),
        decided_at timestamptz,
        decision_reason text NOT NULL DEFAULT '',
        state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','approved','rejected','superseded')),
        CHECK(decided_by IS NULL OR decided_by<>submitted_by)
    )""")
    op.execute("CREATE UNIQUE INDEX affiliate_one_pending_review ON affiliate_offer_reviews(offer_id) WHERE state='pending'")


def downgrade():
    raise RuntimeError('Preserve affiliate offer and review history; use a reviewed forward migration')
