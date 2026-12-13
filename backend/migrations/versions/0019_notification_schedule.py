"""Identify current editorial schedules without rewriting delivered history."""
import sqlalchemy as sa
from alembic import op

revision = '0019_notification_schedule'
down_revision = '0018_package_assets'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('market_outbox', sa.Column('schedule_key', sa.Text(), nullable=True))


def downgrade():
    raise RuntimeError('Preserve editorial outbox schedule identity; use a reviewed forward migration')
