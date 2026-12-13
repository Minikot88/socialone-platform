"""Backfill and maintain the append-only PostgreSQL financial journal."""
from pathlib import Path

from alembic import op

revision = '0012_financial_journal'
down_revision = '0009_test_deposits'
branch_labels = None
depends_on = None


def upgrade():
    op.execute(Path(__file__).with_name('0012_financial_journal.sql').read_text(encoding='utf-8'))


def downgrade():
    raise RuntimeError('Export and reconcile the financial journal before a forward corrective migration')
