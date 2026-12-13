"""Merge the local migration branches and add customer account security."""
from alembic import op

revision = '0011_customer_portal'
down_revision = ('0010_admin_center', '0010_social_catalog')
branch_labels = None
depends_on = None


def upgrade():
    op.execute('ALTER TABLE sessions ADD COLUMN public_id uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE')
    op.execute('CREATE INDEX customer_sessions_user ON sessions(user_id, expires)')
    op.execute('''CREATE TABLE customer_password_resets (
        user_id bigint PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        digest text NOT NULL UNIQUE,
        requested_at timestamptz NOT NULL DEFAULT now(),
        expires_at timestamptz NOT NULL
    )''')
    op.execute('CREATE INDEX customer_ledger_history ON ledger(user_id, created DESC, id DESC)')


def downgrade():
    op.execute('DROP INDEX customer_ledger_history')
    op.execute('DROP TABLE customer_password_resets')
    op.execute('DROP INDEX customer_sessions_user')
    op.execute('ALTER TABLE sessions DROP COLUMN public_id')
