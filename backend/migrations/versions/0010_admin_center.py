"""Persist publication reviews and configurable provider schedules."""
from alembic import op

revision = '0010_admin_center'
down_revision = '0009_test_deposits'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""INSERT INTO permissions(code,label) VALUES
        ('publish','ตรวจและอนุมัติการเผยแพร่'),('reports','ดูและส่งออกรายงานสรุป')
        ON CONFLICT DO NOTHING""")
    op.execute("""CREATE TABLE admin_publication_reviews (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        entity text NOT NULL CHECK(entity IN ('products','content','images','services')),
        reference text NOT NULL, fingerprint text NOT NULL,
        submitted_by bigint NOT NULL REFERENCES users(id), submitted_at timestamptz NOT NULL DEFAULT now(),
        publish_at timestamptz, decided_by bigint REFERENCES users(id), decided_at timestamptz,
        state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','approved','rejected','superseded')),
        CHECK (decided_by IS NULL OR decided_by <> submitted_by))""")
    op.execute("""CREATE UNIQUE INDEX admin_one_pending_review ON admin_publication_reviews(entity,reference)
        WHERE state='pending'""")
    op.execute("""CREATE TABLE admin_provider_schedules (
        provider text PRIMARY KEY CHECK(provider IN ('24term','24social')),
        enabled boolean NOT NULL, interval_minutes integer NOT NULL CHECK(interval_minutes BETWEEN 5 AND 1440),
        next_run_at timestamptz NOT NULL, last_attempt_at timestamptz, last_outcome text,
        updated_by bigint NOT NULL REFERENCES users(id))""")


def downgrade():
    raise RuntimeError('Preserve Admin Center reviews and use a reviewed forward migration')
