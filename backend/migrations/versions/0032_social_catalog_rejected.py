"""Add an explicit reviewer rejection state to the Social catalog."""
from alembic import op


revision = '0032_social_catalog_rejected'
down_revision = '0031_social_catalog_metadata'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('ALTER TABLE social_catalog DROP CONSTRAINT social_catalog_state_check')
    op.execute("""ALTER TABLE social_catalog ADD CONSTRAINT social_catalog_state_check
        CHECK(state IN ('Draft','Approved','Published','Disabled','Restricted','Rejected'))""")


def downgrade():
    raise RuntimeError('Preserve Social catalog review decisions; use a reviewed forward migration')
