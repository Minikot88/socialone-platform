"""Bind package artwork to the existing package identity, without changing prices."""
from alembic import op

revision = '0018_package_assets'
down_revision = '0017_asset_health'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('ALTER TABLE media_assets DROP CONSTRAINT media_assets_entity_check')
    op.execute("""ALTER TABLE media_assets ADD CONSTRAINT media_assets_entity_check
        CHECK(entity IN ('game','package','product','article','promotion'))""")


def downgrade():
    raise RuntimeError('Preserve package asset identities; use a forward migration')
