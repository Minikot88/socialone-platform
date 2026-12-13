"""Account-owned follows and traceable editorial decisions."""
from alembic import op

revision = '0016_content_follows'
down_revision = '0015_game_content'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""ALTER TABLE game_content_queue ADD COLUMN article_slug text REFERENCES market_articles(slug),
        ADD COLUMN reviewed_by bigint REFERENCES users(id),ADD COLUMN reviewed_at timestamptz""")
    op.execute("""CREATE TABLE game_content_follows(
        user_id bigint NOT NULL REFERENCES users(id),game_id bigint NOT NULL REFERENCES game_products(id),
        kind text NOT NULL CHECK(kind IN ('character','skin','event')),reference text NOT NULL,
        followed_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(user_id,game_id,kind,reference))""")
    op.execute('CREATE INDEX game_content_follow_audience ON game_content_follows(game_id,kind,reference,followed_at)')


def downgrade():
    raise RuntimeError('Preserve content follow preferences and editorial decisions; use a forward migration')
