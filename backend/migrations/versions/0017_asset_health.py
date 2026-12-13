"""Persist transport evidence separately from image licence approval."""
from alembic import op

revision = '0017_asset_health'
down_revision = '0016_content_follows'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('''ALTER TABLE media_assets ADD COLUMN http_status integer,
        ADD COLUMN media_type text,ADD COLUMN health_checked_at timestamptz''')


def downgrade():
    raise RuntimeError('Preserve asset health evidence; use a forward migration')
