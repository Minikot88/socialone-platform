"""Additive stock control and reviewed multilingual publishing configuration."""
from alembic import op

revision = '0008_international'
down_revision = '0007_publication_assets'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('ALTER TABLE shop_inventory ADD COLUMN withdrawn boolean NOT NULL DEFAULT false')
    op.execute("""CREATE TABLE inventory_adjustments(inventory_id bigint PRIMARY KEY REFERENCES shop_inventory(id),
        request_id uuid NOT NULL UNIQUE,actor_id bigint NOT NULL REFERENCES users(id),reason text NOT NULL,
        created timestamptz NOT NULL DEFAULT now())""")
    op.execute("""CREATE TABLE locale_settings(code text PRIMARY KEY,html_lang text NOT NULL,native_name text NOT NULL,
        direction text NOT NULL CHECK(direction IN ('ltr','rtl')),published boolean NOT NULL DEFAULT false)""")
    locales = [('th','th','ไทย'),('en','en','English'),('zh-hans','zh-Hans','简体中文'),('zh-hant','zh-Hant','繁體中文'),
               ('ja','ja','日本語'),('ko','ko','한국어'),('id','id','Bahasa Indonesia'),('ms','ms','Bahasa Melayu'),
               ('vi','vi','Tiếng Việt'),('es','es','Español'),('pt','pt','Português'),('fr','fr','Français'),
               ('de','de','Deutsch'),('ar','ar','العربية')]
    from sqlalchemy import text
    for code, lang, name in locales:
        op.get_bind().execute(text("INSERT INTO locale_settings(code,html_lang,native_name,direction,published) VALUES(:c,:l,:n,:d,:p)"),
                              {'c': code, 'l': lang, 'n': name, 'd': 'rtl' if code == 'ar' else 'ltr', 'p': code == 'th'})
    op.execute("""CREATE TABLE account_locales(user_id bigint PRIMARY KEY REFERENCES users(id),locale text NOT NULL REFERENCES locale_settings(code))""")
    op.execute("""CREATE TABLE localized_content(entity text NOT NULL,reference text NOT NULL,locale text NOT NULL REFERENCES locale_settings(code),
        source_locale text NOT NULL DEFAULT 'th' REFERENCES locale_settings(code),slug text NOT NULL,title text NOT NULL,
        description text NOT NULL,body text NOT NULL DEFAULT '',seo_title text NOT NULL,seo_description text NOT NULL,
        image_alt text NOT NULL DEFAULT '',state text NOT NULL CHECK(state IN ('DRAFT','TRANSLATED','REVIEW_REQUIRED','APPROVED','PUBLISHED')),
        version integer NOT NULL DEFAULT 1,updated_by bigint NOT NULL REFERENCES users(id),updated timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY(entity,reference,locale),UNIQUE(entity,locale,slug))""")
    op.execute("""CREATE TABLE translation_history(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        entity text NOT NULL,reference text NOT NULL,locale text NOT NULL,version integer NOT NULL,
        state text NOT NULL,payload jsonb NOT NULL,actor_id bigint NOT NULL REFERENCES users(id),created timestamptz NOT NULL DEFAULT now())""")
    op.execute("""CREATE TABLE seo_redirects(source_path text PRIMARY KEY,target_path text NOT NULL,status integer NOT NULL CHECK(status IN (301,308)),
        updated_by bigint NOT NULL REFERENCES users(id),updated timestamptz NOT NULL DEFAULT now())""")


def downgrade():
    raise RuntimeError('Preserve stock and translation audit history; use a reviewed forward migration')
