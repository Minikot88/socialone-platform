"""Allow customers to configure optional in-app support replies."""

import sqlalchemy as sa
from alembic import op

revision = '0030_notif_support_pref'
down_revision = '0029_security_audit'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('market_preferences', sa.Column(
        'support', sa.Boolean(), nullable=False, server_default=sa.true(),
    ))


def downgrade():
    op.drop_column('market_preferences', 'support')
