"""SQLAlchemy metadata for the approved SocialOne PostgreSQL schemas."""

from app.models.core import metadata, schemas
from app.models import catalog as _catalog
from app.models import system as _system

DEFERRED_FOREIGN_KEYS = (
    "catalog.inventory_movements.order_item_id->commerce.order_items.id",
    "system.inbox_events.provider_account_id->integration.provider_accounts.id",
)

__all__ = ["metadata", "schemas", "DEFERRED_FOREIGN_KEYS"]
