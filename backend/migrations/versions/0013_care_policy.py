"""Preserve ticket lifecycle events, private files and feedback."""
from alembic import op

revision = '0013_care_policy'
down_revision = ('0011_customer_portal', '0012_financial_journal', '0009_search_policy')
branch_labels = None
depends_on = None


def upgrade():
    op.execute('ALTER TABLE tickets ADD COLUMN first_response_at timestamptz')
    op.execute("""UPDATE tickets t SET first_response_at=m.first_response
        FROM (SELECT t.id,min(m.created) AS first_response FROM tickets t JOIN ticket_messages m
              ON m.ticket_id=t.id AND m.author_id<>t.user_id WHERE t.reply IS NULL GROUP BY t.id) m
        WHERE t.id=m.id""")
    op.execute("""CREATE TABLE ticket_status_history (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        ticket_id bigint NOT NULL REFERENCES tickets(id),
        previous text, status text NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now(),
        baseline boolean NOT NULL DEFAULT false)""")
    op.execute('CREATE INDEX ticket_status_timeline ON ticket_status_history(ticket_id,id)')
    op.execute("""INSERT INTO ticket_status_history(ticket_id,status,baseline)
        SELECT id,status,true FROM tickets""")
    op.execute("""CREATE FUNCTION track_ticket_status() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            IF TG_OP = 'INSERT' THEN
                INSERT INTO ticket_status_history(ticket_id,status,baseline)
                VALUES(NEW.id,NEW.status,NEW.status <> 'open' OR NEW.reply IS NOT NULL);
            ELSE
                IF NEW.reply IS DISTINCT FROM OLD.reply AND NEW.reply IS NOT NULL THEN
                    NEW.first_response_at := coalesce(NEW.first_response_at, now());
                END IF;
                IF NEW.status IS DISTINCT FROM OLD.status THEN
                    INSERT INTO ticket_status_history(ticket_id,previous,status)
                    VALUES(NEW.id,OLD.status,NEW.status);
                END IF;
            END IF;
            RETURN NEW;
        END $$""")
    op.execute("""CREATE TRIGGER ticket_initial_status AFTER INSERT ON tickets FOR EACH ROW
        EXECUTE FUNCTION track_ticket_status()""")
    op.execute("""CREATE TRIGGER ticket_changed_status BEFORE UPDATE OF status,reply ON tickets FOR EACH ROW
        EXECUTE FUNCTION track_ticket_status()""")
    op.execute("""CREATE TABLE ticket_attachments (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        ticket_id bigint NOT NULL REFERENCES tickets(id), message_id bigint REFERENCES ticket_messages(id),
        name text NOT NULL, content bytea NOT NULL CHECK(octet_length(content) BETWEEN 1 AND 1048576))""")
    op.execute('CREATE INDEX ticket_private_files ON ticket_attachments(ticket_id,id)')
    op.execute("""CREATE TABLE ticket_feedback (
        ticket_id bigint PRIMARY KEY REFERENCES tickets(id), rating integer NOT NULL CHECK(rating BETWEEN 1 AND 5),
        comment text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())""")


def downgrade():
    raise RuntimeError('Preserve customer care records; use a reviewed forward migration')
