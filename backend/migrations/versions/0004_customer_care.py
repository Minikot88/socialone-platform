"""Notification preferences and durable support conversations."""
from alembic import op

revision = '0004_customer_care'
down_revision = '0003_commerce'
branch_labels = None
depends_on = None


def upgrade():
    for sql in (
        """CREATE TABLE market_preferences(user_id bigint PRIMARY KEY REFERENCES users(id),
            game_updates boolean NOT NULL DEFAULT true,restock boolean NOT NULL DEFAULT true)""",
        """CREATE TABLE ticket_details(ticket_id bigint PRIMARY KEY REFERENCES tickets(id),
            priority text NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high')),
            assigned_to bigint REFERENCES users(id),order_kind text CHECK(order_kind IN ('shop','game','social')),
            order_id bigint,CHECK((order_kind IS NULL) = (order_id IS NULL)))""",
        """CREATE TABLE ticket_messages(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            ticket_id bigint NOT NULL REFERENCES tickets(id),author_id bigint NOT NULL REFERENCES users(id),
            message text NOT NULL,created timestamptz NOT NULL DEFAULT now())""",
        "CREATE INDEX ticket_conversation ON ticket_messages(ticket_id,id)",
    ):
        op.execute(sql)


def downgrade():
    raise RuntimeError('Preserve customer preferences and support conversations')
