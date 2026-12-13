"""Keep public offers and price history separate from the provider snapshot."""
from alembic import op

revision = '0010_social_catalog'
down_revision = '0009_test_deposits'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE social_catalog (
        external_id text PRIMARY KEY REFERENCES provider_drafts(external_id),
        state text NOT NULL DEFAULT 'Draft' CHECK(state IN ('Draft','Approved','Published','Disabled','Restricted')),
        version integer NOT NULL DEFAULT 1,
        name text, platform text, category text, description text,
        price bigint CHECK(price BETWEEN 1 AND 10000000), rate_unit bigint CHECK(rate_unit BETWEEN 1 AND 1000000),
        policy_url text, review_note text, reviewer bigint REFERENCES users(id), reviewed_at timestamptz,
        is_fixture boolean NOT NULL DEFAULT false,
        CHECK(state NOT IN ('Approved','Published') OR (name IS NOT NULL AND platform IS NOT NULL
            AND category IS NOT NULL AND description IS NOT NULL AND price IS NOT NULL AND rate_unit IS NOT NULL
            AND policy_url IS NOT NULL AND review_note IS NOT NULL AND reviewer IS NOT NULL AND reviewed_at IS NOT NULL))
    )""")
    op.execute("""CREATE TABLE social_catalog_prices (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, external_id text NOT NULL REFERENCES social_catalog(external_id),
        price bigint NOT NULL, rate_unit bigint NOT NULL, actor_id bigint NOT NULL REFERENCES users(id),
        created timestamptz NOT NULL DEFAULT now()
    )""")
    op.execute('CREATE INDEX social_catalog_prices_service ON social_catalog_prices(external_id,id DESC)')
    op.execute("""CREATE FUNCTION invalidate_social_catalog_review() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            UPDATE social_catalog SET version=version+1,
                state=CASE WHEN state IN ('Approved','Published') THEN 'Draft' ELSE state END,
                policy_url=CASE WHEN state IN ('Approved','Published') THEN NULL ELSE policy_url END,
                review_note=CASE WHEN state IN ('Approved','Published') THEN NULL ELSE review_note END,
                reviewed_at=CASE WHEN state IN ('Approved','Published') THEN NULL ELSE reviewed_at END,
                reviewer=CASE WHEN state IN ('Approved','Published') THEN NULL ELSE reviewer END
            WHERE external_id=NEW.external_id;
            RETURN NEW;
        END $$""")
    op.execute("""CREATE TRIGGER provider_draft_invalidates_social_review AFTER UPDATE OF payload,name,category,available
        ON provider_drafts FOR EACH ROW WHEN (OLD.payload IS DISTINCT FROM NEW.payload OR OLD.name IS DISTINCT FROM NEW.name
        OR OLD.category IS DISTINCT FROM NEW.category OR OLD.available IS DISTINCT FROM NEW.available)
        EXECUTE FUNCTION invalidate_social_catalog_review()""")


def downgrade():
    raise RuntimeError('Preserve catalog prices and audit records; use a reviewed forward migration')
