"""Keep provider-backed TEST deposits separate from any live payment data."""
from alembic import op

revision = '0009_test_deposits'
down_revision = '0008_international'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE test_deposits (
        reference uuid PRIMARY KEY,
        user_id bigint NOT NULL REFERENCES users(id),
        request_id uuid NOT NULL,
        amount bigint NOT NULL CHECK (amount BETWEEN 2000 AND 1000000),
        currency text NOT NULL DEFAULT 'THB' CHECK (currency = 'THB'),
        merchant text NOT NULL CHECK (merchant ~ '^account_test_[a-z0-9]+$'),
        method text NOT NULL CHECK (method IN ('promptpay','mobile_banking_scb','mobile_banking_kbank','shopeepay_jumpapp')),
        charge_id text UNIQUE CHECK (charge_id ~ '^chrg_test_[a-z0-9]+$'),
        status text NOT NULL CHECK (status IN ('creating','pending','expired','failed','paid','review','refunded')),
        payment_url text,
        expires_at timestamptz,
        paid_at timestamptz,
        credited_at timestamptz,
        provider_refunded bigint NOT NULL DEFAULT 0 CHECK (provider_refunded >= 0),
        created_at timestamptz NOT NULL DEFAULT now(),
        checked_at timestamptz,
        UNIQUE(user_id, request_id)
    )""")
    op.execute("CREATE INDEX test_deposits_by_customer ON test_deposits(user_id, created_at DESC, reference DESC)")
    op.execute("CREATE INDEX test_deposits_by_created ON test_deposits(created_at DESC, reference DESC)")
    op.execute("""CREATE TABLE test_deposit_events (
        merchant text NOT NULL,
        event_id text NOT NULL CHECK (event_id ~ '^evnt_test_[a-z0-9]+$'),
        reference uuid NOT NULL REFERENCES test_deposits(reference),
        received_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (merchant, event_id)
    )""")
    op.execute("""CREATE TABLE test_deposit_refunds (
        reference uuid PRIMARY KEY REFERENCES test_deposits(reference),
        requested_by bigint NOT NULL REFERENCES users(id),
        reason text NOT NULL,
        requested_at timestamptz NOT NULL DEFAULT now(),
        confirmed_at timestamptz
    )""")


def downgrade():
    raise RuntimeError('Preserve deposit and refund history; use a reviewed forward migration')
