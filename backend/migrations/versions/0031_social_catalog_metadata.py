"""Allow reviewed Social catalog metadata to publish before pricing is verified."""

from alembic import op

revision = '0031_social_catalog_metadata'
down_revision = '0030_notif_support_pref'
branch_labels = None
depends_on = None

REVIEW_EVIDENCE = """name IS NOT NULL AND platform IS NOT NULL AND category IS NOT NULL AND description IS NOT NULL
    AND policy_url IS NOT NULL AND review_note IS NOT NULL AND reviewer IS NOT NULL AND reviewed_at IS NOT NULL"""


def upgrade():
    op.drop_constraint('social_catalog_check', 'social_catalog', type_='check')
    op.create_check_constraint('social_catalog_check', 'social_catalog',
                               "state NOT IN ('Approved','Published') OR (" + REVIEW_EVIDENCE +
                               ' AND ((price IS NULL) = (rate_unit IS NULL)))')


def downgrade():
    # Validation deliberately refuses to drop metadata-only reviews or invent a price.
    op.drop_constraint('social_catalog_check', 'social_catalog', type_='check')
    op.create_check_constraint('social_catalog_check', 'social_catalog',
                               "state NOT IN ('Approved','Published') OR (" + REVIEW_EVIDENCE +
                               ' AND price IS NOT NULL AND rate_unit IS NOT NULL)')
