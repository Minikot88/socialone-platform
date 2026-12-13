"""Add first-party stock, editorial content and an in-app notification outbox."""
from alembic import op

revision = "0002_marketplace"
down_revision = "0001_sqlite7"
branch_labels = None
depends_on = None


def upgrade() -> None:
    statements = (
        "CREATE EXTENSION IF NOT EXISTS pgcrypto",
        """CREATE TABLE shop_products (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            sku text NOT NULL UNIQUE, name text NOT NULL, game text NOT NULL,
            category text NOT NULL CHECK (category IN ('redeem','license','gift')),
            description text NOT NULL, platform text NOT NULL, region text NOT NULL,
            warranty text NOT NULL, resale_record text NOT NULL,
            price bigint NOT NULL CHECK (price > 0), cost bigint NOT NULL CHECK (cost >= 0),
            state text NOT NULL CHECK (state IN ('draft','published','archived')),
            featured boolean NOT NULL, created timestamptz NOT NULL DEFAULT now(),
            updated timestamptz NOT NULL DEFAULT now()
        )""",
        """CREATE TABLE shop_orders (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            user_id bigint NOT NULL REFERENCES users(id),
            product_id bigint NOT NULL REFERENCES shop_products(id),
            product_name text NOT NULL, total bigint NOT NULL CHECK (total > 0),
            cost bigint NOT NULL CHECK (cost >= 0), request_id uuid NOT NULL,
            created timestamptz NOT NULL DEFAULT now(), UNIQUE (user_id, request_id),
            UNIQUE (id, product_id)
        )""",
        """CREATE TABLE shop_inventory (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            product_id bigint NOT NULL REFERENCES shop_products(id),
            fingerprint bytea NOT NULL UNIQUE, ciphertext bytea NOT NULL,
            order_id bigint UNIQUE, created timestamptz NOT NULL DEFAULT now(),
            FOREIGN KEY (order_id, product_id) REFERENCES shop_orders(id, product_id)
        )""",
        "CREATE INDEX shop_available_stock ON shop_inventory(product_id,id) WHERE order_id IS NULL",
        "CREATE INDEX shop_user_history ON shop_orders(user_id,id DESC)",
        """CREATE TABLE market_articles (
            slug text PRIMARY KEY, title text NOT NULL, summary text NOT NULL, body text NOT NULL,
            category text NOT NULL CHECK (category IN ('news','announcements','patch','skin',
                'event','product','promotion','maintenance','guide','help')),
            game text NOT NULL, region text NOT NULL, source_url text, verified boolean NOT NULL,
            starts_at timestamptz, ends_at timestamptz, author_id bigint NOT NULL REFERENCES users(id),
            state text NOT NULL CHECK (state IN ('draft','scheduled','published','archived')),
            publish_at timestamptz, CHECK (NOT verified OR source_url IS NOT NULL),
            CHECK (state NOT IN ('published','scheduled') OR publish_at IS NOT NULL),
            CHECK (ends_at IS NULL OR (starts_at IS NOT NULL AND ends_at >= starts_at))
        )""",
        """CREATE TABLE market_game_follows (
            user_id bigint NOT NULL REFERENCES users(id), game text NOT NULL,
            followed_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,game)
        )""",
        """CREATE TABLE market_wishlist (
            user_id bigint NOT NULL REFERENCES users(id), product_id bigint NOT NULL REFERENCES shop_products(id),
            PRIMARY KEY(user_id, product_id)
        )""",
        """CREATE TABLE market_outbox (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            kind text NOT NULL, reference text NOT NULL, title text NOT NULL,
            user_id bigint REFERENCES users(id), game text, published_at timestamptz NOT NULL DEFAULT now(),
            processed_at timestamptz, UNIQUE(kind,reference),
            CHECK ((user_id IS NULL) <> (game IS NULL))
        )""",
        """CREATE TABLE market_notifications (
            user_id bigint NOT NULL REFERENCES users(id), event_id bigint NOT NULL REFERENCES market_outbox(id),
            read_at timestamptz, PRIMARY KEY(user_id,event_id)
        )""",
        "CREATE INDEX market_pending_events ON market_outbox(id) WHERE processed_at IS NULL",
    )
    for statement in statements:
        op.execute(statement)


def downgrade() -> None:
    raise RuntimeError("Preserve and reconcile marketplace orders before rolling back")

