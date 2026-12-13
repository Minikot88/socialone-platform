"""Quarantine unreviewed storefront records without altering any financial history."""
from alembic import op

revision = '0007_publication_assets'
down_revision = '0006_stock_reservations'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""CREATE TABLE publication_quarantine(
        entity text NOT NULL,reference text NOT NULL,previous_state text NOT NULL,
        reason text NOT NULL,created timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(entity,reference))""")
    for name, key, label in [('shop_products', 'id', 'product'), ('market_articles', 'slug', 'article')]:
        op.execute(f"ALTER TABLE {name} ADD COLUMN content_origin text NOT NULL DEFAULT 'unreviewed' CHECK(content_origin IN ('unreviewed','admin','test'))")
        op.execute(f"ALTER TABLE {name} ADD COLUMN publication_verified boolean NOT NULL DEFAULT false")
        op.execute(f"""INSERT INTO publication_quarantine(entity,reference,previous_state,reason)
            SELECT '{label}',{key}::text,state,'Pre-boundary content requires source / resale review'
            FROM {name} WHERE state IN ('published','scheduled')""")
        op.execute(f"UPDATE {name} SET state='archived' WHERE state IN ('published','scheduled')")
    op.execute("""UPDATE shop_products SET content_origin='test'
        WHERE lower(name || ' ' || sku || ' ' || resale_record) ~ 'synthetic|fixture|pytest|browser|qa-'""")
    op.execute("""UPDATE market_articles SET content_origin='test'
        WHERE lower(title || ' ' || coalesce(source_url,'')) ~ 'synthetic|fixture|example[.](test|com)'""")
    op.execute("""CREATE TABLE media_assets(
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        entity text NOT NULL CHECK(entity IN ('game','product','article','promotion')),
        reference text NOT NULL,role text NOT NULL CHECK(role IN ('cover','icon','banner','gallery')),
        url text NOT NULL,alt text NOT NULL,source_url text NOT NULL,
        license_note text NOT NULL DEFAULT '',status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','disabled')),
        reviewed_by bigint REFERENCES users(id),updated timestamptz NOT NULL DEFAULT now(),
        UNIQUE(entity,reference,role,url))""")
    op.execute("""INSERT INTO media_assets(entity,reference,role,url,alt,source_url)
        SELECT 'game',id::text,'cover',image_url,name,'https://24term.in.th/developer'
        FROM game_products WHERE source='live' AND image_url IS NOT NULL AND image_url<>''""")


def downgrade():
    raise RuntimeError('Preserve publication review and asset provenance; use a compatible forward migration')
