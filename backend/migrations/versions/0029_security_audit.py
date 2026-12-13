"""Record privacy-minimal authentication outcomes for the Security Center."""

from alembic import op

revision = "0029_security_audit"
down_revision = "0028_source_registry"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("INSERT INTO permissions(code,label) VALUES ('security','ดูเหตุการณ์ความปลอดภัย') ON CONFLICT DO NOTHING")
    op.execute("""CREATE TABLE security_login_events (
        event_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        user_id bigint REFERENCES users(id) ON DELETE SET NULL,
        outcome text NOT NULL CHECK(outcome IN ('success','failure')),
        created_at timestamptz NOT NULL DEFAULT now()
    )""")
    op.execute("CREATE INDEX security_login_events_user_time ON security_login_events(user_id,created_at DESC)")
    op.execute("REVOKE UPDATE, DELETE, TRUNCATE ON TABLE security_login_events FROM socialone_app")
    op.execute("GRANT SELECT, INSERT ON TABLE security_login_events TO socialone_app")
    op.execute("GRANT USAGE, SELECT ON SEQUENCE security_login_events_event_id_seq TO socialone_app")


def downgrade():
    raise RuntimeError("Preserve security history and use a reviewed forward migration")
