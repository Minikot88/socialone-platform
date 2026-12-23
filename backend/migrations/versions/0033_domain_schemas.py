"""Create the 17 domain namespaces without dropping the legacy public schema."""

from alembic import op


revision = "0033_domain_schemas"
down_revision = "0032_social_catalog_rejected"
branch_labels = None
depends_on = None

SCHEMAS = (
    "master",
    "media",
    "identity",
    "access",
    "catalog",
    "game",
    "social",
    "digital",
    "marketplace",
    "content",
    "commerce",
    "finance",
    "integration",
    "support",
    "notification",
    "audit",
    "system",
)


def upgrade() -> None:
    for schema in SCHEMAS:
        op.execute(f'CREATE SCHEMA IF NOT EXISTS "{schema}"')


def downgrade() -> None:
    raise RuntimeError("Preserve domain schemas and data; use a reviewed forward recovery migration")
