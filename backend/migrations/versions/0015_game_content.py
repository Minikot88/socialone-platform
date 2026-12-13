"""Preserve reviewed game assets and official content provenance, without auto-publishing."""
from alembic import op

revision = '0015_game_content'
down_revision = '0014_notifications'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""ALTER TABLE media_assets
        ADD COLUMN owner_name text NOT NULL DEFAULT '',
        ADD COLUMN rights_url text NOT NULL DEFAULT '',
        ADD COLUMN usage_scope text NOT NULL DEFAULT 'unverified' CHECK(usage_scope IN ('unverified','commercial','editorial')),
        ADD COLUMN provenance text NOT NULL DEFAULT 'unverified' CHECK(provenance IN ('unverified','official','owner')),
        ADD COLUMN rights_checked_at timestamptz,
        ADD COLUMN rights_expires_at timestamptz""")
    op.execute('ALTER TABLE media_assets DROP CONSTRAINT media_assets_role_check')
    op.execute("""ALTER TABLE media_assets ADD CONSTRAINT media_assets_role_check
        CHECK(role IN ('cover','icon','banner','gallery','logo','character','screenshot','package','currency'))""")
    op.execute("""CREATE TABLE game_content_sources(
        game_id bigint PRIMARY KEY REFERENCES game_products(id),
        official_url text NOT NULL, news_url text NOT NULL,
        mode text NOT NULL DEFAULT 'manual' CHECK(mode IN ('manual','rss','atom')),
        enabled boolean NOT NULL DEFAULT false,
        interval_minutes integer NOT NULL DEFAULT 360 CHECK(interval_minutes BETWEEN 60 AND 10080),
        access_note text NOT NULL DEFAULT '', checked_at timestamptz,
        next_run_at timestamptz NOT NULL DEFAULT now(),last_attempt_at timestamptz,last_success_at timestamptz,
        health text NOT NULL DEFAULT 'unverified',etag text,last_modified text,
        updated_by bigint REFERENCES users(id),updated_at timestamptz NOT NULL DEFAULT now())""")
    op.execute("""CREATE TABLE game_content_syncs(
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        game_id bigint REFERENCES game_products(id),kind text NOT NULL,outcome text NOT NULL,
        item_count integer NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now())""")
    op.execute("""CREATE TABLE game_content_queue(
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        game_id bigint NOT NULL REFERENCES game_content_sources(game_id),external_key text NOT NULL,
        title text NOT NULL,url text NOT NULL,published_at timestamptz NOT NULL,
        fingerprint text NOT NULL,state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','reviewed','rejected')),
        first_seen_at timestamptz NOT NULL DEFAULT now(),last_seen_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE(game_id,external_key))""")
    op.execute("""CREATE TABLE game_content_details(
        article_slug text PRIMARY KEY REFERENCES market_articles(slug),game_id bigint NOT NULL REFERENCES game_products(id),
        character_name text,skin_name text,collection text,rarity text,
        official_price numeric(18,4) CHECK(official_price>=0),price_currency text,
        release_date date,sale_end_date date,availability_note text NOT NULL DEFAULT '',
        source_published_at timestamptz,verified_at timestamptz,verified_by bigint REFERENCES users(id),
        CHECK(sale_end_date IS NULL OR (release_date IS NOT NULL AND sale_end_date>=release_date)),
        CHECK((official_price IS NULL)=(price_currency IS NULL)))""")
    op.execute('CREATE INDEX game_content_due ON game_content_sources(next_run_at) WHERE enabled')
    op.execute('CREATE INDEX game_content_pending ON game_content_queue(state,last_seen_at)')


def downgrade():
    raise RuntimeError('Preserve source, licensing and editorial audit records; use a forward migration')
