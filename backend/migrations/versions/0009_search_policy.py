"""Persist sitemap and structured-data controls for canonical storefront paths."""
from alembic import op

revision = '0009_search_policy'
down_revision = '0008_international'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE search_page_policy(
        path text PRIMARY KEY, include_in_sitemap boolean NOT NULL DEFAULT true,
        emit_schema boolean NOT NULL DEFAULT true,
        updated_by bigint NOT NULL REFERENCES users(id), updated timestamptz NOT NULL DEFAULT now())""")


def downgrade():
    raise RuntimeError('Preserve search settings and recover via a forward migration')
