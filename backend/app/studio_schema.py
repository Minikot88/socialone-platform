"""Schema helper for the editorial studio, called by the coordinated migration."""


def upgrade(op):
    op.execute("""CREATE TABLE studio_items (
        id bigserial PRIMARY KEY,
        slug varchar(100) NOT NULL UNIQUE,
        kind varchar(20) NOT NULL CHECK (kind IN ('news','skin','event','promotion','faq','help','page','banner')),
        title varchar(180) NOT NULL,
        summary varchar(500) NOT NULL DEFAULT '',
        body text NOT NULL,
        image_url text,
        image_alt varchar(180) NOT NULL DEFAULT '',
        source_url text NOT NULL,
        source_owner varchar(180) NOT NULL,
        license_note varchar(1000) NOT NULL,
        region varchar(80) NOT NULL DEFAULT '',
        starts_at timestamptz,
        ends_at timestamptz,
        publish_at timestamptz,
        status varchar(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','scheduled','published','archived')),
        rights_verified boolean NOT NULL DEFAULT false,
        rights_reviewer_id bigint REFERENCES users(id),
        author_id bigint NOT NULL REFERENCES users(id),
        content_origin varchar(12) NOT NULL DEFAULT 'admin' CHECK (content_origin='admin'),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
    )""")
    op.execute("CREATE INDEX studio_items_public_idx ON studio_items(kind,publish_at) WHERE status IN ('scheduled','published') AND rights_verified")
    op.execute("""CREATE TABLE studio_item_revisions (
        id bigserial PRIMARY KEY,
        item_id bigint NOT NULL REFERENCES studio_items(id) ON DELETE CASCADE,
        actor_id bigint NOT NULL REFERENCES users(id),
        action varchar(20) NOT NULL,
        snapshot jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
    )""")


def downgrade(op):
    op.execute("DROP TABLE IF EXISTS studio_item_revisions")
    op.execute("DROP TABLE IF EXISTS studio_items")
