"""Migration-owned schema for curated marketplace presentation controls."""


def upgrade(op):
    op.execute("""
        CREATE TABLE market_merchandising (
            entity_type text NOT NULL CHECK (entity_type IN
                ('game','package','social_service','product','game_account','affiliate_gear','affiliate_membership')),
            entity_id text NOT NULL CHECK (length(entity_id) BETWEEN 1 AND 100),
            visible boolean NOT NULL DEFAULT true,
            category text CHECK (category IS NULL OR length(category) BETWEEN 1 AND 100),
            sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN -100000 AND 100000),
            featured boolean NOT NULL DEFAULT false,
            visible_from timestamptz,
            version integer NOT NULL DEFAULT 1 CHECK (version > 0),
            updated_by bigint NOT NULL REFERENCES users(id),
            updated_at timestamptz NOT NULL DEFAULT now(),
            PRIMARY KEY (entity_type, entity_id)
        )
    """)
    op.execute("CREATE INDEX market_merchandising_public_idx ON market_merchandising(entity_type, visible, visible_from, sort_order)")


def downgrade(op):
    op.execute("DROP TABLE market_merchandising")
