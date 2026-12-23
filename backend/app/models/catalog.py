"""Shared sellable catalog and stock metadata across product types/markets."""

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    Index,
    Integer,
    Numeric,
    String,
    Table,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID

from app.models.core import _created_at, _fk, entity, event, metadata


markets = entity(
    "markets",
    "catalog",
    Column("code", Text, nullable=False),
    Column("name", Text, nullable=False),
    Column("locale", Text, _fk("master.languages.locale", "fk_markets_locale"), nullable=False),
    Column("currency_code", String(3), _fk("master.currencies.code", "fk_markets_currency"), nullable=False),
    Column("country_code", String(2), _fk("master.countries.code", "fk_markets_country")),
    Column("active", Boolean, nullable=False, server_default=text("true")),
    Column("settings", JSONB, nullable=False, server_default=text("'{}'::jsonb")),
    constraints=(UniqueConstraint("code", name="uq_markets_code"),),
    indexes=(
        Index("ix_markets_locale", "locale"),
        Index("ix_markets_currency", "currency_code"),
        Index("ix_markets_country", "country_code"),
    ),
)

products = entity(
    "products",
    "catalog",
    Column("canonical_id", Text, nullable=False),
    Column("market_id", UUID(as_uuid=True), _fk("catalog.markets.id", "fk_products_market"), nullable=False),
    Column("brand_id", UUID(as_uuid=True), _fk("master.brands.id", "fk_products_brand")),
    Column("product_type", Text, nullable=False),
    Column("slug", Text, nullable=False),
    Column("name", Text, nullable=False),
    Column("description", Text),
    Column("status", Text, nullable=False, server_default=text("'draft'")),
    Column("published_at", DateTime(timezone=True)),
    Column("row_version", Integer, nullable=False, server_default=text("1")),
    constraints=(
        UniqueConstraint("canonical_id", name="uq_products_canonical_id"),
        UniqueConstraint("market_id", "slug", name="uq_products_market_slug"),
        CheckConstraint("product_type IN ('game','social_service','gear','membership','mobile','prepaid')", name="products_type"),
        CheckConstraint("status IN ('draft','published','archived')", name="products_status"),
        CheckConstraint("row_version > 0", name="products_row_version_positive"),
    ),
    indexes=(
        Index("ix_products_market_status_created", "market_id", "status", "created_at"),
        Index("ix_products_brand", "brand_id"),
        Index("ix_products_market_type_status", "market_id", "product_type", "status"),
    ),
)

product_variants = entity(
    "product_variants",
    "catalog",
    Column("product_id", UUID(as_uuid=True), _fk("catalog.products.id", "fk_product_variants_product"), nullable=False),
    Column("sku", Text, nullable=False),
    Column("name", Text, nullable=False),
    Column("unit_id", UUID(as_uuid=True), _fk("master.units.id", "fk_product_variants_unit"), nullable=False),
    Column("quantity", Numeric(20, 8), nullable=False),
    Column("fulfillment_mode", Text, nullable=False),
    Column("status", Text, nullable=False, server_default=text("'active'")),
    Column("sort_order", Integer, nullable=False, server_default=text("0")),
    constraints=(
        UniqueConstraint("sku", name="uq_product_variants_sku"),
        CheckConstraint("quantity > 0", name="product_variants_quantity_positive"),
        CheckConstraint("fulfillment_mode IN ('automatic','manual','redirect')", name="product_variants_fulfillment_mode"),
        CheckConstraint("status IN ('active','inactive','retired')", name="product_variants_status"),
        CheckConstraint("sort_order >= 0", name="product_variants_sort_order_nonnegative"),
    ),
    indexes=(
        Index("ix_product_variants_product_status_order", "product_id", "status", "sort_order"),
        Index("ix_product_variants_unit", "unit_id"),
    ),
)

product_categories = Table(
    "product_categories",
    metadata,
    Column("product_id", UUID(as_uuid=True), _fk("catalog.products.id", "fk_product_categories_product"), primary_key=True),
    Column("category_id", UUID(as_uuid=True), _fk("master.categories.id", "fk_product_categories_category"), primary_key=True),
    _created_at(),
    Index("ix_product_categories_category_product", "category_id", "product_id"),
    schema="catalog",
)

product_images = entity(
    "product_images",
    "catalog",
    Column("product_id", UUID(as_uuid=True), _fk("catalog.products.id", "fk_product_images_product"), nullable=False),
    Column("asset_id", UUID(as_uuid=True), _fk("media.assets.id", "fk_product_images_asset"), nullable=False),
    Column("alt_text", Text),
    Column("sort_order", Integer, nullable=False, server_default=text("0")),
    Column("is_primary", Boolean, nullable=False, server_default=text("false")),
    constraints=(
        UniqueConstraint("product_id", "asset_id", name="uq_product_images_product_asset"),
        CheckConstraint("sort_order >= 0", name="product_images_sort_order_nonnegative"),
    ),
    indexes=(
        Index("uq_product_images_primary", "product_id", unique=True, postgresql_where=text("is_primary")),
        Index("ix_product_images_asset", "asset_id"),
    ),
)

product_tags = Table(
    "product_tags",
    metadata,
    Column("product_id", UUID(as_uuid=True), _fk("catalog.products.id", "fk_product_tags_product"), primary_key=True),
    Column("tag_id", UUID(as_uuid=True), _fk("master.tags.id", "fk_product_tags_tag"), primary_key=True),
    _created_at(),
    Index("ix_product_tags_tag_product", "tag_id", "product_id"),
    schema="catalog",
)

prices = entity(
    "prices",
    "catalog",
    Column("variant_id", UUID(as_uuid=True), _fk("catalog.product_variants.id", "fk_prices_variant"), nullable=False),
    Column("currency_code", String(3), _fk("master.currencies.code", "fk_prices_currency"), nullable=False),
    Column("retail_minor", BigInteger, nullable=False),
    Column("effective_from", DateTime(timezone=True), nullable=False),
    Column("effective_until", DateTime(timezone=True)),
    Column("source", Text, nullable=False, server_default=text("'manual'")),
    constraints=(
        CheckConstraint("retail_minor >= 0", name="prices_retail_nonnegative"),
        CheckConstraint("effective_until IS NULL OR effective_until > effective_from", name="prices_effective_window"),
    ),
    indexes=(
        Index("uq_prices_open_window", "variant_id", "currency_code", unique=True, postgresql_where=text("effective_until IS NULL")),
        Index("ix_prices_variant_currency_from", "variant_id", "currency_code", "effective_from"),
        Index("ix_prices_currency", "currency_code"),
    ),
)

price_history = event(
    "price_history",
    "catalog",
    Column("variant_id", UUID(as_uuid=True), _fk("catalog.product_variants.id", "fk_price_history_variant"), nullable=False),
    Column("currency_code", String(3), _fk("master.currencies.code", "fk_price_history_currency"), nullable=False),
    Column("old_minor", BigInteger),
    Column("new_minor", BigInteger, nullable=False),
    Column("actor_user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_price_history_actor")),
    Column("reason", Text, nullable=False),
    Column("effective_at", DateTime(timezone=True), nullable=False),
    constraints=(
        CheckConstraint("new_minor >= 0", name="price_history_new_nonnegative"),
        CheckConstraint("old_minor IS NULL OR old_minor >= 0", name="price_history_old_nonnegative"),
    ),
    indexes=(
        Index("ix_price_history_variant_effective", "variant_id", "effective_at"),
        Index("ix_price_history_currency", "currency_code"),
        Index("ix_price_history_actor", "actor_user_id"),
    ),
)

pricing_rules = entity(
    "pricing_rules",
    "catalog",
    Column("market_id", UUID(as_uuid=True), _fk("catalog.markets.id", "fk_pricing_rules_market")),
    Column("product_id", UUID(as_uuid=True), _fk("catalog.products.id", "fk_pricing_rules_product")),
    Column("variant_id", UUID(as_uuid=True), _fk("catalog.product_variants.id", "fk_pricing_rules_variant")),
    Column("currency_code", String(3), _fk("master.currencies.code", "fk_pricing_rules_currency"), nullable=False),
    Column("rule_type", Text, nullable=False),
    Column("rate", Numeric(12, 8)),
    Column("fixed_minor", BigInteger),
    Column("minimum_minor", BigInteger, nullable=False, server_default=text("0")),
    Column("priority", Integer, nullable=False, server_default=text("100")),
    Column("active", Boolean, nullable=False, server_default=text("true")),
    constraints=(
        CheckConstraint("num_nonnulls(market_id, product_id, variant_id) = 1", name="pricing_rules_one_scope"),
        CheckConstraint("rule_type IN ('markup_rate','markup_fixed','fixed_price')", name="pricing_rules_type"),
        CheckConstraint("rate IS NULL OR rate >= 0", name="pricing_rules_rate_nonnegative"),
        CheckConstraint("fixed_minor IS NULL OR fixed_minor >= 0", name="pricing_rules_fixed_nonnegative"),
        CheckConstraint("minimum_minor >= 0", name="pricing_rules_minimum_nonnegative"),
    ),
    indexes=(
        Index("ix_pricing_rules_active_priority_scope", "active", "priority", "market_id", "product_id", "variant_id"),
        Index("ix_pricing_rules_currency", "currency_code"),
    ),
)

input_schemas = entity(
    "input_schemas",
    "catalog",
    Column("variant_id", UUID(as_uuid=True), _fk("catalog.product_variants.id", "fk_input_schemas_variant"), nullable=False),
    Column("version", Integer, nullable=False),
    Column("schema_key", Text, nullable=False),
    Column("status", Text, nullable=False, server_default=text("'draft'")),
    Column("published_at", DateTime(timezone=True)),
    constraints=(
        UniqueConstraint("variant_id", "version", name="uq_input_schemas_variant_version"),
        CheckConstraint("version > 0", name="input_schemas_version_positive"),
        CheckConstraint("status IN ('draft','published','retired')", name="input_schemas_status"),
    ),
    indexes=(Index("ix_input_schemas_variant_status", "variant_id", "status"),),
)

input_schema_fields = entity(
    "input_schema_fields",
    "catalog",
    Column("input_schema_id", UUID(as_uuid=True), _fk("catalog.input_schemas.id", "fk_input_schema_fields_schema"), nullable=False),
    Column("field_key", Text, nullable=False),
    Column("label", Text, nullable=False),
    Column("value_type", Text, nullable=False),
    Column("required", Boolean, nullable=False, server_default=text("true")),
    Column("sensitive", Boolean, nullable=False, server_default=text("false")),
    Column("validation", JSONB, nullable=False, server_default=text("'{}'::jsonb")),
    Column("sort_order", Integer, nullable=False, server_default=text("0")),
    constraints=(
        UniqueConstraint("input_schema_id", "field_key", name="uq_input_schema_fields_schema_key"),
        CheckConstraint("value_type IN ('text','integer','decimal','boolean','select')", name="input_schema_fields_value_type"),
        CheckConstraint("sort_order >= 0", name="input_schema_fields_sort_order_nonnegative"),
    ),
    indexes=(Index("ix_input_schema_fields_schema_order", "input_schema_id", "sort_order"),),
)

inventory_items = entity(
    "inventory_items",
    "catalog",
    Column("variant_id", UUID(as_uuid=True), _fk("catalog.product_variants.id", "fk_inventory_items_variant"), nullable=False),
    Column("asset_id", UUID(as_uuid=True), _fk("media.assets.id", "fk_inventory_items_asset")),
    Column("external_ref", Text),
    Column("state", Text, nullable=False, server_default=text("'available'")),
    Column("expires_at", DateTime(timezone=True)),
    constraints=(
        CheckConstraint("state IN ('available','reserved','consumed','void')", name="inventory_items_state"),
        CheckConstraint("external_ref IS NOT NULL OR asset_id IS NOT NULL", name="inventory_items_source_required"),
    ),
    indexes=(
        Index("ix_inventory_items_variant_state_expiry", "variant_id", "state", "expires_at"),
        Index("ix_inventory_items_asset", "asset_id"),
    ),
)

inventory_movements = event(
    "inventory_movements",
    "catalog",
    Column("inventory_item_id", UUID(as_uuid=True), _fk("catalog.inventory_items.id", "fk_inventory_movements_item"), nullable=False),
    Column("movement_type", Text, nullable=False),
    Column("from_state", Text),
    Column("to_state", Text, nullable=False),
    Column("order_item_id", UUID(as_uuid=True), _fk("commerce.order_items.id", "fk_inventory_movements_order_item", use_alter=True)),
    Column("actor_user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_inventory_movements_actor")),
    Column("reason", Text, nullable=False),
    constraints=(
        CheckConstraint("movement_type IN ('reserve','release','consume','void')", name="inventory_movements_type"),
    ),
    indexes=(
        Index("ix_inventory_movements_item_created", "inventory_item_id", "created_at"),
        Index("ix_inventory_movements_order_item", "order_item_id"),
        Index("ix_inventory_movements_actor", "actor_user_id"),
    ),
)
