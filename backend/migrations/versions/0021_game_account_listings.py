"""Add a staff-managed, reviewed contact-only account listing catalog."""
from alembic import op

revision = "0021_game_account_listings"
down_revision = "0020_affiliate_offers"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE game_account_listings (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        game_id bigint NOT NULL REFERENCES game_products(id),
        title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 160),
        description text NOT NULL CHECK(length(btrim(description)) BETWEEN 1 AND 5000),
        price_minor bigint NOT NULL CHECK(price_minor>=0),
        currency text NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),
        rank text NOT NULL CHECK(length(btrim(rank)) BETWEEN 1 AND 100),
        level integer NOT NULL CHECK(level BETWEEN 0 AND 100000),
        skin_count integer NOT NULL CHECK(skin_count BETWEEN 0 AND 1000000),
        seller_contact_kind text NOT NULL CHECK(seller_contact_kind IN ('line','facebook')),
        seller_contact_url text NOT NULL CHECK(length(seller_contact_url)<=2048),
        seller_contact_consent_reference text,
        seller_contact_consent_at timestamptz,
        seller_contact_consent_revoked_at timestamptz,
        ownership_evidence_reference text,
        ownership_verified_at timestamptz,
        game_policy_evidence_reference text,
        game_policy_verified_at timestamptz,
        image_url text,
        image_alt text,
        image_rights_note text,
        image_rights_source_url text,
        image_rights_checked_at timestamptz,
        image_rights_expires_at timestamptz,
        state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','pending_review','published','rejected','archived')),
        created_by bigint NOT NULL REFERENCES users(id),
        submitted_by bigint REFERENCES users(id),
        reviewed_by bigint REFERENCES users(id),
        updated_by bigint NOT NULL REFERENCES users(id),
        created timestamptz NOT NULL DEFAULT now(),
        updated timestamptz NOT NULL DEFAULT now(),
        submitted_at timestamptz,
        published_at timestamptz,
        archived_at timestamptz,
        CHECK((seller_contact_consent_reference IS NULL)=(seller_contact_consent_at IS NULL)),
        CHECK((ownership_evidence_reference IS NULL)=(ownership_verified_at IS NULL)),
        CHECK((game_policy_evidence_reference IS NULL)=(game_policy_verified_at IS NULL)),
        CHECK(image_url IS NOT NULL OR (image_alt IS NULL AND image_rights_note IS NULL
            AND image_rights_source_url IS NULL AND image_rights_checked_at IS NULL
            AND image_rights_expires_at IS NULL)),
        CHECK(image_url IS NULL OR (image_alt IS NOT NULL AND image_rights_note IS NOT NULL
            AND image_rights_source_url IS NOT NULL AND image_rights_checked_at IS NOT NULL))
    )""")
    op.execute("""CREATE INDEX game_account_listings_public_idx
        ON game_account_listings(game_id,published_at DESC,id DESC) WHERE state='published'""")
    op.execute("""CREATE TABLE game_account_listing_reviews (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        listing_id bigint NOT NULL REFERENCES game_account_listings(id),
        state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','approved','rejected','superseded')),
        fingerprint text NOT NULL CHECK(fingerprint ~ '^[0-9a-f]{64}$'),
        submitted_by bigint NOT NULL REFERENCES users(id),
        decided_by bigint REFERENCES users(id),
        decision_reason text,
        created timestamptz NOT NULL DEFAULT now(),
        decided_at timestamptz,
        CHECK(decided_by IS NULL OR decided_by<>submitted_by)
    )""")
    op.execute("""CREATE UNIQUE INDEX game_account_listing_one_pending_review
        ON game_account_listing_reviews(listing_id) WHERE state='pending'""")


def downgrade():
    raise RuntimeError("Forward-only migration: preserve reviewed listing and audit data")
