"""Website history, merchandising, editorial workflow and commercial policies."""
from alembic import op

from app import business_schema, merch_schema, studio_schema

revision = '0026_control_center'
down_revision = '0025_affiliate_interests'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE website_revisions (
        version bigint PRIMARY KEY CHECK (version > 0),
        value jsonb NOT NULL CHECK (jsonb_typeof(value)='object'),
        created timestamptz NOT NULL DEFAULT now(),
        actor_id bigint NOT NULL REFERENCES users(id),
        action text NOT NULL CHECK (action IN ('publish','rollback')),
        restored_from bigint,
        CHECK ((action='publish' AND restored_from IS NULL) OR
               (action='rollback' AND restored_from IS NOT NULL AND restored_from >= 0 AND restored_from < version))
    )""")
    merch_schema.upgrade(op)
    studio_schema.upgrade(op)
    business_schema.upgrade(op)


def downgrade():
    raise RuntimeError('Preserve audited settings and financial records. Restore a verified snapshot instead.')

