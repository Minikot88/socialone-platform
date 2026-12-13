"""Support translated studio entries while retaining the existing 0026 drafts."""
from alembic import op

revision = '0027_studio_locales'
down_revision = '0026_control_center'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""ALTER TABLE studio_items ADD COLUMN translations jsonb NOT NULL DEFAULT '{}'::jsonb
        CHECK(jsonb_typeof(translations)='object')""")


def downgrade():
    raise RuntimeError('Restore a verified snapshot to preserve translated editorial content.')
