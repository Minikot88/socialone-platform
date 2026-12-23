-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "access";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "audit";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "catalog";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "commerce";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "content";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "digital";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "finance";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "game";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "identity";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "integration";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "marketplace";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "master";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "media";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "notification";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "social";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "support";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "system";

-- CreateTable
CREATE TABLE "master"."brands" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parent_brand_id" UUID,
    "logo_asset_id" UUID,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_brands_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master"."brand_types" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_brand_types_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master"."brand_type_links" (
    "brand_id" UUID NOT NULL,
    "brand_type_id" UUID NOT NULL,

    CONSTRAINT "pk_brand_type_links_composite" PRIMARY KEY ("brand_id","brand_type_id")
);

-- CreateTable
CREATE TABLE "master"."category_types" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_category_types_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master"."categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "category_type_id" UUID NOT NULL,
    "parent_id" UUID,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_categories_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master"."countries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" CHAR(2) NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_countries_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master"."currencies" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" CHAR(3) NOT NULL,
    "name" TEXT NOT NULL,
    "minor_unit" SMALLINT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_currencies_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master"."languages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "locale" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "native_name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_languages_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master"."units" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity_scale" SMALLINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_units_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master"."tags" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "tag_type" TEXT NOT NULL DEFAULT 'general',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_tags_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media"."assets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "storage_key" TEXT NOT NULL,
    "bucket" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "byte_size" BIGINT NOT NULL,
    "sha256" BYTEA NOT NULL,
    "visibility" TEXT NOT NULL,
    "uploader_id" UUID,
    "scan_status" TEXT NOT NULL DEFAULT 'pending',
    "rights_status" TEXT NOT NULL DEFAULT 'unknown',
    "alt_text" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_assets_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media"."asset_variants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "asset_id" UUID NOT NULL,
    "variant_key" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "byte_size" BIGINT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_asset_variants_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email_normalized" TEXT NOT NULL,
    "username_normalized" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "email_verified_at" TIMESTAMPTZ(6),
    "phone_verified_at" TIMESTAMPTZ(6),
    "last_login_at" TIMESTAMPTZ(6),
    "row_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_users_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."user_profiles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "display_name" TEXT NOT NULL,
    "phone_e164" TEXT,
    "avatar_asset_id" UUID,
    "birth_date" DATE,
    "country_code" CHAR(2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_user_profiles_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."user_credentials" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "password_hash" TEXT NOT NULL,
    "credential_version" INTEGER NOT NULL DEFAULT 1,
    "password_changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_user_credentials_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."user_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "token_hash" BYTEA NOT NULL,
    "context" TEXT NOT NULL,
    "auth_strength" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "last_seen_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_user_sessions_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."user_addresses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "label" TEXT,
    "recipient" TEXT NOT NULL,
    "phone_e164" TEXT,
    "line1" TEXT NOT NULL,
    "line2" TEXT,
    "city" TEXT NOT NULL,
    "region" TEXT,
    "postal_code" TEXT,
    "country_code" CHAR(2) NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_user_addresses_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."user_preferences" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "theme" TEXT NOT NULL DEFAULT 'system',
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "preferences" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_user_preferences_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."verification_challenges" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "challenge_type" TEXT NOT NULL,
    "token_hash" BYTEA NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "attempt_count" SMALLINT NOT NULL DEFAULT 0,
    "max_attempts" SMALLINT NOT NULL DEFAULT 5,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_verification_challenges_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."mfa_methods" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "method_type" TEXT NOT NULL,
    "label" TEXT,
    "secret_ciphertext" BYTEA,
    "public_key" BYTEA,
    "credential_id" BYTEA,
    "enabled_at" TIMESTAMPTZ(6),
    "last_used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_mfa_methods_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."mfa_recovery_codes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "code_hash" BYTEA NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_mfa_recovery_codes_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."user_status_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "old_status" TEXT,
    "new_status" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "actor_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_user_status_history_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."user_consents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "purpose" TEXT NOT NULL,
    "policy_version" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "recorded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_user_consents_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."user_deletion_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "requested_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "due_at" TIMESTAMPTZ(6) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'requested',
    "completed_at" TIMESTAMPTZ(6),
    "reason_code" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_user_deletion_requests_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access"."roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_roles_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access"."permissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_permissions_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access"."user_roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "granted_by" UUID,
    "valid_from" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_until" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_user_roles_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access"."role_permissions" (
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "granted_by" UUID,

    CONSTRAINT "pk_role_permissions_composite" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "access"."invitations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email_normalized" TEXT NOT NULL,
    "role_id" UUID NOT NULL,
    "invited_by" UUID NOT NULL,
    "token_hash" BYTEA NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "accepted_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_invitations_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."markets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "country_code" CHAR(2),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_markets_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."products" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "canonical_id" TEXT NOT NULL,
    "market_id" UUID NOT NULL,
    "brand_id" UUID,
    "product_type" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "published_at" TIMESTAMPTZ(6),
    "row_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_products_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."product_variants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "product_id" UUID NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit_id" UUID NOT NULL,
    "quantity" DECIMAL(20,8) NOT NULL,
    "fulfillment_mode" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_product_variants_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."product_categories" (
    "product_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,

    CONSTRAINT "pk_product_categories_composite" PRIMARY KEY ("product_id","category_id")
);

-- CreateTable
CREATE TABLE "catalog"."product_images" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "product_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "alt_text" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_product_images_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."product_tags" (
    "product_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,

    CONSTRAINT "pk_product_tags_composite" PRIMARY KEY ("product_id","tag_id")
);

-- CreateTable
CREATE TABLE "catalog"."prices" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "variant_id" UUID NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "retail_minor" BIGINT NOT NULL,
    "effective_from" TIMESTAMPTZ(6) NOT NULL,
    "effective_until" TIMESTAMPTZ(6),
    "source" TEXT NOT NULL DEFAULT 'manual',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_prices_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."price_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "variant_id" UUID NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "old_minor" BIGINT,
    "new_minor" BIGINT NOT NULL,
    "actor_user_id" UUID,
    "reason" TEXT NOT NULL,
    "effective_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_price_history_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."pricing_rules" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "market_id" UUID,
    "product_id" UUID,
    "variant_id" UUID,
    "currency_code" CHAR(3) NOT NULL,
    "rule_type" TEXT NOT NULL,
    "rate" DECIMAL(12,8),
    "fixed_minor" BIGINT,
    "minimum_minor" BIGINT NOT NULL DEFAULT 0,
    "priority" INTEGER NOT NULL DEFAULT 100,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_pricing_rules_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."input_schemas" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "variant_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "schema_key" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_input_schemas_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."input_schema_fields" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "input_schema_id" UUID NOT NULL,
    "field_key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value_type" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "sensitive" BOOLEAN NOT NULL DEFAULT false,
    "validation" JSONB NOT NULL DEFAULT '{}',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_input_schema_fields_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."inventory_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "variant_id" UUID NOT NULL,
    "asset_id" UUID,
    "external_ref" TEXT,
    "state" TEXT NOT NULL DEFAULT 'available',
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_inventory_items_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."inventory_movements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "inventory_item_id" UUID NOT NULL,
    "movement_type" TEXT NOT NULL,
    "from_state" TEXT,
    "to_state" TEXT NOT NULL,
    "order_item_id" UUID,
    "actor_user_id" UUID,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_inventory_movements_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game"."game_details" (
    "product_id" UUID NOT NULL,
    "publisher_brand_id" UUID,
    "game_code" TEXT,
    "region_policy" TEXT NOT NULL DEFAULT 'unspecified',
    "metadata" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "pk_game_details_id" PRIMARY KEY ("product_id")
);

-- CreateTable
CREATE TABLE "game"."game_servers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "game_id" UUID NOT NULL,
    "region_code" TEXT NOT NULL,
    "server_code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "verified_at" TIMESTAMPTZ(6),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_game_servers_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game"."variant_details" (
    "variant_id" UUID NOT NULL,
    "game_id" UUID NOT NULL,
    "game_currency" TEXT,
    "quantity" DECIMAL(20,8),
    "region_code" TEXT,
    "input_constraints" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "pk_variant_details_id" PRIMARY KEY ("variant_id")
);

-- CreateTable
CREATE TABLE "social"."service_details" (
    "product_id" UUID NOT NULL,
    "platform_brand_id" UUID NOT NULL,
    "service_kind" TEXT NOT NULL,
    "min_quantity" INTEGER NOT NULL,
    "max_quantity" INTEGER NOT NULL,
    "refill_supported" BOOLEAN NOT NULL DEFAULT false,
    "cancel_supported" BOOLEAN NOT NULL DEFAULT false,
    "compliance_review" TEXT NOT NULL DEFAULT 'pending',

    CONSTRAINT "pk_service_details_id" PRIMARY KEY ("product_id")
);

-- CreateTable
CREATE TABLE "social"."variant_details" (
    "variant_id" UUID NOT NULL,
    "min_quantity" INTEGER NOT NULL,
    "max_quantity" INTEGER NOT NULL,
    "quantity_step" INTEGER NOT NULL DEFAULT 1,
    "input_constraints" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "pk_variant_details_id" PRIMARY KEY ("variant_id")
);

-- CreateTable
CREATE TABLE "digital"."membership_details" (
    "variant_id" UUID NOT NULL,
    "membership_brand_id" UUID NOT NULL,
    "duration_days" INTEGER NOT NULL,
    "delivery_method" TEXT NOT NULL,

    CONSTRAINT "pk_membership_details_id" PRIMARY KEY ("variant_id")
);

-- CreateTable
CREATE TABLE "digital"."mobile_details" (
    "variant_id" UUID NOT NULL,
    "operator_brand_id" UUID NOT NULL,
    "denomination_minor" BIGINT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,

    CONSTRAINT "pk_mobile_details_id" PRIMARY KEY ("variant_id")
);

-- CreateTable
CREATE TABLE "digital"."prepaid_details" (
    "variant_id" UUID NOT NULL,
    "denomination_minor" BIGINT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "redemption_terms" TEXT,
    "validity_days" INTEGER,

    CONSTRAINT "pk_prepaid_details_id" PRIMARY KEY ("variant_id")
);

-- CreateTable
CREATE TABLE "digital"."delivery_codes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "inventory_item_id" UUID NOT NULL,
    "ciphertext" BYTEA NOT NULL,
    "key_version" TEXT NOT NULL,
    "allocated_order_item_id" UUID,
    "allocated_at" TIMESTAMPTZ(6),
    "redeemed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_delivery_codes_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplace"."listings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "canonical_id" TEXT NOT NULL,
    "seller_id" UUID NOT NULL,
    "product_id" UUID,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "published_at" TIMESTAMPTZ(6),
    "row_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_listings_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplace"."listing_details" (
    "listing_id" UUID NOT NULL,
    "game_id" UUID NOT NULL,
    "rank" TEXT,
    "level" INTEGER,
    "region_code" TEXT,
    "features" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "pk_listing_details_id" PRIMARY KEY ("listing_id")
);

-- CreateTable
CREATE TABLE "marketplace"."listing_images" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "listing_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_listing_images_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplace"."listing_contacts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "listing_id" UUID NOT NULL,
    "channel" TEXT NOT NULL,
    "contact_ciphertext" BYTEA NOT NULL,
    "verified_at" TIMESTAMPTZ(6),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_listing_contacts_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplace"."listing_reports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "listing_id" UUID NOT NULL,
    "reporter_id" UUID NOT NULL,
    "reason_code" TEXT NOT NULL,
    "details" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "resolved_by" UUID,
    "resolved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_listing_reports_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplace"."gear_details" (
    "product_id" UUID NOT NULL,
    "manufacturer_brand_id" UUID,
    "specifications" JSONB NOT NULL DEFAULT '{}',
    "warranty_months" INTEGER,

    CONSTRAINT "pk_gear_details_id" PRIMARY KEY ("product_id")
);

-- CreateTable
CREATE TABLE "marketplace"."affiliate_programs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "network" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'inactive',
    "terms_url" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_affiliate_programs_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplace"."affiliate_offers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "program_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "destination_url" TEXT NOT NULL,
    "commission_rate" DECIMAL(8,5),
    "valid_from" TIMESTAMPTZ(6) NOT NULL,
    "valid_until" TIMESTAMPTZ(6),
    "status" TEXT NOT NULL DEFAULT 'draft',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_affiliate_offers_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplace"."affiliate_clicks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "offer_id" UUID NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "session_hash" BYTEA,
    "referrer_host" TEXT,
    "country_code" CHAR(2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_affiliate_clicks_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplace"."affiliate_conversions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "offer_id" UUID NOT NULL,
    "external_conversion_id" TEXT NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL,
    "commission_minor" BIGINT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "status" TEXT NOT NULL,
    "verified_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_affiliate_conversions_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."activities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "canonical_id" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "author_id" UUID,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "starts_at" TIMESTAMPTZ(6),
    "ends_at" TIMESTAMPTZ(6),
    "published_at" TIMESTAMPTZ(6),
    "body" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_activities_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."activity_assets" (
    "activity_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "usage" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "pk_activity_assets_composite" PRIMARY KEY ("activity_id","asset_id","usage")
);

-- CreateTable
CREATE TABLE "content"."activity_targets" (
    "activity_id" UUID NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" UUID NOT NULL,

    CONSTRAINT "pk_activity_targets_composite" PRIMARY KEY ("activity_id","target_type","target_id")
);

-- CreateTable
CREATE TABLE "content"."activity_placements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "activity_id" UUID NOT NULL,
    "market_id" UUID NOT NULL,
    "placement" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "starts_at" TIMESTAMPTZ(6),
    "ends_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_activity_placements_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."promotions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "discount_type" TEXT NOT NULL,
    "discount_value" DECIMAL(20,8) NOT NULL,
    "currency_code" CHAR(3),
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "max_redemptions" INTEGER,
    "per_user_limit" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_promotions_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."promotion_conditions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "promotion_id" UUID NOT NULL,
    "condition_type" TEXT NOT NULL,
    "condition_value" JSONB NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_promotion_conditions_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."promotion_products" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "promotion_id" UUID NOT NULL,
    "product_id" UUID,
    "variant_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_promotion_products_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."promotion_redemptions" (
    "promotion_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "discount_minor" BIGINT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "redeemed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_promotion_redemptions_composite" PRIMARY KEY ("promotion_id","user_id","order_id")
);

-- CreateTable
CREATE TABLE "commerce"."carts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "market_id" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "currency_code" CHAR(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_carts_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commerce"."cart_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "cart_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "quantity" DECIMAL(20,8) NOT NULL,
    "input_data_redacted" JSONB NOT NULL DEFAULT '{}',
    "sensitive_input_ciphertext" BYTEA,
    "input_schema_version" INTEGER NOT NULL,
    "added_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_cart_items_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commerce"."orders" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "market_id" UUID NOT NULL,
    "order_number" TEXT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "subtotal_minor" BIGINT NOT NULL,
    "discount_minor" BIGINT NOT NULL DEFAULT 0,
    "total_minor" BIGINT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "mode" TEXT NOT NULL DEFAULT 'test',
    "idempotency_key_id" UUID NOT NULL,
    "completed_at" TIMESTAMPTZ(6),
    "row_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_orders_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commerce"."order_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "variant_id" UUID,
    "canonical_id" TEXT NOT NULL,
    "product_name_snapshot" TEXT NOT NULL,
    "variant_name_snapshot" TEXT NOT NULL,
    "quantity" DECIMAL(20,8) NOT NULL,
    "unit_price_minor" BIGINT NOT NULL,
    "discount_minor" BIGINT NOT NULL DEFAULT 0,
    "line_total_minor" BIGINT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "quoted_cost_minor" BIGINT,
    "input_schema_version" INTEGER,
    "input_ciphertext" BYTEA,
    "metadata_redacted" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_order_items_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commerce"."order_status_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "old_status" TEXT,
    "new_status" TEXT NOT NULL,
    "actor_user_id" UUID,
    "reason" TEXT,
    "correlation_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_order_status_history_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commerce"."order_addresses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "address_type" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "phone_e164" TEXT,
    "line1" TEXT NOT NULL,
    "line2" TEXT,
    "city" TEXT NOT NULL,
    "region" TEXT,
    "postal_code" TEXT,
    "country_code" CHAR(2) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_order_addresses_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commerce"."fulfillments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_item_id" UUID NOT NULL,
    "fulfillment_number" SMALLINT NOT NULL,
    "method" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "provider_mapping_id" UUID,
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "failure_code" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_fulfillments_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commerce"."receipts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "receipt_number" TEXT NOT NULL,
    "issued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "currency_code" CHAR(3) NOT NULL,
    "amount_minor" BIGINT NOT NULL,
    "issuer_snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_receipts_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commerce"."favorites" (
    "user_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,

    CONSTRAINT "pk_favorites_composite" PRIMARY KEY ("user_id","product_id")
);

-- CreateTable
CREATE TABLE "finance"."wallets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "ledger_account_id" UUID NOT NULL,
    "ledger_scope" TEXT NOT NULL,
    "balance_minor" BIGINT NOT NULL DEFAULT 0,
    "available_minor" BIGINT NOT NULL DEFAULT 0,
    "row_version" BIGINT NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_wallets_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance"."ledger_accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "account_type" TEXT NOT NULL,
    "owner_user_id" UUID,
    "ledger_scope" TEXT NOT NULL,
    "normal_side" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_ledger_accounts_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance"."ledger_transactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "transaction_number" TEXT NOT NULL,
    "idempotency_key_id" UUID NOT NULL,
    "transaction_type" TEXT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "ledger_scope" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'posted',
    "reference_type" TEXT NOT NULL,
    "reference_id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "reversal_of_id" UUID,
    "posted_at" TIMESTAMPTZ(6),
    "actor_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_ledger_transactions_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance"."ledger_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "transaction_id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "entry_side" TEXT NOT NULL,
    "amount_minor" BIGINT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "line_number" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_ledger_entries_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance"."payment_methods" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "method_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'disabled',
    "currency_code" CHAR(3),
    "configuration_ref" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_payment_methods_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance"."payment_intents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "payment_method_id" UUID NOT NULL,
    "purpose" TEXT NOT NULL,
    "order_id" UUID,
    "amount_minor" BIGINT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "idempotency_key_id" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'created',
    "mode" TEXT NOT NULL DEFAULT 'test',
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "confirmed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_payment_intents_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance"."payment_transactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "payment_intent_id" UUID NOT NULL,
    "payment_method_id" UUID NOT NULL,
    "external_transaction_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "amount_minor" BIGINT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "verified_at" TIMESTAMPTZ(6),
    "ledger_transaction_id" UUID,
    "provider_reference" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_payment_transactions_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance"."refunds" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "payment_transaction_id" UUID,
    "order_id" UUID,
    "amount_minor" BIGINT NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'requested',
    "idempotency_key_id" UUID NOT NULL,
    "ledger_transaction_id" UUID,
    "external_refund_id" TEXT,
    "requested_by" UUID NOT NULL,
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_refunds_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance"."reconciliation_runs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "scope" TEXT NOT NULL,
    "provider_account_id" UUID,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(6),
    "status" TEXT NOT NULL DEFAULT 'running',
    "source_reference" TEXT,
    "summary" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_reconciliation_runs_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance"."reconciliation_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "run_id" UUID NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" UUID,
    "external_reference" TEXT,
    "difference_minor" BIGINT,
    "currency_code" CHAR(3),
    "status" TEXT NOT NULL DEFAULT 'open',
    "resolution_reference" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_reconciliation_items_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."providers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "adapter_key" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'disabled',
    "trust_level" TEXT NOT NULL DEFAULT 'unverified',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_providers_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_id" UUID NOT NULL,
    "account_code" TEXT NOT NULL,
    "environment" TEXT NOT NULL,
    "external_account_id" TEXT,
    "read_enabled" BOOLEAN NOT NULL DEFAULT false,
    "live_order_enabled" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'disabled',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_accounts_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_api_versions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_id" UUID NOT NULL,
    "version_key" TEXT NOT NULL,
    "base_host" TEXT NOT NULL,
    "contract_status" TEXT NOT NULL,
    "verified_at" TIMESTAMPTZ(6),
    "documentation_url" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_api_versions_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_credentials" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_account_id" UUID NOT NULL,
    "secret_ref" TEXT NOT NULL,
    "key_version" TEXT,
    "rotated_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_credentials_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_capabilities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_account_id" UUID NOT NULL,
    "api_version_id" UUID NOT NULL,
    "operation" TEXT NOT NULL,
    "support_state" TEXT NOT NULL,
    "evidence_ref" TEXT,
    "verified_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_capabilities_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_products" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_account_id" UUID NOT NULL,
    "external_product_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "source_payload_redacted" JSONB NOT NULL DEFAULT '{}',
    "source_updated_at" TIMESTAMPTZ(6),
    "sync_state" TEXT NOT NULL DEFAULT 'staged',
    "last_seen_run_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_products_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_variants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_product_id" UUID NOT NULL,
    "external_variant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "availability" TEXT NOT NULL DEFAULT 'unknown',
    "input_contract" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_variants_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_mappings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "internal_variant_id" UUID NOT NULL,
    "provider_variant_id" UUID NOT NULL,
    "verification_state" TEXT NOT NULL,
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "region_match" TEXT NOT NULL,
    "input_match" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_mappings_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_prices" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_variant_id" UUID NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "cost_numeric" DECIMAL(20,8) NOT NULL,
    "pricing_basis" TEXT NOT NULL,
    "observed_at" TIMESTAMPTZ(6) NOT NULL,
    "fresh_until" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_prices_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_price_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_variant_id" UUID NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "cost_numeric" DECIMAL(20,8) NOT NULL,
    "pricing_basis" TEXT NOT NULL,
    "observed_at" TIMESTAMPTZ(6) NOT NULL,
    "sync_run_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_price_history_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_routing_rules" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_mapping_id" UUID NOT NULL,
    "priority" INTEGER NOT NULL,
    "policy" TEXT NOT NULL,
    "fallback_allowed" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_routing_rules_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_spending_limits" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_account_id" UUID NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "period" TEXT NOT NULL,
    "limit_minor" BIGINT NOT NULL,
    "effective_from" TIMESTAMPTZ(6) NOT NULL,
    "effective_until" TIMESTAMPTZ(6),
    "approved_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_spending_limits_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_orders" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "fulfillment_id" UUID NOT NULL,
    "provider_account_id" UUID NOT NULL,
    "api_version_id" UUID NOT NULL,
    "client_reference" TEXT NOT NULL,
    "external_order_id" TEXT,
    "cost_minor" BIGINT,
    "currency_code" CHAR(3) NOT NULL,
    "raw_status" TEXT,
    "normalized_status" TEXT NOT NULL,
    "request_snapshot_redacted" JSONB NOT NULL DEFAULT '{}',
    "response_snapshot_redacted" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_orders_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_order_attempts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_order_id" UUID NOT NULL,
    "attempt_number" SMALLINT NOT NULL,
    "started_at" TIMESTAMPTZ(6) NOT NULL,
    "finished_at" TIMESTAMPTZ(6),
    "outcome" TEXT NOT NULL,
    "correlation_id" UUID NOT NULL,
    "error_code" TEXT,
    "error_redacted" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_order_attempts_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_order_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_order_id" UUID NOT NULL,
    "source_event_id" TEXT,
    "raw_status" TEXT,
    "normalized_status" TEXT NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "payload_digest" BYTEA,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_order_events_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_balance_snapshots" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_account_id" UUID NOT NULL,
    "currency_code" CHAR(3) NOT NULL,
    "balance_numeric" DECIMAL(20,8) NOT NULL,
    "observed_at" TIMESTAMPTZ(6) NOT NULL,
    "source_run_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_balance_snapshots_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_sync_runs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_account_id" UUID NOT NULL,
    "sync_type" TEXT NOT NULL,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(6),
    "status" TEXT NOT NULL DEFAULT 'running',
    "complete_snapshot" BOOLEAN NOT NULL DEFAULT false,
    "items_seen" INTEGER NOT NULL DEFAULT 0,
    "error_code" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_sync_runs_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_sync_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "sync_run_id" UUID NOT NULL,
    "external_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "outcome" TEXT NOT NULL,
    "error_code" TEXT,
    "record_digest" BYTEA,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_sync_items_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration"."provider_health" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_account_id" UUID NOT NULL,
    "state" TEXT NOT NULL,
    "last_success_at" TIMESTAMPTZ(6),
    "latency_ms" INTEGER,
    "error_code" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_provider_health_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support"."tickets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "category_id" UUID,
    "order_id" UUID,
    "subject" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "assignee_id" UUID,
    "closed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_tickets_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support"."ticket_messages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ticket_id" UUID NOT NULL,
    "author_id" UUID,
    "author_type" TEXT NOT NULL,
    "visibility" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "edited_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_ticket_messages_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support"."ticket_attachments" (
    "message_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,

    CONSTRAINT "pk_ticket_attachments_composite" PRIMARY KEY ("message_id","asset_id")
);

-- CreateTable
CREATE TABLE "support"."reviews" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "order_item_id" UUID NOT NULL,
    "rating" SMALLINT NOT NULL,
    "body" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "moderated_by" UUID,
    "moderated_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_reviews_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support"."review_images" (
    "review_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "pk_review_images_composite" PRIMARY KEY ("review_id","asset_id")
);

-- CreateTable
CREATE TABLE "notification"."notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "notification_type" TEXT NOT NULL,
    "content_ref_type" TEXT,
    "content_ref_id" UUID,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "read_at" TIMESTAMPTZ(6),
    "created_by_event_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_notifications_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification"."templates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "template_key" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "subject" TEXT,
    "body_template" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_templates_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification"."deliveries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "notification_id" UUID NOT NULL,
    "channel" TEXT NOT NULL,
    "attempt_number" SMALLINT NOT NULL,
    "status" TEXT NOT NULL,
    "provider_ref" TEXT,
    "attempted_at" TIMESTAMPTZ(6) NOT NULL,
    "delivered_at" TIMESTAMPTZ(6),
    "error_code" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_deliveries_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification"."preferences" (
    "user_id" UUID NOT NULL,
    "channel" TEXT NOT NULL,
    "notification_type" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "pk_preferences_composite" PRIMARY KEY ("user_id","channel","notification_type")
);

-- CreateTable
CREATE TABLE "audit"."events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_user_id" UUID,
    "actor_type" TEXT NOT NULL,
    "role_snapshot" JSONB NOT NULL DEFAULT '[]',
    "action" TEXT NOT NULL,
    "entity_schema" TEXT,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "outcome" TEXT NOT NULL,
    "reason" TEXT,
    "request_id" UUID,
    "correlation_id" UUID,
    "ip_hash" BYTEA,
    "user_agent_redacted" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_events_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit"."event_changes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_id" UUID NOT NULL,
    "field_name" TEXT NOT NULL,
    "before_redacted" JSONB,
    "after_redacted" JSONB,
    "redaction_class" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_event_changes_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit"."activity_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "event_type" TEXT NOT NULL,
    "entity_type" TEXT,
    "entity_id" UUID,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata_minimized" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_activity_events_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit"."security_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID,
    "event_type" TEXT NOT NULL,
    "outcome" TEXT NOT NULL,
    "ip_hash" BYTEA,
    "request_id" UUID,
    "details_redacted" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_security_events_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit"."export_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_user_id" UUID NOT NULL,
    "scope" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "row_count" BIGINT,
    "outcome" TEXT NOT NULL,
    "artifact_ref" TEXT,
    "request_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_export_events_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system"."settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "value_type" TEXT NOT NULL,
    "description" TEXT,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_settings_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system"."feature_flags" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "environment" TEXT NOT NULL,
    "rollout_percent" SMALLINT NOT NULL DEFAULT 0,
    "config" JSONB NOT NULL DEFAULT '{}',
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_feature_flags_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system"."approval_policies" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "operation" TEXT NOT NULL,
    "threshold_minor" BIGINT,
    "currency_code" CHAR(3),
    "required_approvals" SMALLINT NOT NULL DEFAULT 1,
    "owner_only" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_approval_policies_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system"."approval_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "operation" TEXT NOT NULL,
    "requested_by" UUID NOT NULL,
    "payload_digest" BYTEA NOT NULL,
    "payload_redacted" JSONB NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "executed_at" TIMESTAMPTZ(6),
    "result_ref" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_approval_requests_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system"."approval_decisions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "approval_request_id" UUID NOT NULL,
    "approver_id" UUID NOT NULL,
    "step" SMALLINT NOT NULL,
    "decision" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_approval_decisions_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system"."outbox_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_key" TEXT NOT NULL,
    "aggregate_type" TEXT NOT NULL,
    "aggregate_id" UUID NOT NULL,
    "event_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "available_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "dispatched_at" TIMESTAMPTZ(6),
    "last_error_redacted" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_outbox_events_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system"."inbox_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider_account_id" UUID,
    "source" TEXT NOT NULL,
    "source_event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "payload_digest" BYTEA NOT NULL,
    "signature_verified_at" TIMESTAMPTZ(6),
    "received_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(6),
    "processing_status" TEXT NOT NULL DEFAULT 'received',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_inbox_events_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system"."idempotency_keys" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "principal_type" TEXT NOT NULL,
    "principal_id" UUID NOT NULL,
    "operation" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "request_digest" BYTEA NOT NULL,
    "result_type" TEXT,
    "result_id" UUID,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_idempotency_keys_id" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system"."scheduled_jobs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "job_key" TEXT NOT NULL,
    "job_type" TEXT NOT NULL,
    "schedule" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "next_run_at" TIMESTAMPTZ(6),
    "last_run_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_scheduled_jobs_id" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ix_brands_1" ON "master"."brands"("parent_brand_id");

-- CreateIndex
CREATE INDEX "ix_brands_2" ON "master"."brands"("logo_asset_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_brands_1" ON "master"."brands"("code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_brand_types_1" ON "master"."brand_types"("code");

-- CreateIndex
CREATE INDEX "ix_brand_type_links_1" ON "master"."brand_type_links"("brand_type_id", "brand_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_category_types_1" ON "master"."category_types"("code");

-- CreateIndex
CREATE INDEX "ix_categories_1" ON "master"."categories"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_categories_1" ON "master"."categories"("category_type_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_categories_2" ON "master"."categories"("category_type_id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "uq_countries_1" ON "master"."countries"("code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_currencies_1" ON "master"."currencies"("code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_languages_1" ON "master"."languages"("locale");

-- CreateIndex
CREATE UNIQUE INDEX "uq_units_1" ON "master"."units"("code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tags_1" ON "master"."tags"("tag_type", "slug");

-- CreateIndex
CREATE INDEX "ix_assets_1" ON "media"."assets"("uploader_id", "created_at");

-- CreateIndex
CREATE INDEX "ix_assets_2" ON "media"."assets"("scan_status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_assets_1" ON "media"."assets"("bucket", "storage_key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_assets_2" ON "media"."assets"("sha256", "bucket");

-- CreateIndex
CREATE UNIQUE INDEX "uq_asset_variants_1" ON "media"."asset_variants"("asset_id", "variant_key");

-- CreateIndex
CREATE INDEX "ix_users_1" ON "identity"."users"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_users_1" ON "identity"."users"("email_normalized");

-- CreateIndex
CREATE UNIQUE INDEX "uq_users_2" ON "identity"."users"("username_normalized");

-- CreateIndex
CREATE INDEX "ix_user_profiles_1" ON "identity"."user_profiles"("avatar_asset_id");

-- CreateIndex
CREATE INDEX "ix_user_profiles_2" ON "identity"."user_profiles"("country_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_user_profiles_1" ON "identity"."user_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_user_credentials_1" ON "identity"."user_credentials"("user_id");

-- CreateIndex
CREATE INDEX "ix_user_sessions_1" ON "identity"."user_sessions"("user_id", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_user_sessions_1" ON "identity"."user_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "ix_user_addresses_1" ON "identity"."user_addresses"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "ix_user_addresses_2" ON "identity"."user_addresses"("country_code");

-- CreateIndex
CREATE INDEX "ix_user_preferences_1" ON "identity"."user_preferences"("locale");

-- CreateIndex
CREATE UNIQUE INDEX "uq_user_preferences_1" ON "identity"."user_preferences"("user_id");

-- CreateIndex
CREATE INDEX "ix_verification_challenges_1" ON "identity"."verification_challenges"("user_id", "challenge_type", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_verification_challenges_1" ON "identity"."verification_challenges"("token_hash");

-- CreateIndex
CREATE INDEX "ix_mfa_methods_1" ON "identity"."mfa_methods"("user_id", "enabled_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_mfa_methods_1" ON "identity"."mfa_methods"("credential_id");

-- CreateIndex
CREATE INDEX "ix_mfa_recovery_codes_1" ON "identity"."mfa_recovery_codes"("user_id", "consumed_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_mfa_recovery_codes_1" ON "identity"."mfa_recovery_codes"("user_id", "code_hash");

-- CreateIndex
CREATE INDEX "ix_user_status_history_1" ON "identity"."user_status_history"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_user_status_history_2" ON "identity"."user_status_history"("actor_user_id");

-- CreateIndex
CREATE INDEX "ix_user_consents_1" ON "identity"."user_consents"("user_id", "purpose", "recorded_at" DESC);

-- CreateIndex
CREATE INDEX "ix_user_deletion_requests_1" ON "identity"."user_deletion_requests"("status", "due_at");

-- CreateIndex
CREATE INDEX "ix_user_deletion_requests_2" ON "identity"."user_deletion_requests"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_roles_1" ON "access"."roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_permissions_1" ON "access"."permissions"("key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_permissions_2" ON "access"."permissions"("resource", "operation");

-- CreateIndex
CREATE INDEX "ix_user_roles_1" ON "access"."user_roles"("user_id", "revoked_at", "valid_until");

-- CreateIndex
CREATE INDEX "ix_user_roles_2" ON "access"."user_roles"("role_id", "user_id");

-- CreateIndex
CREATE INDEX "ix_user_roles_3" ON "access"."user_roles"("granted_by");

-- CreateIndex
CREATE UNIQUE INDEX "uq_user_roles_1" ON "access"."user_roles"("user_id", "role_id", "valid_from");

-- CreateIndex
CREATE INDEX "ix_role_permissions_1" ON "access"."role_permissions"("permission_id", "role_id");

-- CreateIndex
CREATE INDEX "ix_role_permissions_2" ON "access"."role_permissions"("granted_by");

-- CreateIndex
CREATE INDEX "ix_invitations_1" ON "access"."invitations"("email_normalized", "expires_at");

-- CreateIndex
CREATE INDEX "ix_invitations_2" ON "access"."invitations"("role_id");

-- CreateIndex
CREATE INDEX "ix_invitations_3" ON "access"."invitations"("invited_by");

-- CreateIndex
CREATE UNIQUE INDEX "uq_invitations_1" ON "access"."invitations"("token_hash");

-- CreateIndex
CREATE INDEX "ix_markets_1" ON "catalog"."markets"("locale");

-- CreateIndex
CREATE INDEX "ix_markets_2" ON "catalog"."markets"("currency_code");

-- CreateIndex
CREATE INDEX "ix_markets_3" ON "catalog"."markets"("country_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_markets_1" ON "catalog"."markets"("code");

-- CreateIndex
CREATE INDEX "ix_products_1" ON "catalog"."products"("market_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "ix_products_2" ON "catalog"."products"("brand_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_products_1" ON "catalog"."products"("canonical_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_products_2" ON "catalog"."products"("market_id", "slug");

-- CreateIndex
CREATE INDEX "ix_product_variants_1" ON "catalog"."product_variants"("product_id", "status", "sort_order");

-- CreateIndex
CREATE INDEX "ix_product_variants_2" ON "catalog"."product_variants"("unit_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_product_variants_1" ON "catalog"."product_variants"("sku");

-- CreateIndex
CREATE INDEX "ix_product_categories_1" ON "catalog"."product_categories"("category_id", "product_id");

-- CreateIndex
CREATE INDEX "ix_product_images_1" ON "catalog"."product_images"("product_id", "sort_order");

-- CreateIndex
CREATE INDEX "ix_product_images_2" ON "catalog"."product_images"("asset_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_product_images_1" ON "catalog"."product_images"("product_id", "asset_id");

-- CreateIndex
CREATE INDEX "ix_product_tags_1" ON "catalog"."product_tags"("tag_id", "product_id");

-- CreateIndex
CREATE INDEX "ix_prices_1" ON "catalog"."prices"("variant_id", "currency_code", "effective_from" DESC);

-- CreateIndex
CREATE INDEX "ix_prices_2" ON "catalog"."prices"("currency_code");

-- CreateIndex
CREATE INDEX "ix_price_history_1" ON "catalog"."price_history"("variant_id", "effective_at" DESC);

-- CreateIndex
CREATE INDEX "ix_price_history_2" ON "catalog"."price_history"("currency_code");

-- CreateIndex
CREATE INDEX "ix_price_history_3" ON "catalog"."price_history"("actor_user_id");

-- CreateIndex
CREATE INDEX "ix_pricing_rules_1" ON "catalog"."pricing_rules"("active", "priority", "market_id", "product_id", "variant_id");

-- CreateIndex
CREATE INDEX "ix_pricing_rules_2" ON "catalog"."pricing_rules"("market_id");

-- CreateIndex
CREATE INDEX "ix_pricing_rules_3" ON "catalog"."pricing_rules"("product_id");

-- CreateIndex
CREATE INDEX "ix_pricing_rules_4" ON "catalog"."pricing_rules"("variant_id");

-- CreateIndex
CREATE INDEX "ix_pricing_rules_5" ON "catalog"."pricing_rules"("currency_code");

-- CreateIndex
CREATE INDEX "ix_input_schemas_1" ON "catalog"."input_schemas"("variant_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_input_schemas_1" ON "catalog"."input_schemas"("variant_id", "version");

-- CreateIndex
CREATE INDEX "ix_input_schema_fields_1" ON "catalog"."input_schema_fields"("input_schema_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "uq_input_schema_fields_1" ON "catalog"."input_schema_fields"("input_schema_id", "field_key");

-- CreateIndex
CREATE INDEX "ix_inventory_items_1" ON "catalog"."inventory_items"("variant_id", "state", "expires_at");

-- CreateIndex
CREATE INDEX "ix_inventory_items_2" ON "catalog"."inventory_items"("asset_id");

-- CreateIndex
CREATE INDEX "ix_inventory_movements_1" ON "catalog"."inventory_movements"("inventory_item_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_inventory_movements_2" ON "catalog"."inventory_movements"("order_item_id");

-- CreateIndex
CREATE INDEX "ix_inventory_movements_3" ON "catalog"."inventory_movements"("actor_user_id");

-- CreateIndex
CREATE INDEX "ix_game_details_1" ON "game"."game_details"("publisher_brand_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_game_details_1" ON "game"."game_details"("game_code");

-- CreateIndex
CREATE INDEX "ix_game_servers_1" ON "game"."game_servers"("game_id", "active");

-- CreateIndex
CREATE UNIQUE INDEX "uq_game_servers_1" ON "game"."game_servers"("game_id", "region_code", "server_code");

-- CreateIndex
CREATE INDEX "ix_variant_details_1" ON "game"."variant_details"("game_id");

-- CreateIndex
CREATE INDEX "ix_service_details_1" ON "social"."service_details"("platform_brand_id", "compliance_review");

-- CreateIndex
CREATE INDEX "ix_membership_details_1" ON "digital"."membership_details"("membership_brand_id");

-- CreateIndex
CREATE INDEX "ix_mobile_details_1" ON "digital"."mobile_details"("operator_brand_id");

-- CreateIndex
CREATE INDEX "ix_mobile_details_2" ON "digital"."mobile_details"("currency_code");

-- CreateIndex
CREATE INDEX "ix_prepaid_details_1" ON "digital"."prepaid_details"("currency_code");

-- CreateIndex
CREATE INDEX "ix_delivery_codes_1" ON "digital"."delivery_codes"("allocated_order_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_delivery_codes_1" ON "digital"."delivery_codes"("inventory_item_id");

-- CreateIndex
CREATE INDEX "ix_listings_1" ON "marketplace"."listings"("seller_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "ix_listings_2" ON "marketplace"."listings"("status", "published_at" DESC);

-- CreateIndex
CREATE INDEX "ix_listings_3" ON "marketplace"."listings"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_listings_1" ON "marketplace"."listings"("canonical_id");

-- CreateIndex
CREATE INDEX "ix_listing_details_1" ON "marketplace"."listing_details"("game_id");

-- CreateIndex
CREATE INDEX "ix_listing_images_1" ON "marketplace"."listing_images"("listing_id", "sort_order");

-- CreateIndex
CREATE INDEX "ix_listing_images_2" ON "marketplace"."listing_images"("asset_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_listing_images_1" ON "marketplace"."listing_images"("listing_id", "asset_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_listing_contacts_1" ON "marketplace"."listing_contacts"("listing_id", "channel");

-- CreateIndex
CREATE INDEX "ix_listing_reports_1" ON "marketplace"."listing_reports"("status", "created_at");

-- CreateIndex
CREATE INDEX "ix_listing_reports_2" ON "marketplace"."listing_reports"("listing_id");

-- CreateIndex
CREATE INDEX "ix_listing_reports_3" ON "marketplace"."listing_reports"("reporter_id");

-- CreateIndex
CREATE INDEX "ix_listing_reports_4" ON "marketplace"."listing_reports"("resolved_by");

-- CreateIndex
CREATE INDEX "ix_gear_details_1" ON "marketplace"."gear_details"("manufacturer_brand_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_affiliate_programs_1" ON "marketplace"."affiliate_programs"("code");

-- CreateIndex
CREATE INDEX "ix_affiliate_offers_1" ON "marketplace"."affiliate_offers"("program_id", "status", "valid_from");

-- CreateIndex
CREATE INDEX "ix_affiliate_offers_2" ON "marketplace"."affiliate_offers"("product_id");

-- CreateIndex
CREATE INDEX "ix_affiliate_clicks_1" ON "marketplace"."affiliate_clicks"("offer_id", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "ix_affiliate_clicks_2" ON "marketplace"."affiliate_clicks"("country_code");

-- CreateIndex
CREATE INDEX "ix_affiliate_conversions_1" ON "marketplace"."affiliate_conversions"("status", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "ix_affiliate_conversions_2" ON "marketplace"."affiliate_conversions"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_affiliate_conversions_1" ON "marketplace"."affiliate_conversions"("offer_id", "external_conversion_id");

-- CreateIndex
CREATE INDEX "ix_activities_1" ON "content"."activities"("status", "published_at" DESC);

-- CreateIndex
CREATE INDEX "ix_activities_2" ON "content"."activities"("content_type", "starts_at");

-- CreateIndex
CREATE INDEX "ix_activities_3" ON "content"."activities"("author_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_activities_1" ON "content"."activities"("canonical_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_activities_2" ON "content"."activities"("content_type", "slug");

-- CreateIndex
CREATE INDEX "ix_activity_assets_1" ON "content"."activity_assets"("asset_id");

-- CreateIndex
CREATE INDEX "ix_activity_targets_1" ON "content"."activity_targets"("target_type", "target_id");

-- CreateIndex
CREATE INDEX "ix_activity_placements_1" ON "content"."activity_placements"("market_id", "placement", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "uq_activity_placements_1" ON "content"."activity_placements"("activity_id", "market_id", "placement");

-- CreateIndex
CREATE INDEX "ix_promotions_1" ON "content"."promotions"("status", "starts_at", "ends_at");

-- CreateIndex
CREATE INDEX "ix_promotions_2" ON "content"."promotions"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_promotions_1" ON "content"."promotions"("code");

-- CreateIndex
CREATE INDEX "ix_promotion_conditions_1" ON "content"."promotion_conditions"("promotion_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_promotion_conditions_1" ON "content"."promotion_conditions"("promotion_id", "sort_order");

-- CreateIndex
CREATE INDEX "ix_promotion_products_1" ON "content"."promotion_products"("product_id");

-- CreateIndex
CREATE INDEX "ix_promotion_products_2" ON "content"."promotion_products"("variant_id");

-- CreateIndex
CREATE INDEX "ix_promotion_products_3" ON "content"."promotion_products"("promotion_id");

-- CreateIndex
CREATE INDEX "ix_promotion_redemptions_1" ON "content"."promotion_redemptions"("user_id", "redeemed_at" DESC);

-- CreateIndex
CREATE INDEX "ix_promotion_redemptions_2" ON "content"."promotion_redemptions"("order_id");

-- CreateIndex
CREATE INDEX "ix_promotion_redemptions_3" ON "content"."promotion_redemptions"("currency_code");

-- CreateIndex
CREATE INDEX "ix_carts_1" ON "commerce"."carts"("user_id", "status");

-- CreateIndex
CREATE INDEX "ix_carts_2" ON "commerce"."carts"("market_id");

-- CreateIndex
CREATE INDEX "ix_carts_3" ON "commerce"."carts"("currency_code");

-- CreateIndex
CREATE INDEX "ix_cart_items_1" ON "commerce"."cart_items"("cart_id", "added_at");

-- CreateIndex
CREATE INDEX "ix_cart_items_2" ON "commerce"."cart_items"("variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_cart_items_1" ON "commerce"."cart_items"("cart_id", "variant_id");

-- CreateIndex
CREATE INDEX "ix_orders_1" ON "commerce"."orders"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_orders_2" ON "commerce"."orders"("status", "created_at");

-- CreateIndex
CREATE INDEX "ix_orders_3" ON "commerce"."orders"("market_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_orders_4" ON "commerce"."orders"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_orders_1" ON "commerce"."orders"("order_number");

-- CreateIndex
CREATE UNIQUE INDEX "uq_orders_2" ON "commerce"."orders"("idempotency_key_id");

-- CreateIndex
CREATE INDEX "ix_order_items_1" ON "commerce"."order_items"("order_id", "id");

-- CreateIndex
CREATE INDEX "ix_order_items_2" ON "commerce"."order_items"("variant_id");

-- CreateIndex
CREATE INDEX "ix_order_items_3" ON "commerce"."order_items"("currency_code");

-- CreateIndex
CREATE INDEX "ix_order_status_history_1" ON "commerce"."order_status_history"("order_id", "created_at");

-- CreateIndex
CREATE INDEX "ix_order_status_history_2" ON "commerce"."order_status_history"("actor_user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_order_addresses_1" ON "commerce"."order_addresses"("country_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_order_addresses_1" ON "commerce"."order_addresses"("order_id", "address_type");

-- CreateIndex
CREATE INDEX "ix_fulfillments_1" ON "commerce"."fulfillments"("status", "created_at");

-- CreateIndex
CREATE INDEX "ix_fulfillments_2" ON "commerce"."fulfillments"("provider_mapping_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_fulfillments_1" ON "commerce"."fulfillments"("order_item_id", "fulfillment_number");

-- CreateIndex
CREATE INDEX "ix_receipts_1" ON "commerce"."receipts"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_receipts_1" ON "commerce"."receipts"("receipt_number");

-- CreateIndex
CREATE UNIQUE INDEX "uq_receipts_2" ON "commerce"."receipts"("order_id");

-- CreateIndex
CREATE INDEX "ix_favorites_1" ON "commerce"."favorites"("product_id", "user_id");

-- CreateIndex
CREATE INDEX "ix_wallets_1" ON "finance"."wallets"("status", "user_id");

-- CreateIndex
CREATE INDEX "ix_wallets_2" ON "finance"."wallets"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_wallets_1" ON "finance"."wallets"("user_id", "currency_code", "ledger_scope");

-- CreateIndex
CREATE UNIQUE INDEX "uq_wallets_2" ON "finance"."wallets"("ledger_account_id");

-- CreateIndex
CREATE INDEX "ix_ledger_accounts_1" ON "finance"."ledger_accounts"("owner_user_id", "currency_code");

-- CreateIndex
CREATE INDEX "ix_ledger_accounts_2" ON "finance"."ledger_accounts"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ledger_accounts_1" ON "finance"."ledger_accounts"("code", "currency_code", "ledger_scope");

-- CreateIndex
CREATE INDEX "ix_ledger_transactions_1" ON "finance"."ledger_transactions"("reference_type", "reference_id");

-- CreateIndex
CREATE INDEX "ix_ledger_transactions_2" ON "finance"."ledger_transactions"("posted_at" DESC);

-- CreateIndex
CREATE INDEX "ix_ledger_transactions_3" ON "finance"."ledger_transactions"("currency_code");

-- CreateIndex
CREATE INDEX "ix_ledger_transactions_4" ON "finance"."ledger_transactions"("actor_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ledger_transactions_1" ON "finance"."ledger_transactions"("transaction_number");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ledger_transactions_2" ON "finance"."ledger_transactions"("idempotency_key_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ledger_transactions_3" ON "finance"."ledger_transactions"("reversal_of_id");

-- CreateIndex
CREATE INDEX "ix_ledger_entries_1" ON "finance"."ledger_entries"("account_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_ledger_entries_2" ON "finance"."ledger_entries"("transaction_id");

-- CreateIndex
CREATE INDEX "ix_ledger_entries_3" ON "finance"."ledger_entries"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ledger_entries_1" ON "finance"."ledger_entries"("transaction_id", "line_number");

-- CreateIndex
CREATE INDEX "ix_payment_methods_1" ON "finance"."payment_methods"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_payment_methods_1" ON "finance"."payment_methods"("code");

-- CreateIndex
CREATE INDEX "ix_payment_intents_1" ON "finance"."payment_intents"("status", "expires_at");

-- CreateIndex
CREATE INDEX "ix_payment_intents_2" ON "finance"."payment_intents"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_payment_intents_3" ON "finance"."payment_intents"("payment_method_id");

-- CreateIndex
CREATE INDEX "ix_payment_intents_4" ON "finance"."payment_intents"("order_id");

-- CreateIndex
CREATE INDEX "ix_payment_intents_5" ON "finance"."payment_intents"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_payment_intents_1" ON "finance"."payment_intents"("idempotency_key_id");

-- CreateIndex
CREATE INDEX "ix_payment_transactions_1" ON "finance"."payment_transactions"("payment_intent_id", "created_at");

-- CreateIndex
CREATE INDEX "ix_payment_transactions_2" ON "finance"."payment_transactions"("status", "created_at");

-- CreateIndex
CREATE INDEX "ix_payment_transactions_3" ON "finance"."payment_transactions"("currency_code");

-- CreateIndex
CREATE INDEX "ix_payment_transactions_4" ON "finance"."payment_transactions"("ledger_transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_payment_transactions_1" ON "finance"."payment_transactions"("payment_method_id", "external_transaction_id");

-- CreateIndex
CREATE INDEX "ix_refunds_1" ON "finance"."refunds"("status", "created_at");

-- CreateIndex
CREATE INDEX "ix_refunds_2" ON "finance"."refunds"("order_id");

-- CreateIndex
CREATE INDEX "ix_refunds_3" ON "finance"."refunds"("currency_code");

-- CreateIndex
CREATE INDEX "ix_refunds_4" ON "finance"."refunds"("ledger_transaction_id");

-- CreateIndex
CREATE INDEX "ix_refunds_5" ON "finance"."refunds"("requested_by");

-- CreateIndex
CREATE UNIQUE INDEX "uq_refunds_1" ON "finance"."refunds"("idempotency_key_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_refunds_2" ON "finance"."refunds"("payment_transaction_id", "external_refund_id");

-- CreateIndex
CREATE INDEX "ix_reconciliation_runs_1" ON "finance"."reconciliation_runs"("scope", "started_at" DESC);

-- CreateIndex
CREATE INDEX "ix_reconciliation_runs_2" ON "finance"."reconciliation_runs"("status", "started_at" DESC);

-- CreateIndex
CREATE INDEX "ix_reconciliation_runs_3" ON "finance"."reconciliation_runs"("provider_account_id");

-- CreateIndex
CREATE INDEX "ix_reconciliation_items_1" ON "finance"."reconciliation_items"("run_id", "status");

-- CreateIndex
CREATE INDEX "ix_reconciliation_items_2" ON "finance"."reconciliation_items"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "ix_reconciliation_items_3" ON "finance"."reconciliation_items"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_providers_1" ON "integration"."providers"("code");

-- CreateIndex
CREATE INDEX "ix_provider_accounts_1" ON "integration"."provider_accounts"("provider_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_accounts_1" ON "integration"."provider_accounts"("provider_id", "environment", "account_code");

-- CreateIndex
CREATE INDEX "ix_provider_api_versions_1" ON "integration"."provider_api_versions"("provider_id", "contract_status");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_api_versions_1" ON "integration"."provider_api_versions"("provider_id", "version_key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_credentials_1" ON "integration"."provider_credentials"("provider_account_id", "secret_ref");

-- CreateIndex
CREATE INDEX "ix_provider_capabilities_1" ON "integration"."provider_capabilities"("operation", "support_state");

-- CreateIndex
CREATE INDEX "ix_provider_capabilities_2" ON "integration"."provider_capabilities"("api_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_capabilities_1" ON "integration"."provider_capabilities"("provider_account_id", "api_version_id", "operation");

-- CreateIndex
CREATE INDEX "ix_provider_products_1" ON "integration"."provider_products"("provider_account_id", "sync_state");

-- CreateIndex
CREATE INDEX "ix_provider_products_2" ON "integration"."provider_products"("last_seen_run_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_products_1" ON "integration"."provider_products"("provider_account_id", "external_product_id");

-- CreateIndex
CREATE INDEX "ix_provider_variants_1" ON "integration"."provider_variants"("provider_product_id", "availability");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_variants_1" ON "integration"."provider_variants"("provider_product_id", "external_variant_id");

-- CreateIndex
CREATE INDEX "ix_provider_mappings_2" ON "integration"."provider_mappings"("provider_variant_id");

-- CreateIndex
CREATE INDEX "ix_provider_mappings_3" ON "integration"."provider_mappings"("reviewed_by");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_mappings_1" ON "integration"."provider_mappings"("internal_variant_id", "provider_variant_id");

-- CreateIndex
CREATE INDEX "ix_provider_prices_1" ON "integration"."provider_prices"("provider_variant_id", "observed_at" DESC);

-- CreateIndex
CREATE INDEX "ix_provider_prices_2" ON "integration"."provider_prices"("currency_code");

-- CreateIndex
CREATE INDEX "ix_provider_price_history_1" ON "integration"."provider_price_history"("provider_variant_id", "observed_at" DESC);

-- CreateIndex
CREATE INDEX "ix_provider_price_history_2" ON "integration"."provider_price_history"("currency_code");

-- CreateIndex
CREATE INDEX "ix_provider_price_history_3" ON "integration"."provider_price_history"("sync_run_id");

-- CreateIndex
CREATE INDEX "ix_provider_routing_rules_1" ON "integration"."provider_routing_rules"("active", "priority");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_routing_rules_1" ON "integration"."provider_routing_rules"("provider_mapping_id", "priority");

-- CreateIndex
CREATE INDEX "ix_provider_spending_limits_1" ON "integration"."provider_spending_limits"("provider_account_id", "effective_from" DESC);

-- CreateIndex
CREATE INDEX "ix_provider_spending_limits_2" ON "integration"."provider_spending_limits"("currency_code");

-- CreateIndex
CREATE INDEX "ix_provider_spending_limits_3" ON "integration"."provider_spending_limits"("approved_by");

-- CreateIndex
CREATE INDEX "ix_provider_orders_1" ON "integration"."provider_orders"("normalized_status", "created_at");

-- CreateIndex
CREATE INDEX "ix_provider_orders_2" ON "integration"."provider_orders"("fulfillment_id");

-- CreateIndex
CREATE INDEX "ix_provider_orders_3" ON "integration"."provider_orders"("api_version_id");

-- CreateIndex
CREATE INDEX "ix_provider_orders_4" ON "integration"."provider_orders"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_orders_1" ON "integration"."provider_orders"("provider_account_id", "client_reference");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_orders_2" ON "integration"."provider_orders"("provider_account_id", "external_order_id");

-- CreateIndex
CREATE INDEX "ix_provider_order_attempts_1" ON "integration"."provider_order_attempts"("correlation_id");

-- CreateIndex
CREATE INDEX "ix_provider_order_attempts_2" ON "integration"."provider_order_attempts"("provider_order_id", "attempt_number");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_order_attempts_1" ON "integration"."provider_order_attempts"("provider_order_id", "attempt_number");

-- CreateIndex
CREATE INDEX "ix_provider_order_events_1" ON "integration"."provider_order_events"("provider_order_id", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "ix_provider_balance_snapshots_1" ON "integration"."provider_balance_snapshots"("provider_account_id", "currency_code", "observed_at" DESC);

-- CreateIndex
CREATE INDEX "ix_provider_balance_snapshots_2" ON "integration"."provider_balance_snapshots"("currency_code");

-- CreateIndex
CREATE INDEX "ix_provider_balance_snapshots_3" ON "integration"."provider_balance_snapshots"("source_run_id");

-- CreateIndex
CREATE INDEX "ix_provider_sync_runs_1" ON "integration"."provider_sync_runs"("provider_account_id", "started_at" DESC);

-- CreateIndex
CREATE INDEX "ix_provider_sync_runs_2" ON "integration"."provider_sync_runs"("status", "started_at");

-- CreateIndex
CREATE INDEX "ix_provider_sync_items_1" ON "integration"."provider_sync_items"("sync_run_id", "outcome");

-- CreateIndex
CREATE UNIQUE INDEX "uq_provider_sync_items_1" ON "integration"."provider_sync_items"("sync_run_id", "entity_type", "external_id");

-- CreateIndex
CREATE INDEX "ix_provider_health_1" ON "integration"."provider_health"("provider_account_id", "updated_at" DESC);

-- CreateIndex
CREATE INDEX "ix_tickets_1" ON "support"."tickets"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_tickets_2" ON "support"."tickets"("assignee_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "ix_tickets_3" ON "support"."tickets"("category_id");

-- CreateIndex
CREATE INDEX "ix_tickets_4" ON "support"."tickets"("order_id");

-- CreateIndex
CREATE INDEX "ix_ticket_messages_1" ON "support"."ticket_messages"("ticket_id", "created_at");

-- CreateIndex
CREATE INDEX "ix_ticket_messages_2" ON "support"."ticket_messages"("author_id");

-- CreateIndex
CREATE INDEX "ix_ticket_attachments_1" ON "support"."ticket_attachments"("asset_id");

-- CreateIndex
CREATE INDEX "ix_reviews_1" ON "support"."reviews"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_reviews_2" ON "support"."reviews"("order_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_reviews_1" ON "support"."reviews"("user_id", "order_item_id");

-- CreateIndex
CREATE INDEX "ix_review_images_1" ON "support"."review_images"("review_id", "sort_order");

-- CreateIndex
CREATE INDEX "ix_review_images_2" ON "support"."review_images"("asset_id");

-- CreateIndex
CREATE INDEX "ix_notifications_1" ON "notification"."notifications"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_notifications_3" ON "notification"."notifications"("created_by_event_id");

-- CreateIndex
CREATE INDEX "ix_templates_1" ON "notification"."templates"("template_key", "status");

-- CreateIndex
CREATE INDEX "ix_templates_2" ON "notification"."templates"("locale");

-- CreateIndex
CREATE UNIQUE INDEX "uq_templates_1" ON "notification"."templates"("template_key", "channel", "locale", "version");

-- CreateIndex
CREATE INDEX "ix_deliveries_1" ON "notification"."deliveries"("status", "attempted_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_deliveries_1" ON "notification"."deliveries"("notification_id", "channel", "attempt_number");

-- CreateIndex
CREATE INDEX "ix_preferences_1" ON "notification"."preferences"("channel", "notification_type", "enabled");

-- CreateIndex
CREATE INDEX "ix_events_1" ON "audit"."events"("entity_schema", "entity_type", "entity_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_events_2" ON "audit"."events"("actor_user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_events_3" ON "audit"."events"("request_id");

-- CreateIndex
CREATE INDEX "ix_event_changes_1" ON "audit"."event_changes"("event_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_event_changes_1" ON "audit"."event_changes"("event_id", "field_name");

-- CreateIndex
CREATE INDEX "ix_activity_events_1" ON "audit"."activity_events"("user_id", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "ix_activity_events_2" ON "audit"."activity_events"("event_type", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "ix_security_events_1" ON "audit"."security_events"("event_type", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_security_events_2" ON "audit"."security_events"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_security_events_3" ON "audit"."security_events"("request_id");

-- CreateIndex
CREATE INDEX "ix_export_events_1" ON "audit"."export_events"("actor_user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_export_events_2" ON "audit"."export_events"("scope", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_settings_1" ON "system"."settings"("updated_by");

-- CreateIndex
CREATE UNIQUE INDEX "uq_settings_1" ON "system"."settings"("key");

-- CreateIndex
CREATE INDEX "ix_feature_flags_1" ON "system"."feature_flags"("updated_by");

-- CreateIndex
CREATE UNIQUE INDEX "uq_feature_flags_1" ON "system"."feature_flags"("key", "environment");

-- CreateIndex
CREATE INDEX "ix_approval_policies_1" ON "system"."approval_policies"("currency_code");

-- CreateIndex
CREATE UNIQUE INDEX "uq_approval_policies_1" ON "system"."approval_policies"("operation");

-- CreateIndex
CREATE INDEX "ix_approval_requests_1" ON "system"."approval_requests"("status", "expires_at");

-- CreateIndex
CREATE INDEX "ix_approval_requests_2" ON "system"."approval_requests"("requested_by", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_approval_decisions_1" ON "system"."approval_decisions"("approver_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "uq_approval_decisions_1" ON "system"."approval_decisions"("approval_request_id", "step");

-- CreateIndex
CREATE UNIQUE INDEX "uq_approval_decisions_2" ON "system"."approval_decisions"("approval_request_id", "approver_id");

-- CreateIndex
CREATE INDEX "ix_outbox_events_2" ON "system"."outbox_events"("aggregate_type", "aggregate_id", "occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_outbox_events_1" ON "system"."outbox_events"("event_key");

-- CreateIndex
CREATE INDEX "ix_inbox_events_1" ON "system"."inbox_events"("processing_status", "received_at");

-- CreateIndex
CREATE INDEX "ix_inbox_events_2" ON "system"."inbox_events"("provider_account_id");

-- CreateIndex
CREATE INDEX "ix_idempotency_keys_1" ON "system"."idempotency_keys"("expires_at");

-- CreateIndex
CREATE INDEX "ix_idempotency_keys_2" ON "system"."idempotency_keys"("result_type", "result_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_idempotency_keys_1" ON "system"."idempotency_keys"("principal_type", "principal_id", "operation", "key");

-- CreateIndex
CREATE INDEX "ix_scheduled_jobs_1" ON "system"."scheduled_jobs"("enabled", "next_run_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_scheduled_jobs_1" ON "system"."scheduled_jobs"("job_key");

-- AddForeignKey
ALTER TABLE "master"."brands" ADD CONSTRAINT "fk_brands_parent_brand_id" FOREIGN KEY ("parent_brand_id") REFERENCES "master"."brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master"."brands" ADD CONSTRAINT "fk_brands_logo_asset_id" FOREIGN KEY ("logo_asset_id") REFERENCES "media"."assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master"."brand_type_links" ADD CONSTRAINT "fk_brand_type_links_brand_id" FOREIGN KEY ("brand_id") REFERENCES "master"."brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master"."brand_type_links" ADD CONSTRAINT "fk_brand_type_links_brand_type_id" FOREIGN KEY ("brand_type_id") REFERENCES "master"."brand_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master"."categories" ADD CONSTRAINT "fk_categories_category_type_id" FOREIGN KEY ("category_type_id") REFERENCES "master"."category_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master"."categories" ADD CONSTRAINT "fk_categories_parent_id" FOREIGN KEY ("parent_id") REFERENCES "master"."categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media"."assets" ADD CONSTRAINT "fk_assets_uploader_id" FOREIGN KEY ("uploader_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media"."asset_variants" ADD CONSTRAINT "fk_asset_variants_asset_id" FOREIGN KEY ("asset_id") REFERENCES "media"."assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_profiles" ADD CONSTRAINT "fk_user_profiles_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_profiles" ADD CONSTRAINT "fk_user_profiles_avatar_asset_id" FOREIGN KEY ("avatar_asset_id") REFERENCES "media"."assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_profiles" ADD CONSTRAINT "fk_user_profiles_country_code" FOREIGN KEY ("country_code") REFERENCES "master"."countries"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_credentials" ADD CONSTRAINT "fk_user_credentials_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_sessions" ADD CONSTRAINT "fk_user_sessions_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_addresses" ADD CONSTRAINT "fk_user_addresses_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_addresses" ADD CONSTRAINT "fk_user_addresses_country_code" FOREIGN KEY ("country_code") REFERENCES "master"."countries"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_preferences" ADD CONSTRAINT "fk_user_preferences_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_preferences" ADD CONSTRAINT "fk_user_preferences_locale" FOREIGN KEY ("locale") REFERENCES "master"."languages"("locale") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."verification_challenges" ADD CONSTRAINT "fk_verification_challenges_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."mfa_methods" ADD CONSTRAINT "fk_mfa_methods_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."mfa_recovery_codes" ADD CONSTRAINT "fk_mfa_recovery_codes_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_status_history" ADD CONSTRAINT "fk_user_status_history_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_status_history" ADD CONSTRAINT "fk_user_status_history_actor_user_id" FOREIGN KEY ("actor_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_consents" ADD CONSTRAINT "fk_user_consents_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."user_deletion_requests" ADD CONSTRAINT "fk_user_deletion_requests_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access"."user_roles" ADD CONSTRAINT "fk_user_roles_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access"."user_roles" ADD CONSTRAINT "fk_user_roles_granted_by" FOREIGN KEY ("granted_by") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access"."user_roles" ADD CONSTRAINT "fk_user_roles_role_id" FOREIGN KEY ("role_id") REFERENCES "access"."roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access"."role_permissions" ADD CONSTRAINT "fk_role_permissions_role_id" FOREIGN KEY ("role_id") REFERENCES "access"."roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access"."role_permissions" ADD CONSTRAINT "fk_role_permissions_permission_id" FOREIGN KEY ("permission_id") REFERENCES "access"."permissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access"."role_permissions" ADD CONSTRAINT "fk_role_permissions_granted_by" FOREIGN KEY ("granted_by") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access"."invitations" ADD CONSTRAINT "fk_invitations_role_id" FOREIGN KEY ("role_id") REFERENCES "access"."roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access"."invitations" ADD CONSTRAINT "fk_invitations_invited_by" FOREIGN KEY ("invited_by") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."markets" ADD CONSTRAINT "fk_markets_locale" FOREIGN KEY ("locale") REFERENCES "master"."languages"("locale") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."markets" ADD CONSTRAINT "fk_markets_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."markets" ADD CONSTRAINT "fk_markets_country_code" FOREIGN KEY ("country_code") REFERENCES "master"."countries"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."products" ADD CONSTRAINT "fk_products_market_id" FOREIGN KEY ("market_id") REFERENCES "catalog"."markets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."products" ADD CONSTRAINT "fk_products_brand_id" FOREIGN KEY ("brand_id") REFERENCES "master"."brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."product_variants" ADD CONSTRAINT "fk_product_variants_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."product_variants" ADD CONSTRAINT "fk_product_variants_unit_id" FOREIGN KEY ("unit_id") REFERENCES "master"."units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."product_categories" ADD CONSTRAINT "fk_product_categories_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."product_categories" ADD CONSTRAINT "fk_product_categories_category_id" FOREIGN KEY ("category_id") REFERENCES "master"."categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."product_images" ADD CONSTRAINT "fk_product_images_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."product_images" ADD CONSTRAINT "fk_product_images_asset_id" FOREIGN KEY ("asset_id") REFERENCES "media"."assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."product_tags" ADD CONSTRAINT "fk_product_tags_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."product_tags" ADD CONSTRAINT "fk_product_tags_tag_id" FOREIGN KEY ("tag_id") REFERENCES "master"."tags"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."prices" ADD CONSTRAINT "fk_prices_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."prices" ADD CONSTRAINT "fk_prices_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."price_history" ADD CONSTRAINT "fk_price_history_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."price_history" ADD CONSTRAINT "fk_price_history_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."price_history" ADD CONSTRAINT "fk_price_history_actor_user_id" FOREIGN KEY ("actor_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."pricing_rules" ADD CONSTRAINT "fk_pricing_rules_market_id" FOREIGN KEY ("market_id") REFERENCES "catalog"."markets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."pricing_rules" ADD CONSTRAINT "fk_pricing_rules_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."pricing_rules" ADD CONSTRAINT "fk_pricing_rules_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."pricing_rules" ADD CONSTRAINT "fk_pricing_rules_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."input_schemas" ADD CONSTRAINT "fk_input_schemas_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."input_schema_fields" ADD CONSTRAINT "fk_input_schema_fields_input_schema_id" FOREIGN KEY ("input_schema_id") REFERENCES "catalog"."input_schemas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."inventory_items" ADD CONSTRAINT "fk_inventory_items_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."inventory_items" ADD CONSTRAINT "fk_inventory_items_asset_id" FOREIGN KEY ("asset_id") REFERENCES "media"."assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."inventory_movements" ADD CONSTRAINT "fk_inventory_movements_inventory_item_id" FOREIGN KEY ("inventory_item_id") REFERENCES "catalog"."inventory_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."inventory_movements" ADD CONSTRAINT "fk_inventory_movements_order_item_id" FOREIGN KEY ("order_item_id") REFERENCES "commerce"."order_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."inventory_movements" ADD CONSTRAINT "fk_inventory_movements_actor_user_id" FOREIGN KEY ("actor_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game"."game_details" ADD CONSTRAINT "fk_game_details_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game"."game_details" ADD CONSTRAINT "fk_game_details_publisher_brand_id" FOREIGN KEY ("publisher_brand_id") REFERENCES "master"."brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game"."game_servers" ADD CONSTRAINT "fk_game_servers_game_id" FOREIGN KEY ("game_id") REFERENCES "game"."game_details"("product_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game"."variant_details" ADD CONSTRAINT "fk_variant_details_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game"."variant_details" ADD CONSTRAINT "fk_variant_details_game_id" FOREIGN KEY ("game_id") REFERENCES "game"."game_details"("product_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social"."service_details" ADD CONSTRAINT "fk_service_details_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social"."service_details" ADD CONSTRAINT "fk_service_details_platform_brand_id" FOREIGN KEY ("platform_brand_id") REFERENCES "master"."brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social"."variant_details" ADD CONSTRAINT "fk_variant_details_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "digital"."membership_details" ADD CONSTRAINT "fk_membership_details_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "digital"."membership_details" ADD CONSTRAINT "fk_membership_details_membership_brand_id" FOREIGN KEY ("membership_brand_id") REFERENCES "master"."brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "digital"."mobile_details" ADD CONSTRAINT "fk_mobile_details_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "digital"."mobile_details" ADD CONSTRAINT "fk_mobile_details_operator_brand_id" FOREIGN KEY ("operator_brand_id") REFERENCES "master"."brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "digital"."mobile_details" ADD CONSTRAINT "fk_mobile_details_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "digital"."prepaid_details" ADD CONSTRAINT "fk_prepaid_details_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "digital"."prepaid_details" ADD CONSTRAINT "fk_prepaid_details_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "digital"."delivery_codes" ADD CONSTRAINT "fk_delivery_codes_inventory_item_id" FOREIGN KEY ("inventory_item_id") REFERENCES "catalog"."inventory_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "digital"."delivery_codes" ADD CONSTRAINT "fk_delivery_codes_allocated_order_item_id" FOREIGN KEY ("allocated_order_item_id") REFERENCES "commerce"."order_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."listings" ADD CONSTRAINT "fk_listings_seller_id" FOREIGN KEY ("seller_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."listings" ADD CONSTRAINT "fk_listings_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."listing_details" ADD CONSTRAINT "fk_listing_details_listing_id" FOREIGN KEY ("listing_id") REFERENCES "marketplace"."listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."listing_details" ADD CONSTRAINT "fk_listing_details_game_id" FOREIGN KEY ("game_id") REFERENCES "game"."game_details"("product_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."listing_images" ADD CONSTRAINT "fk_listing_images_listing_id" FOREIGN KEY ("listing_id") REFERENCES "marketplace"."listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."listing_images" ADD CONSTRAINT "fk_listing_images_asset_id" FOREIGN KEY ("asset_id") REFERENCES "media"."assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."listing_contacts" ADD CONSTRAINT "fk_listing_contacts_listing_id" FOREIGN KEY ("listing_id") REFERENCES "marketplace"."listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."listing_reports" ADD CONSTRAINT "fk_listing_reports_listing_id" FOREIGN KEY ("listing_id") REFERENCES "marketplace"."listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."listing_reports" ADD CONSTRAINT "fk_listing_reports_reporter_id" FOREIGN KEY ("reporter_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."listing_reports" ADD CONSTRAINT "fk_listing_reports_resolved_by" FOREIGN KEY ("resolved_by") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."gear_details" ADD CONSTRAINT "fk_gear_details_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."gear_details" ADD CONSTRAINT "fk_gear_details_manufacturer_brand_id" FOREIGN KEY ("manufacturer_brand_id") REFERENCES "master"."brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."affiliate_offers" ADD CONSTRAINT "fk_affiliate_offers_program_id" FOREIGN KEY ("program_id") REFERENCES "marketplace"."affiliate_programs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."affiliate_offers" ADD CONSTRAINT "fk_affiliate_offers_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."affiliate_clicks" ADD CONSTRAINT "fk_affiliate_clicks_offer_id" FOREIGN KEY ("offer_id") REFERENCES "marketplace"."affiliate_offers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."affiliate_clicks" ADD CONSTRAINT "fk_affiliate_clicks_country_code" FOREIGN KEY ("country_code") REFERENCES "master"."countries"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."affiliate_conversions" ADD CONSTRAINT "fk_affiliate_conversions_offer_id" FOREIGN KEY ("offer_id") REFERENCES "marketplace"."affiliate_offers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace"."affiliate_conversions" ADD CONSTRAINT "fk_affiliate_conversions_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."activities" ADD CONSTRAINT "fk_activities_author_id" FOREIGN KEY ("author_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."activity_assets" ADD CONSTRAINT "fk_activity_assets_activity_id" FOREIGN KEY ("activity_id") REFERENCES "content"."activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."activity_assets" ADD CONSTRAINT "fk_activity_assets_asset_id" FOREIGN KEY ("asset_id") REFERENCES "media"."assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."activity_targets" ADD CONSTRAINT "fk_activity_targets_activity_id" FOREIGN KEY ("activity_id") REFERENCES "content"."activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."activity_placements" ADD CONSTRAINT "fk_activity_placements_activity_id" FOREIGN KEY ("activity_id") REFERENCES "content"."activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."activity_placements" ADD CONSTRAINT "fk_activity_placements_market_id" FOREIGN KEY ("market_id") REFERENCES "catalog"."markets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."promotions" ADD CONSTRAINT "fk_promotions_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."promotion_conditions" ADD CONSTRAINT "fk_promotion_conditions_promotion_id" FOREIGN KEY ("promotion_id") REFERENCES "content"."promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."promotion_products" ADD CONSTRAINT "fk_promotion_products_promotion_id" FOREIGN KEY ("promotion_id") REFERENCES "content"."promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."promotion_products" ADD CONSTRAINT "fk_promotion_products_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."promotion_products" ADD CONSTRAINT "fk_promotion_products_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."promotion_redemptions" ADD CONSTRAINT "fk_promotion_redemptions_promotion_id" FOREIGN KEY ("promotion_id") REFERENCES "content"."promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."promotion_redemptions" ADD CONSTRAINT "fk_promotion_redemptions_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."promotion_redemptions" ADD CONSTRAINT "fk_promotion_redemptions_order_id" FOREIGN KEY ("order_id") REFERENCES "commerce"."orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."promotion_redemptions" ADD CONSTRAINT "fk_promotion_redemptions_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."carts" ADD CONSTRAINT "fk_carts_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."carts" ADD CONSTRAINT "fk_carts_market_id" FOREIGN KEY ("market_id") REFERENCES "catalog"."markets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."carts" ADD CONSTRAINT "fk_carts_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."cart_items" ADD CONSTRAINT "fk_cart_items_cart_id" FOREIGN KEY ("cart_id") REFERENCES "commerce"."carts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."cart_items" ADD CONSTRAINT "fk_cart_items_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."orders" ADD CONSTRAINT "fk_orders_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."orders" ADD CONSTRAINT "fk_orders_market_id" FOREIGN KEY ("market_id") REFERENCES "catalog"."markets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."orders" ADD CONSTRAINT "fk_orders_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."orders" ADD CONSTRAINT "fk_orders_idempotency_key_id" FOREIGN KEY ("idempotency_key_id") REFERENCES "system"."idempotency_keys"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."order_items" ADD CONSTRAINT "fk_order_items_order_id" FOREIGN KEY ("order_id") REFERENCES "commerce"."orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."order_items" ADD CONSTRAINT "fk_order_items_variant_id" FOREIGN KEY ("variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."order_items" ADD CONSTRAINT "fk_order_items_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."order_status_history" ADD CONSTRAINT "fk_order_status_history_order_id" FOREIGN KEY ("order_id") REFERENCES "commerce"."orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."order_status_history" ADD CONSTRAINT "fk_order_status_history_actor_user_id" FOREIGN KEY ("actor_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."order_addresses" ADD CONSTRAINT "fk_order_addresses_order_id" FOREIGN KEY ("order_id") REFERENCES "commerce"."orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."order_addresses" ADD CONSTRAINT "fk_order_addresses_country_code" FOREIGN KEY ("country_code") REFERENCES "master"."countries"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."fulfillments" ADD CONSTRAINT "fk_fulfillments_order_item_id" FOREIGN KEY ("order_item_id") REFERENCES "commerce"."order_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."fulfillments" ADD CONSTRAINT "fk_fulfillments_provider_mapping_id" FOREIGN KEY ("provider_mapping_id") REFERENCES "integration"."provider_mappings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."receipts" ADD CONSTRAINT "fk_receipts_order_id" FOREIGN KEY ("order_id") REFERENCES "commerce"."orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."receipts" ADD CONSTRAINT "fk_receipts_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."favorites" ADD CONSTRAINT "fk_favorites_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce"."favorites" ADD CONSTRAINT "fk_favorites_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."wallets" ADD CONSTRAINT "fk_wallets_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."wallets" ADD CONSTRAINT "fk_wallets_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."wallets" ADD CONSTRAINT "fk_wallets_ledger_account_id" FOREIGN KEY ("ledger_account_id") REFERENCES "finance"."ledger_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."ledger_accounts" ADD CONSTRAINT "fk_ledger_accounts_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."ledger_accounts" ADD CONSTRAINT "fk_ledger_accounts_owner_user_id" FOREIGN KEY ("owner_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."ledger_transactions" ADD CONSTRAINT "fk_ledger_transactions_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."ledger_transactions" ADD CONSTRAINT "fk_ledger_transactions_reversal_of_id" FOREIGN KEY ("reversal_of_id") REFERENCES "finance"."ledger_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."ledger_transactions" ADD CONSTRAINT "fk_ledger_transactions_actor_user_id" FOREIGN KEY ("actor_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."ledger_transactions" ADD CONSTRAINT "fk_ledger_transactions_idempotency_key_id" FOREIGN KEY ("idempotency_key_id") REFERENCES "system"."idempotency_keys"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."ledger_entries" ADD CONSTRAINT "fk_ledger_entries_transaction_id" FOREIGN KEY ("transaction_id") REFERENCES "finance"."ledger_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."ledger_entries" ADD CONSTRAINT "fk_ledger_entries_account_id" FOREIGN KEY ("account_id") REFERENCES "finance"."ledger_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."ledger_entries" ADD CONSTRAINT "fk_ledger_entries_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."payment_methods" ADD CONSTRAINT "fk_payment_methods_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."payment_intents" ADD CONSTRAINT "fk_payment_intents_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."payment_intents" ADD CONSTRAINT "fk_payment_intents_payment_method_id" FOREIGN KEY ("payment_method_id") REFERENCES "finance"."payment_methods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."payment_intents" ADD CONSTRAINT "fk_payment_intents_order_id" FOREIGN KEY ("order_id") REFERENCES "commerce"."orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."payment_intents" ADD CONSTRAINT "fk_payment_intents_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."payment_intents" ADD CONSTRAINT "fk_payment_intents_idempotency_key_id" FOREIGN KEY ("idempotency_key_id") REFERENCES "system"."idempotency_keys"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."payment_transactions" ADD CONSTRAINT "fk_payment_transactions_payment_intent_id" FOREIGN KEY ("payment_intent_id") REFERENCES "finance"."payment_intents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."payment_transactions" ADD CONSTRAINT "fk_payment_transactions_payment_method_id" FOREIGN KEY ("payment_method_id") REFERENCES "finance"."payment_methods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."payment_transactions" ADD CONSTRAINT "fk_payment_transactions_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."payment_transactions" ADD CONSTRAINT "fk_payment_transactions_ledger_transaction_id" FOREIGN KEY ("ledger_transaction_id") REFERENCES "finance"."ledger_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."refunds" ADD CONSTRAINT "fk_refunds_payment_transaction_id" FOREIGN KEY ("payment_transaction_id") REFERENCES "finance"."payment_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."refunds" ADD CONSTRAINT "fk_refunds_order_id" FOREIGN KEY ("order_id") REFERENCES "commerce"."orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."refunds" ADD CONSTRAINT "fk_refunds_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."refunds" ADD CONSTRAINT "fk_refunds_ledger_transaction_id" FOREIGN KEY ("ledger_transaction_id") REFERENCES "finance"."ledger_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."refunds" ADD CONSTRAINT "fk_refunds_requested_by" FOREIGN KEY ("requested_by") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."refunds" ADD CONSTRAINT "fk_refunds_idempotency_key_id" FOREIGN KEY ("idempotency_key_id") REFERENCES "system"."idempotency_keys"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."reconciliation_runs" ADD CONSTRAINT "fk_reconciliation_runs_provider_account_id" FOREIGN KEY ("provider_account_id") REFERENCES "integration"."provider_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."reconciliation_items" ADD CONSTRAINT "fk_reconciliation_items_run_id" FOREIGN KEY ("run_id") REFERENCES "finance"."reconciliation_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance"."reconciliation_items" ADD CONSTRAINT "fk_reconciliation_items_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_accounts" ADD CONSTRAINT "fk_provider_accounts_provider_id" FOREIGN KEY ("provider_id") REFERENCES "integration"."providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_api_versions" ADD CONSTRAINT "fk_provider_api_versions_provider_id" FOREIGN KEY ("provider_id") REFERENCES "integration"."providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_credentials" ADD CONSTRAINT "fk_provider_credentials_provider_account_id" FOREIGN KEY ("provider_account_id") REFERENCES "integration"."provider_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_capabilities" ADD CONSTRAINT "fk_provider_capabilities_provider_account_id" FOREIGN KEY ("provider_account_id") REFERENCES "integration"."provider_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_capabilities" ADD CONSTRAINT "fk_provider_capabilities_api_version_id" FOREIGN KEY ("api_version_id") REFERENCES "integration"."provider_api_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_products" ADD CONSTRAINT "fk_provider_products_provider_account_id" FOREIGN KEY ("provider_account_id") REFERENCES "integration"."provider_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_products" ADD CONSTRAINT "fk_provider_products_last_seen_run_id" FOREIGN KEY ("last_seen_run_id") REFERENCES "integration"."provider_sync_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_variants" ADD CONSTRAINT "fk_provider_variants_provider_product_id" FOREIGN KEY ("provider_product_id") REFERENCES "integration"."provider_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_mappings" ADD CONSTRAINT "fk_provider_mappings_internal_variant_id" FOREIGN KEY ("internal_variant_id") REFERENCES "catalog"."product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_mappings" ADD CONSTRAINT "fk_provider_mappings_provider_variant_id" FOREIGN KEY ("provider_variant_id") REFERENCES "integration"."provider_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_mappings" ADD CONSTRAINT "fk_provider_mappings_reviewed_by" FOREIGN KEY ("reviewed_by") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_prices" ADD CONSTRAINT "fk_provider_prices_provider_variant_id" FOREIGN KEY ("provider_variant_id") REFERENCES "integration"."provider_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_prices" ADD CONSTRAINT "fk_provider_prices_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_price_history" ADD CONSTRAINT "fk_provider_price_history_provider_variant_id" FOREIGN KEY ("provider_variant_id") REFERENCES "integration"."provider_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_price_history" ADD CONSTRAINT "fk_provider_price_history_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_price_history" ADD CONSTRAINT "fk_provider_price_history_sync_run_id" FOREIGN KEY ("sync_run_id") REFERENCES "integration"."provider_sync_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_routing_rules" ADD CONSTRAINT "fk_provider_routing_rules_provider_mapping_id" FOREIGN KEY ("provider_mapping_id") REFERENCES "integration"."provider_mappings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_spending_limits" ADD CONSTRAINT "fk_provider_spending_limits_provider_account_id" FOREIGN KEY ("provider_account_id") REFERENCES "integration"."provider_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_spending_limits" ADD CONSTRAINT "fk_provider_spending_limits_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_spending_limits" ADD CONSTRAINT "fk_provider_spending_limits_approved_by" FOREIGN KEY ("approved_by") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_orders" ADD CONSTRAINT "fk_provider_orders_fulfillment_id" FOREIGN KEY ("fulfillment_id") REFERENCES "commerce"."fulfillments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_orders" ADD CONSTRAINT "fk_provider_orders_provider_account_id" FOREIGN KEY ("provider_account_id") REFERENCES "integration"."provider_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_orders" ADD CONSTRAINT "fk_provider_orders_api_version_id" FOREIGN KEY ("api_version_id") REFERENCES "integration"."provider_api_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_orders" ADD CONSTRAINT "fk_provider_orders_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_order_attempts" ADD CONSTRAINT "fk_provider_order_attempts_provider_order_id" FOREIGN KEY ("provider_order_id") REFERENCES "integration"."provider_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_order_events" ADD CONSTRAINT "fk_provider_order_events_provider_order_id" FOREIGN KEY ("provider_order_id") REFERENCES "integration"."provider_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_balance_snapshots" ADD CONSTRAINT "fk_provider_balance_snapshots_provider_account_id" FOREIGN KEY ("provider_account_id") REFERENCES "integration"."provider_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_balance_snapshots" ADD CONSTRAINT "fk_provider_balance_snapshots_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_balance_snapshots" ADD CONSTRAINT "fk_provider_balance_snapshots_source_run_id" FOREIGN KEY ("source_run_id") REFERENCES "integration"."provider_sync_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_sync_runs" ADD CONSTRAINT "fk_provider_sync_runs_provider_account_id" FOREIGN KEY ("provider_account_id") REFERENCES "integration"."provider_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_sync_items" ADD CONSTRAINT "fk_provider_sync_items_sync_run_id" FOREIGN KEY ("sync_run_id") REFERENCES "integration"."provider_sync_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration"."provider_health" ADD CONSTRAINT "fk_provider_health_provider_account_id" FOREIGN KEY ("provider_account_id") REFERENCES "integration"."provider_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."tickets" ADD CONSTRAINT "fk_tickets_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."tickets" ADD CONSTRAINT "fk_tickets_assignee_id" FOREIGN KEY ("assignee_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."tickets" ADD CONSTRAINT "fk_tickets_category_id" FOREIGN KEY ("category_id") REFERENCES "master"."categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."tickets" ADD CONSTRAINT "fk_tickets_order_id" FOREIGN KEY ("order_id") REFERENCES "commerce"."orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."ticket_messages" ADD CONSTRAINT "fk_ticket_messages_ticket_id" FOREIGN KEY ("ticket_id") REFERENCES "support"."tickets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."ticket_messages" ADD CONSTRAINT "fk_ticket_messages_author_id" FOREIGN KEY ("author_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."ticket_attachments" ADD CONSTRAINT "fk_ticket_attachments_message_id" FOREIGN KEY ("message_id") REFERENCES "support"."ticket_messages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."ticket_attachments" ADD CONSTRAINT "fk_ticket_attachments_asset_id" FOREIGN KEY ("asset_id") REFERENCES "media"."assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."reviews" ADD CONSTRAINT "fk_reviews_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."reviews" ADD CONSTRAINT "fk_reviews_order_item_id" FOREIGN KEY ("order_item_id") REFERENCES "commerce"."order_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."review_images" ADD CONSTRAINT "fk_review_images_review_id" FOREIGN KEY ("review_id") REFERENCES "support"."reviews"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support"."review_images" ADD CONSTRAINT "fk_review_images_asset_id" FOREIGN KEY ("asset_id") REFERENCES "media"."assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification"."notifications" ADD CONSTRAINT "fk_notifications_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification"."notifications" ADD CONSTRAINT "fk_notifications_created_by_event_id" FOREIGN KEY ("created_by_event_id") REFERENCES "system"."outbox_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification"."templates" ADD CONSTRAINT "fk_templates_locale" FOREIGN KEY ("locale") REFERENCES "master"."languages"("locale") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification"."deliveries" ADD CONSTRAINT "fk_deliveries_notification_id" FOREIGN KEY ("notification_id") REFERENCES "notification"."notifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification"."preferences" ADD CONSTRAINT "fk_preferences_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit"."events" ADD CONSTRAINT "fk_events_actor_user_id" FOREIGN KEY ("actor_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit"."event_changes" ADD CONSTRAINT "fk_event_changes_event_id" FOREIGN KEY ("event_id") REFERENCES "audit"."events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit"."activity_events" ADD CONSTRAINT "fk_activity_events_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit"."security_events" ADD CONSTRAINT "fk_security_events_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit"."export_events" ADD CONSTRAINT "fk_export_events_actor_user_id" FOREIGN KEY ("actor_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system"."settings" ADD CONSTRAINT "fk_settings_updated_by" FOREIGN KEY ("updated_by") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system"."feature_flags" ADD CONSTRAINT "fk_feature_flags_updated_by" FOREIGN KEY ("updated_by") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system"."approval_policies" ADD CONSTRAINT "fk_approval_policies_currency_code" FOREIGN KEY ("currency_code") REFERENCES "master"."currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system"."approval_requests" ADD CONSTRAINT "fk_approval_requests_requested_by" FOREIGN KEY ("requested_by") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system"."approval_decisions" ADD CONSTRAINT "fk_approval_decisions_approval_request_id" FOREIGN KEY ("approval_request_id") REFERENCES "system"."approval_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system"."approval_decisions" ADD CONSTRAINT "fk_approval_decisions_approver_id" FOREIGN KEY ("approver_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system"."inbox_events" ADD CONSTRAINT "fk_inbox_events_provider_account_id" FOREIGN KEY ("provider_account_id") REFERENCES "integration"."provider_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- PostgreSQL-specific CHECK constraints and partial indexes from DATABASE_PHYSICAL_DESIGN.md.
ALTER TABLE "master"."brands" ADD CONSTRAINT "ck_brands_1" CHECK (status IN ('active','inactive','retired'));
ALTER TABLE "master"."categories" ADD CONSTRAINT "ck_categories_1" CHECK (sort_order>=0);
ALTER TABLE "master"."countries" ADD CONSTRAINT "ck_countries_1" CHECK (code ~ '^[A-Z]{2}$');
ALTER TABLE "master"."currencies" ADD CONSTRAINT "ck_currencies_1" CHECK (minor_unit BETWEEN 0 AND 4);
ALTER TABLE "master"."units" ADD CONSTRAINT "ck_units_1" CHECK (quantity_scale BETWEEN 0 AND 8);
ALTER TABLE "media"."assets" ADD CONSTRAINT "ck_assets_1" CHECK (byte_size>=0);
ALTER TABLE "media"."assets" ADD CONSTRAINT "ck_assets_2" CHECK (octet_length(sha256)=32);
ALTER TABLE "media"."assets" ADD CONSTRAINT "ck_assets_3" CHECK (visibility IN ('public','private'));
ALTER TABLE "media"."assets" ADD CONSTRAINT "ck_assets_4" CHECK (scan_status IN ('pending','clean','blocked','error'));
ALTER TABLE "media"."asset_variants" ADD CONSTRAINT "ck_asset_variants_1" CHECK (byte_size>=0);
ALTER TABLE "media"."asset_variants" ADD CONSTRAINT "ck_asset_variants_2" CHECK (width IS NULL OR width>0);
ALTER TABLE "media"."asset_variants" ADD CONSTRAINT "ck_asset_variants_3" CHECK (height IS NULL OR height>0);
ALTER TABLE "identity"."users" ADD CONSTRAINT "ck_users_1" CHECK (email_normalized=lower(btrim(email_normalized)));
ALTER TABLE "identity"."users" ADD CONSTRAINT "ck_users_2" CHECK (email_normalized ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$');
ALTER TABLE "identity"."users" ADD CONSTRAINT "ck_users_3" CHECK (username_normalized IS NULL OR username_normalized=lower(btrim(username_normalized)));
ALTER TABLE "identity"."users" ADD CONSTRAINT "ck_users_4" CHECK (status IN ('pending','active','suspended','deletion_pending','deleted'));
ALTER TABLE "identity"."users" ADD CONSTRAINT "ck_users_5" CHECK (row_version>0);
ALTER TABLE "identity"."user_profiles" ADD CONSTRAINT "ck_user_profiles_1" CHECK (phone_e164 IS NULL OR phone_e164 ~ '^\\+[1-9][0-9]{6,14}$');
ALTER TABLE "identity"."user_credentials" ADD CONSTRAINT "ck_user_credentials_1" CHECK (credential_version>0);
ALTER TABLE "identity"."user_sessions" ADD CONSTRAINT "ck_user_sessions_1" CHECK (expires_at>created_at);
ALTER TABLE "identity"."user_sessions" ADD CONSTRAINT "ck_user_sessions_2" CHECK (auth_strength IN ('password','mfa','passkey'));
CREATE INDEX "p_ix_user_sessions_2" ON "identity"."user_sessions" ("expires_at") WHERE revoked_at IS NULL;
CREATE UNIQUE INDEX "p_uq_user_addresses_1" ON "identity"."user_addresses" ("user_id") WHERE is_default;
ALTER TABLE "identity"."user_preferences" ADD CONSTRAINT "ck_user_preferences_1" CHECK (theme IN ('light','dark','system'));
ALTER TABLE "identity"."verification_challenges" ADD CONSTRAINT "ck_verification_challenges_1" CHECK (challenge_type IN ('email_verify','password_reset'));
ALTER TABLE "identity"."verification_challenges" ADD CONSTRAINT "ck_verification_challenges_2" CHECK (attempt_count>=0);
ALTER TABLE "identity"."verification_challenges" ADD CONSTRAINT "ck_verification_challenges_3" CHECK (max_attempts BETWEEN 1 AND 20);
ALTER TABLE "identity"."mfa_methods" ADD CONSTRAINT "ck_mfa_methods_1" CHECK (method_type IN ('totp','webauthn'));
ALTER TABLE "identity"."mfa_methods" ADD CONSTRAINT "ck_mfa_methods_2" CHECK ((method_type='totp' AND secret_ciphertext IS NOT NULL) OR (method_type='webauthn' AND public_key IS NOT NULL AND credential_id IS NOT NULL));
ALTER TABLE "identity"."user_status_history" ADD CONSTRAINT "ck_user_status_history_1" CHECK (old_status IS NULL OR old_status IN ('pending','active','suspended','deletion_pending','deleted'));
ALTER TABLE "identity"."user_status_history" ADD CONSTRAINT "ck_user_status_history_2" CHECK (new_status IN ('pending','active','suspended','deletion_pending','deleted'));
ALTER TABLE "identity"."user_consents" ADD CONSTRAINT "ck_user_consents_1" CHECK (decision IN ('granted','withdrawn','declined'));
ALTER TABLE "identity"."user_deletion_requests" ADD CONSTRAINT "ck_user_deletion_requests_1" CHECK (due_at>=requested_at);
ALTER TABLE "identity"."user_deletion_requests" ADD CONSTRAINT "ck_user_deletion_requests_2" CHECK (status IN ('requested','reviewing','rejected','completed'));
CREATE UNIQUE INDEX "p_uq_user_deletion_requests_1" ON "identity"."user_deletion_requests" ("user_id") WHERE status IN ('requested','reviewing');
ALTER TABLE "access"."user_roles" ADD CONSTRAINT "ck_user_roles_1" CHECK (valid_until IS NULL OR valid_until>valid_from);
ALTER TABLE "access"."invitations" ADD CONSTRAINT "ck_invitations_1" CHECK (expires_at>created_at);
ALTER TABLE "catalog"."products" ADD CONSTRAINT "ck_products_1" CHECK (product_type IN ('game','social_service','gear','membership','mobile','prepaid'));
ALTER TABLE "catalog"."products" ADD CONSTRAINT "ck_products_2" CHECK (status IN ('draft','published','archived'));
ALTER TABLE "catalog"."products" ADD CONSTRAINT "ck_products_3" CHECK (row_version>0);
ALTER TABLE "catalog"."product_variants" ADD CONSTRAINT "ck_product_variants_1" CHECK (quantity>0);
ALTER TABLE "catalog"."product_variants" ADD CONSTRAINT "ck_product_variants_2" CHECK (fulfillment_mode IN ('automatic','manual','redirect'));
ALTER TABLE "catalog"."product_variants" ADD CONSTRAINT "ck_product_variants_3" CHECK (status IN ('active','inactive','retired'));
ALTER TABLE "catalog"."product_variants" ADD CONSTRAINT "ck_product_variants_4" CHECK (sort_order>=0);
CREATE UNIQUE INDEX "p_uq_product_images_2" ON "catalog"."product_images" ("product_id") WHERE is_primary;
ALTER TABLE "catalog"."prices" ADD CONSTRAINT "ck_prices_1" CHECK (retail_minor>=0);
ALTER TABLE "catalog"."prices" ADD CONSTRAINT "ck_prices_2" CHECK (effective_until IS NULL OR effective_until>effective_from);
ALTER TABLE "catalog"."price_history" ADD CONSTRAINT "ck_price_history_1" CHECK (new_minor>=0);
ALTER TABLE "catalog"."price_history" ADD CONSTRAINT "ck_price_history_2" CHECK (old_minor IS NULL OR old_minor>=0);
ALTER TABLE "catalog"."pricing_rules" ADD CONSTRAINT "ck_pricing_rules_1" CHECK (num_nonnulls(market_id,product_id,variant_id)=1);
ALTER TABLE "catalog"."pricing_rules" ADD CONSTRAINT "ck_pricing_rules_2" CHECK (rule_type IN ('markup_rate','markup_fixed','fixed_price'));
ALTER TABLE "catalog"."pricing_rules" ADD CONSTRAINT "ck_pricing_rules_3" CHECK (rate IS NULL OR rate>=0);
ALTER TABLE "catalog"."pricing_rules" ADD CONSTRAINT "ck_pricing_rules_4" CHECK (fixed_minor IS NULL OR fixed_minor>=0);
ALTER TABLE "catalog"."pricing_rules" ADD CONSTRAINT "ck_pricing_rules_5" CHECK (minimum_minor>=0);
ALTER TABLE "catalog"."input_schemas" ADD CONSTRAINT "ck_input_schemas_1" CHECK (version>0);
ALTER TABLE "catalog"."input_schemas" ADD CONSTRAINT "ck_input_schemas_2" CHECK (status IN ('draft','published','retired'));
ALTER TABLE "catalog"."input_schema_fields" ADD CONSTRAINT "ck_input_schema_fields_1" CHECK (value_type IN ('text','integer','decimal','boolean','select'));
ALTER TABLE "catalog"."input_schema_fields" ADD CONSTRAINT "ck_input_schema_fields_2" CHECK (sort_order>=0);
ALTER TABLE "catalog"."inventory_items" ADD CONSTRAINT "ck_inventory_items_1" CHECK (state IN ('available','reserved','consumed','void'));
ALTER TABLE "catalog"."inventory_items" ADD CONSTRAINT "ck_inventory_items_2" CHECK (external_ref IS NOT NULL OR asset_id IS NOT NULL);
ALTER TABLE "catalog"."inventory_movements" ADD CONSTRAINT "ck_inventory_movements_1" CHECK (movement_type IN ('reserve','release','consume','void'));
ALTER TABLE "game"."game_details" ADD CONSTRAINT "ck_game_details_1" CHECK (region_policy IN ('global','region_locked','unspecified'));
ALTER TABLE "game"."variant_details" ADD CONSTRAINT "ck_variant_details_1" CHECK (quantity IS NULL OR quantity>0);
ALTER TABLE "social"."service_details" ADD CONSTRAINT "ck_service_details_1" CHECK (min_quantity>0);
ALTER TABLE "social"."service_details" ADD CONSTRAINT "ck_service_details_2" CHECK (max_quantity>=min_quantity);
ALTER TABLE "social"."service_details" ADD CONSTRAINT "ck_service_details_3" CHECK (compliance_review IN ('pending','approved','rejected'));
ALTER TABLE "social"."variant_details" ADD CONSTRAINT "ck_variant_details_1" CHECK (min_quantity>0);
ALTER TABLE "social"."variant_details" ADD CONSTRAINT "ck_variant_details_2" CHECK (max_quantity>=min_quantity);
ALTER TABLE "social"."variant_details" ADD CONSTRAINT "ck_variant_details_3" CHECK (quantity_step>0);
ALTER TABLE "digital"."membership_details" ADD CONSTRAINT "ck_membership_details_1" CHECK (duration_days>0);
ALTER TABLE "digital"."membership_details" ADD CONSTRAINT "ck_membership_details_2" CHECK (delivery_method IN ('code','account','manual'));
ALTER TABLE "digital"."mobile_details" ADD CONSTRAINT "ck_mobile_details_1" CHECK (denomination_minor>0);
ALTER TABLE "digital"."prepaid_details" ADD CONSTRAINT "ck_prepaid_details_1" CHECK (denomination_minor>0);
ALTER TABLE "digital"."prepaid_details" ADD CONSTRAINT "ck_prepaid_details_2" CHECK (validity_days IS NULL OR validity_days>0);
ALTER TABLE "digital"."delivery_codes" ADD CONSTRAINT "ck_delivery_codes_1" CHECK ((allocated_order_item_id IS NULL)=(allocated_at IS NULL));
ALTER TABLE "marketplace"."listings" ADD CONSTRAINT "ck_listings_1" CHECK (status IN ('draft','review','published','rejected','archived'));
ALTER TABLE "marketplace"."listings" ADD CONSTRAINT "ck_listings_2" CHECK (row_version>0);
ALTER TABLE "marketplace"."listing_details" ADD CONSTRAINT "ck_listing_details_1" CHECK (level IS NULL OR level>=0);
ALTER TABLE "marketplace"."listing_contacts" ADD CONSTRAINT "ck_listing_contacts_1" CHECK (channel IN ('in_app','email','phone','external'));
ALTER TABLE "marketplace"."listing_reports" ADD CONSTRAINT "ck_listing_reports_1" CHECK (status IN ('open','reviewing','dismissed','actioned'));
CREATE UNIQUE INDEX "p_uq_listing_reports_1" ON "marketplace"."listing_reports" ("listing_id", "reporter_id") WHERE status IN ('open','reviewing');
ALTER TABLE "marketplace"."gear_details" ADD CONSTRAINT "ck_gear_details_1" CHECK (warranty_months IS NULL OR warranty_months>=0);
ALTER TABLE "marketplace"."affiliate_programs" ADD CONSTRAINT "ck_affiliate_programs_1" CHECK (status IN ('inactive','active','suspended'));
ALTER TABLE "marketplace"."affiliate_offers" ADD CONSTRAINT "ck_affiliate_offers_1" CHECK (commission_rate IS NULL OR commission_rate BETWEEN 0 AND 1);
ALTER TABLE "marketplace"."affiliate_offers" ADD CONSTRAINT "ck_affiliate_offers_2" CHECK (valid_until IS NULL OR valid_until>valid_from);
ALTER TABLE "marketplace"."affiliate_conversions" ADD CONSTRAINT "ck_affiliate_conversions_1" CHECK (commission_minor>=0);
ALTER TABLE "marketplace"."affiliate_conversions" ADD CONSTRAINT "ck_affiliate_conversions_2" CHECK (status IN ('pending','approved','rejected','paid'));
ALTER TABLE "content"."activities" ADD CONSTRAINT "ck_activities_1" CHECK (content_type IN ('news','article','event','skin','guide','announcement'));
ALTER TABLE "content"."activities" ADD CONSTRAINT "ck_activities_2" CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at>=starts_at);
ALTER TABLE "content"."activity_targets" ADD CONSTRAINT "ck_activity_targets_1" CHECK (target_type IN ('market','product','game'));
ALTER TABLE "content"."activity_placements" ADD CONSTRAINT "ck_activity_placements_1" CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at>starts_at);
ALTER TABLE "content"."promotions" ADD CONSTRAINT "ck_promotions_1" CHECK (status IN ('draft','active','paused','expired'));
ALTER TABLE "content"."promotions" ADD CONSTRAINT "ck_promotions_2" CHECK (discount_type IN ('percent','fixed'));
ALTER TABLE "content"."promotions" ADD CONSTRAINT "ck_promotions_3" CHECK (discount_value>0);
ALTER TABLE "content"."promotions" ADD CONSTRAINT "ck_promotions_4" CHECK (ends_at>starts_at);
ALTER TABLE "content"."promotions" ADD CONSTRAINT "ck_promotions_5" CHECK (max_redemptions IS NULL OR max_redemptions>0);
ALTER TABLE "content"."promotions" ADD CONSTRAINT "ck_promotions_6" CHECK (per_user_limit>0);
ALTER TABLE "content"."promotion_conditions" ADD CONSTRAINT "ck_promotion_conditions_1" CHECK (condition_type IN ('minimum_spend','market','category','customer_segment','first_order'));
ALTER TABLE "content"."promotion_products" ADD CONSTRAINT "ck_promotion_products_1" CHECK (num_nonnulls(product_id,variant_id)=1);
CREATE UNIQUE INDEX "p_uq_promotion_products_1" ON "content"."promotion_products" ("promotion_id", "product_id") WHERE product_id IS NOT NULL;
CREATE UNIQUE INDEX "p_uq_promotion_products_2" ON "content"."promotion_products" ("promotion_id", "variant_id") WHERE variant_id IS NOT NULL;
ALTER TABLE "content"."promotion_redemptions" ADD CONSTRAINT "ck_promotion_redemptions_1" CHECK (discount_minor>=0);
ALTER TABLE "commerce"."carts" ADD CONSTRAINT "ck_carts_1" CHECK (status IN ('open','converted','abandoned','expired'));
CREATE UNIQUE INDEX "p_uq_carts_1" ON "commerce"."carts" ("user_id", "market_id") WHERE status='open';
ALTER TABLE "commerce"."cart_items" ADD CONSTRAINT "ck_cart_items_1" CHECK (quantity>0);
ALTER TABLE "commerce"."cart_items" ADD CONSTRAINT "ck_cart_items_2" CHECK (input_schema_version>0);
ALTER TABLE "commerce"."orders" ADD CONSTRAINT "ck_orders_1" CHECK (subtotal_minor>=0);
ALTER TABLE "commerce"."orders" ADD CONSTRAINT "ck_orders_2" CHECK (discount_minor BETWEEN 0 AND subtotal_minor);
ALTER TABLE "commerce"."orders" ADD CONSTRAINT "ck_orders_3" CHECK (total_minor=subtotal_minor-discount_minor);
ALTER TABLE "commerce"."orders" ADD CONSTRAINT "ck_orders_4" CHECK (status IN ('pending','awaiting_payment','processing','unknown','completed','failed','cancelled','partially_refunded','refunded'));
ALTER TABLE "commerce"."orders" ADD CONSTRAINT "ck_orders_5" CHECK (mode IN ('test','live'));
ALTER TABLE "commerce"."orders" ADD CONSTRAINT "ck_orders_6" CHECK (row_version>0);
ALTER TABLE "commerce"."order_items" ADD CONSTRAINT "ck_order_items_1" CHECK (quantity>0);
ALTER TABLE "commerce"."order_items" ADD CONSTRAINT "ck_order_items_2" CHECK (unit_price_minor>=0);
ALTER TABLE "commerce"."order_items" ADD CONSTRAINT "ck_order_items_3" CHECK (discount_minor>=0);
ALTER TABLE "commerce"."order_items" ADD CONSTRAINT "ck_order_items_4" CHECK (line_total_minor>=0);
ALTER TABLE "commerce"."order_items" ADD CONSTRAINT "ck_order_items_5" CHECK (quoted_cost_minor IS NULL OR quoted_cost_minor>=0);
ALTER TABLE "commerce"."order_status_history" ADD CONSTRAINT "ck_order_status_history_1" CHECK (old_status IS NULL OR old_status IN ('pending','awaiting_payment','processing','unknown','completed','failed','cancelled','partially_refunded','refunded'));
ALTER TABLE "commerce"."order_status_history" ADD CONSTRAINT "ck_order_status_history_2" CHECK (new_status IN ('pending','awaiting_payment','processing','unknown','completed','failed','cancelled','partially_refunded','refunded'));
ALTER TABLE "commerce"."order_addresses" ADD CONSTRAINT "ck_order_addresses_1" CHECK (address_type IN ('billing','delivery'));
ALTER TABLE "commerce"."fulfillments" ADD CONSTRAINT "ck_fulfillments_1" CHECK (fulfillment_number>0);
ALTER TABLE "commerce"."fulfillments" ADD CONSTRAINT "ck_fulfillments_2" CHECK (method IN ('provider','code','manual','redirect'));
ALTER TABLE "commerce"."fulfillments" ADD CONSTRAINT "ck_fulfillments_3" CHECK (status IN ('pending','processing','unknown','completed','failed','cancelled'));
ALTER TABLE "commerce"."receipts" ADD CONSTRAINT "ck_receipts_1" CHECK (amount_minor>=0);
ALTER TABLE "finance"."wallets" ADD CONSTRAINT "ck_wallets_1" CHECK (ledger_scope IN ('test','live'));
ALTER TABLE "finance"."wallets" ADD CONSTRAINT "ck_wallets_2" CHECK (balance_minor>=0);
ALTER TABLE "finance"."wallets" ADD CONSTRAINT "ck_wallets_3" CHECK (available_minor BETWEEN 0 AND balance_minor);
ALTER TABLE "finance"."wallets" ADD CONSTRAINT "ck_wallets_4" CHECK (row_version>0);
ALTER TABLE "finance"."wallets" ADD CONSTRAINT "ck_wallets_5" CHECK (status IN ('active','frozen','closed'));
ALTER TABLE "finance"."ledger_accounts" ADD CONSTRAINT "ck_ledger_accounts_1" CHECK (ledger_scope IN ('test','live','clearing'));
ALTER TABLE "finance"."ledger_accounts" ADD CONSTRAINT "ck_ledger_accounts_2" CHECK (account_type IN ('asset','liability','equity','revenue','expense'));
ALTER TABLE "finance"."ledger_accounts" ADD CONSTRAINT "ck_ledger_accounts_3" CHECK (normal_side IN ('debit','credit'));
ALTER TABLE "finance"."ledger_accounts" ADD CONSTRAINT "ck_ledger_accounts_4" CHECK (status IN ('active','closed'));
ALTER TABLE "finance"."ledger_transactions" ADD CONSTRAINT "ck_ledger_transactions_1" CHECK (ledger_scope IN ('test','live','clearing'));
ALTER TABLE "finance"."ledger_transactions" ADD CONSTRAINT "ck_ledger_transactions_2" CHECK (status IN ('draft','posted','reversed'));
ALTER TABLE "finance"."ledger_transactions" ADD CONSTRAINT "ck_ledger_transactions_3" CHECK (transaction_type<>'');
ALTER TABLE "finance"."ledger_transactions" ADD CONSTRAINT "ck_ledger_transactions_4" CHECK (reversal_of_id IS NULL OR reversal_of_id<>id);
ALTER TABLE "finance"."ledger_entries" ADD CONSTRAINT "ck_ledger_entries_1" CHECK (entry_side IN ('debit','credit'));
ALTER TABLE "finance"."ledger_entries" ADD CONSTRAINT "ck_ledger_entries_2" CHECK (amount_minor>0);
ALTER TABLE "finance"."ledger_entries" ADD CONSTRAINT "ck_ledger_entries_3" CHECK (line_number>0);
ALTER TABLE "finance"."payment_methods" ADD CONSTRAINT "ck_payment_methods_1" CHECK (method_type IN ('card','bank_transfer','promptpay','wallet','cash'));
ALTER TABLE "finance"."payment_methods" ADD CONSTRAINT "ck_payment_methods_2" CHECK (status IN ('disabled','enabled','maintenance'));
ALTER TABLE "finance"."payment_intents" ADD CONSTRAINT "ck_payment_intents_1" CHECK (purpose IN ('order','wallet_funding'));
ALTER TABLE "finance"."payment_intents" ADD CONSTRAINT "ck_payment_intents_2" CHECK (amount_minor>0);
ALTER TABLE "finance"."payment_intents" ADD CONSTRAINT "ck_payment_intents_3" CHECK (status IN ('created','pending','succeeded','failed','expired','cancelled'));
ALTER TABLE "finance"."payment_intents" ADD CONSTRAINT "ck_payment_intents_4" CHECK (mode IN ('test','live'));
ALTER TABLE "finance"."payment_intents" ADD CONSTRAINT "ck_payment_intents_5" CHECK ((purpose='order')=(order_id IS NOT NULL));
ALTER TABLE "finance"."payment_transactions" ADD CONSTRAINT "ck_payment_transactions_1" CHECK (status IN ('authorized','settled','failed','reversed'));
ALTER TABLE "finance"."payment_transactions" ADD CONSTRAINT "ck_payment_transactions_2" CHECK (amount_minor>0);
ALTER TABLE "finance"."refunds" ADD CONSTRAINT "ck_refunds_1" CHECK (num_nonnulls(payment_transaction_id,order_id)>=1);
ALTER TABLE "finance"."refunds" ADD CONSTRAINT "ck_refunds_2" CHECK (amount_minor>0);
ALTER TABLE "finance"."refunds" ADD CONSTRAINT "ck_refunds_3" CHECK (status IN ('requested','approved','processing','unknown','succeeded','failed','rejected'));
ALTER TABLE "finance"."reconciliation_runs" ADD CONSTRAINT "ck_reconciliation_runs_1" CHECK (scope IN ('ledger','payment','provider','wallet'));
ALTER TABLE "finance"."reconciliation_runs" ADD CONSTRAINT "ck_reconciliation_runs_2" CHECK (status IN ('running','completed','partial','failed'));
ALTER TABLE "finance"."reconciliation_runs" ADD CONSTRAINT "ck_reconciliation_runs_3" CHECK (finished_at IS NULL OR finished_at>=started_at);
ALTER TABLE "finance"."reconciliation_items" ADD CONSTRAINT "ck_reconciliation_items_1" CHECK (status IN ('open','investigating','resolved','waived'));
ALTER TABLE "integration"."providers" ADD CONSTRAINT "ck_providers_1" CHECK (status IN ('disabled','read_only','enabled','suspended'));
ALTER TABLE "integration"."providers" ADD CONSTRAINT "ck_providers_2" CHECK (trust_level IN ('unverified','verified'));
ALTER TABLE "integration"."provider_accounts" ADD CONSTRAINT "ck_provider_accounts_1" CHECK (environment IN ('test','production'));
ALTER TABLE "integration"."provider_accounts" ADD CONSTRAINT "ck_provider_accounts_2" CHECK (NOT live_order_enabled OR (read_enabled AND environment='production'));
ALTER TABLE "integration"."provider_accounts" ADD CONSTRAINT "ck_provider_accounts_3" CHECK (status IN ('disabled','active','suspended'));
ALTER TABLE "integration"."provider_api_versions" ADD CONSTRAINT "ck_provider_api_versions_1" CHECK (contract_status IN ('documented','implemented','fixture_tested','read_verified','unsupported','unknown'));
ALTER TABLE "integration"."provider_credentials" ADD CONSTRAINT "ck_provider_credentials_1" CHECK (status IN ('active','retiring','revoked'));
ALTER TABLE "integration"."provider_capabilities" ADD CONSTRAINT "ck_provider_capabilities_1" CHECK (support_state IN ('supported','unsupported','not_documented','not_verified'));
ALTER TABLE "integration"."provider_products" ADD CONSTRAINT "ck_provider_products_1" CHECK (sync_state IN ('staged','validated','unavailable','rejected'));
ALTER TABLE "integration"."provider_variants" ADD CONSTRAINT "ck_provider_variants_1" CHECK (availability IN ('available','unavailable','unknown'));
ALTER TABLE "integration"."provider_mappings" ADD CONSTRAINT "ck_provider_mappings_1" CHECK (verification_state IN ('pending','verified','rejected'));
ALTER TABLE "integration"."provider_mappings" ADD CONSTRAINT "ck_provider_mappings_2" CHECK (region_match IN ('exact','compatible','unknown','mismatch'));
ALTER TABLE "integration"."provider_mappings" ADD CONSTRAINT "ck_provider_mappings_3" CHECK (input_match IN ('exact','compatible','unknown','mismatch'));
CREATE INDEX "p_ix_provider_mappings_1" ON "integration"."provider_mappings" ("internal_variant_id") WHERE active;
ALTER TABLE "integration"."provider_prices" ADD CONSTRAINT "ck_provider_prices_1" CHECK (cost_numeric>=0);
ALTER TABLE "integration"."provider_prices" ADD CONSTRAINT "ck_provider_prices_2" CHECK (fresh_until IS NULL OR fresh_until>observed_at);
ALTER TABLE "integration"."provider_price_history" ADD CONSTRAINT "ck_provider_price_history_1" CHECK (cost_numeric>=0);
ALTER TABLE "integration"."provider_routing_rules" ADD CONSTRAINT "ck_provider_routing_rules_1" CHECK (priority>=0);
ALTER TABLE "integration"."provider_routing_rules" ADD CONSTRAINT "ck_provider_routing_rules_2" CHECK (policy IN ('preferred','cost_guarded','manual_only','disabled'));
ALTER TABLE "integration"."provider_spending_limits" ADD CONSTRAINT "ck_provider_spending_limits_1" CHECK (limit_minor>=0);
ALTER TABLE "integration"."provider_spending_limits" ADD CONSTRAINT "ck_provider_spending_limits_2" CHECK (period IN ('daily','weekly','monthly','lifetime'));
ALTER TABLE "integration"."provider_spending_limits" ADD CONSTRAINT "ck_provider_spending_limits_3" CHECK (effective_until IS NULL OR effective_until>effective_from);
ALTER TABLE "integration"."provider_orders" ADD CONSTRAINT "ck_provider_orders_1" CHECK (cost_minor IS NULL OR cost_minor>=0);
ALTER TABLE "integration"."provider_orders" ADD CONSTRAINT "ck_provider_orders_2" CHECK (normalized_status IN ('queued','submitted','processing','unknown','completed','failed','cancelled','refunded'));
ALTER TABLE "integration"."provider_order_attempts" ADD CONSTRAINT "ck_provider_order_attempts_1" CHECK (attempt_number>0);
ALTER TABLE "integration"."provider_order_attempts" ADD CONSTRAINT "ck_provider_order_attempts_2" CHECK (outcome IN ('success','definitive_failure','ambiguous','rejected'));
ALTER TABLE "integration"."provider_order_events" ADD CONSTRAINT "ck_provider_order_events_1" CHECK (normalized_status IN ('queued','submitted','processing','unknown','completed','failed','cancelled','refunded'));
CREATE UNIQUE INDEX "p_uq_provider_order_events_1" ON "integration"."provider_order_events" ("provider_order_id", "source_event_id") WHERE source_event_id not null;
ALTER TABLE "integration"."provider_balance_snapshots" ADD CONSTRAINT "ck_provider_balance_snapshots_1" CHECK (balance_numeric>=0);
ALTER TABLE "integration"."provider_sync_runs" ADD CONSTRAINT "ck_provider_sync_runs_1" CHECK (sync_type IN ('catalog','balance','status'));
ALTER TABLE "integration"."provider_sync_runs" ADD CONSTRAINT "ck_provider_sync_runs_2" CHECK (status IN ('running','succeeded','partial','failed'));
ALTER TABLE "integration"."provider_sync_runs" ADD CONSTRAINT "ck_provider_sync_runs_3" CHECK (items_seen>=0);
ALTER TABLE "integration"."provider_sync_runs" ADD CONSTRAINT "ck_provider_sync_runs_4" CHECK (finished_at IS NULL OR finished_at>=started_at);
ALTER TABLE "integration"."provider_sync_items" ADD CONSTRAINT "ck_provider_sync_items_1" CHECK (outcome IN ('inserted','updated','unchanged','rejected','failed','missing'));
ALTER TABLE "integration"."provider_health" ADD CONSTRAINT "ck_provider_health_1" CHECK (state IN ('healthy','degraded','unavailable','unknown'));
ALTER TABLE "integration"."provider_health" ADD CONSTRAINT "ck_provider_health_2" CHECK (latency_ms IS NULL OR latency_ms>=0);
ALTER TABLE "support"."tickets" ADD CONSTRAINT "ck_tickets_1" CHECK (status IN ('open','waiting_customer','waiting_staff','resolved','closed'));
ALTER TABLE "support"."tickets" ADD CONSTRAINT "ck_tickets_2" CHECK (priority IN ('low','normal','high','urgent'));
ALTER TABLE "support"."ticket_messages" ADD CONSTRAINT "ck_ticket_messages_1" CHECK (author_type IN ('customer','staff','system'));
ALTER TABLE "support"."ticket_messages" ADD CONSTRAINT "ck_ticket_messages_2" CHECK (visibility IN ('public','internal'));
ALTER TABLE "support"."reviews" ADD CONSTRAINT "ck_reviews_1" CHECK (rating BETWEEN 1 AND 5);
ALTER TABLE "support"."reviews" ADD CONSTRAINT "ck_reviews_2" CHECK (status IN ('pending','published','rejected','hidden'));
ALTER TABLE "support"."review_images" ADD CONSTRAINT "ck_review_images_1" CHECK (sort_order>=0);
CREATE INDEX "p_ix_notifications_2" ON "notification"."notifications" ("user_id", "created_at" DESC) WHERE read_at IS NULL;
ALTER TABLE "notification"."templates" ADD CONSTRAINT "ck_templates_1" CHECK (channel IN ('in_app','email','line','push'));
ALTER TABLE "notification"."templates" ADD CONSTRAINT "ck_templates_2" CHECK (version>0);
ALTER TABLE "notification"."templates" ADD CONSTRAINT "ck_templates_3" CHECK (status IN ('draft','active','retired'));
ALTER TABLE "notification"."deliveries" ADD CONSTRAINT "ck_deliveries_1" CHECK (attempt_number>0);
ALTER TABLE "notification"."deliveries" ADD CONSTRAINT "ck_deliveries_2" CHECK (status IN ('queued','sent','delivered','failed','suppressed'));
ALTER TABLE "notification"."preferences" ADD CONSTRAINT "ck_preferences_1" CHECK (channel IN ('in_app','email','line','push'));
ALTER TABLE "audit"."events" ADD CONSTRAINT "ck_events_1" CHECK (actor_type IN ('user','system','provider'));
ALTER TABLE "audit"."events" ADD CONSTRAINT "ck_events_2" CHECK (outcome IN ('success','denied','failed'));
ALTER TABLE "audit"."event_changes" ADD CONSTRAINT "ck_event_changes_1" CHECK (redaction_class IN ('public','personal','sensitive','secret'));
ALTER TABLE "audit"."security_events" ADD CONSTRAINT "ck_security_events_1" CHECK (outcome IN ('success','denied','failed'));
ALTER TABLE "audit"."export_events" ADD CONSTRAINT "ck_export_events_1" CHECK (row_count IS NULL OR row_count>=0);
ALTER TABLE "audit"."export_events" ADD CONSTRAINT "ck_export_events_2" CHECK (outcome IN ('requested','completed','failed','denied'));
ALTER TABLE "system"."settings" ADD CONSTRAINT "ck_settings_1" CHECK (value_type IN ('string','integer','boolean','json','duration'));
ALTER TABLE "system"."feature_flags" ADD CONSTRAINT "ck_feature_flags_1" CHECK (rollout_percent BETWEEN 0 AND 100);
ALTER TABLE "system"."feature_flags" ADD CONSTRAINT "ck_feature_flags_2" CHECK (environment IN ('local','test','staging','production'));
ALTER TABLE "system"."approval_policies" ADD CONSTRAINT "ck_approval_policies_1" CHECK (threshold_minor IS NULL OR threshold_minor>=0);
ALTER TABLE "system"."approval_policies" ADD CONSTRAINT "ck_approval_policies_2" CHECK (required_approvals BETWEEN 1 AND 5);
ALTER TABLE "system"."approval_requests" ADD CONSTRAINT "ck_approval_requests_1" CHECK (octet_length(payload_digest)=32);
ALTER TABLE "system"."approval_requests" ADD CONSTRAINT "ck_approval_requests_2" CHECK (status IN ('pending','approved','rejected','expired','executed'));
ALTER TABLE "system"."approval_requests" ADD CONSTRAINT "ck_approval_requests_3" CHECK (expires_at>created_at);
ALTER TABLE "system"."approval_decisions" ADD CONSTRAINT "ck_approval_decisions_1" CHECK (step>0);
ALTER TABLE "system"."approval_decisions" ADD CONSTRAINT "ck_approval_decisions_2" CHECK (decision IN ('approve','reject'));
ALTER TABLE "system"."outbox_events" ADD CONSTRAINT "ck_outbox_events_1" CHECK (attempts>=0);
CREATE INDEX "p_ix_outbox_events_1" ON "system"."outbox_events" ("available_at", "id") WHERE dispatched_at IS NULL;
ALTER TABLE "system"."inbox_events" ADD CONSTRAINT "ck_inbox_events_1" CHECK (processing_status IN ('received','verified','processed','rejected','failed'));
ALTER TABLE "system"."inbox_events" ADD CONSTRAINT "ck_inbox_events_2" CHECK (octet_length(payload_digest)=32);
CREATE UNIQUE INDEX "p_uq_inbox_events_1" ON "system"."inbox_events" ("provider_account_id", "source_event_id") WHERE provider_account_id IS NOT NULL;
CREATE UNIQUE INDEX "p_uq_inbox_events_2" ON "system"."inbox_events" ("source", "source_event_id") WHERE provider_account_id IS NULL;
ALTER TABLE "system"."idempotency_keys" ADD CONSTRAINT "ck_idempotency_keys_1" CHECK (principal_type IN ('user','service','provider'));
ALTER TABLE "system"."idempotency_keys" ADD CONSTRAINT "ck_idempotency_keys_2" CHECK (octet_length(request_digest)=32);
ALTER TABLE "system"."scheduled_jobs" ADD CONSTRAINT "ck_scheduled_jobs_1" CHECK (timezone<>'');
ALTER TABLE "system"."scheduled_jobs" ADD CONSTRAINT "ck_scheduled_jobs_2" CHECK (schedule<>'');

-- Grant runtime access table by table. No runtime DDL or broad default privileges.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'socialone_app') THEN RAISE EXCEPTION 'socialone_app role must exist before applying this migration'; END IF;
  IF current_user <> 'socialone_migrator' THEN RAISE EXCEPTION 'initial schema migration must run as socialone_migrator'; END IF;
END $$;
REVOKE ALL ON SCHEMA "access" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "access" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "access" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "access" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "audit" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "audit" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "audit" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "audit" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "catalog" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "catalog" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "catalog" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "catalog" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "commerce" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "commerce" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "commerce" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "commerce" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "content" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "content" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "content" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "content" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "digital" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "digital" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "digital" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "digital" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "finance" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "finance" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "finance" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "finance" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "game" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "game" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "game" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "game" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "identity" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "identity" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "identity" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "identity" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "integration" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "integration" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "integration" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "integration" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "marketplace" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "marketplace" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "marketplace" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "marketplace" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "master" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "master" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "master" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "master" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "media" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "media" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "media" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "media" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "notification" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "notification" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "notification" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "notification" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "social" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "social" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "social" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "social" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "support" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "support" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "support" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "support" FROM PUBLIC, socialone_app;
REVOKE ALL ON SCHEMA "system" FROM PUBLIC;
REVOKE CREATE ON SCHEMA "system" FROM socialone_app, PUBLIC;
GRANT USAGE ON SCHEMA "system" TO socialone_app;
REVOKE ALL ON ALL TABLES IN SCHEMA "system" FROM PUBLIC, socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "master"."brands" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "master"."brand_types" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "master"."brand_type_links" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "master"."category_types" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "master"."categories" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "master"."countries" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "master"."currencies" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "master"."languages" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "master"."units" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "master"."tags" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "media"."assets" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "media"."asset_variants" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "identity"."users" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "identity"."user_profiles" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "identity"."user_credentials" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "identity"."user_sessions" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "identity"."user_addresses" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "identity"."user_preferences" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "identity"."verification_challenges" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "identity"."mfa_methods" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "identity"."mfa_recovery_codes" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "identity"."user_status_history" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "identity"."user_consents" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "identity"."user_deletion_requests" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "access"."roles" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "access"."permissions" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "access"."user_roles" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "access"."role_permissions" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "access"."invitations" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "catalog"."markets" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "catalog"."products" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "catalog"."product_variants" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "catalog"."product_categories" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "catalog"."product_images" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "catalog"."product_tags" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "catalog"."prices" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "catalog"."price_history" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "catalog"."pricing_rules" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "catalog"."input_schemas" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "catalog"."input_schema_fields" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "catalog"."inventory_items" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "catalog"."inventory_movements" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "game"."game_details" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "game"."game_servers" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "game"."variant_details" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "social"."service_details" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "social"."variant_details" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "digital"."membership_details" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "digital"."mobile_details" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "digital"."prepaid_details" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "digital"."delivery_codes" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "marketplace"."listings" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "marketplace"."listing_details" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "marketplace"."listing_images" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "marketplace"."listing_contacts" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "marketplace"."listing_reports" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "marketplace"."gear_details" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "marketplace"."affiliate_programs" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "marketplace"."affiliate_offers" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "marketplace"."affiliate_clicks" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "marketplace"."affiliate_conversions" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "content"."activities" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "content"."activity_assets" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "content"."activity_targets" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "content"."activity_placements" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "content"."promotions" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "content"."promotion_conditions" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "content"."promotion_products" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "content"."promotion_redemptions" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "commerce"."carts" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "commerce"."cart_items" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "commerce"."orders" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "commerce"."order_items" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "commerce"."order_status_history" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "commerce"."order_addresses" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "commerce"."fulfillments" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "commerce"."receipts" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "commerce"."favorites" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "finance"."wallets" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "finance"."ledger_accounts" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "finance"."ledger_transactions" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "finance"."ledger_entries" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "finance"."payment_methods" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "finance"."payment_intents" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "finance"."payment_transactions" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "finance"."refunds" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "finance"."reconciliation_runs" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "finance"."reconciliation_items" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."providers" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_accounts" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_api_versions" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_credentials" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_capabilities" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_products" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_variants" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_mappings" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_prices" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "integration"."provider_price_history" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_routing_rules" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_spending_limits" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_orders" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "integration"."provider_order_attempts" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "integration"."provider_order_events" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "integration"."provider_balance_snapshots" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_sync_runs" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "integration"."provider_sync_items" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "integration"."provider_health" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "support"."tickets" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "support"."ticket_messages" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "support"."ticket_attachments" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "support"."reviews" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "support"."review_images" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "notification"."notifications" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "notification"."templates" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "notification"."deliveries" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "notification"."preferences" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "audit"."events" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "audit"."event_changes" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "audit"."activity_events" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "audit"."security_events" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "audit"."export_events" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "system"."settings" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "system"."feature_flags" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "system"."approval_policies" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "system"."approval_requests" TO socialone_app;
GRANT SELECT, INSERT ON TABLE "system"."approval_decisions" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "system"."outbox_events" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "system"."inbox_events" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "system"."idempotency_keys" TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "system"."scheduled_jobs" TO socialone_app;

-- Financial invariant: posted/reversed journals are balanced per currency and match account scope.
CREATE OR REPLACE FUNCTION system.enforce_ledger_integrity() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, finance, system
AS $$
DECLARE
  target_id uuid;
  journal_status text;
  journal_currency text;
  journal_scope text;
  line_count bigint;
  debit_total numeric;
  credit_total numeric;
BEGIN
  IF TG_TABLE_NAME = 'ledger_transactions' THEN
    IF TG_OP = 'DELETE' THEN target_id := OLD.id; ELSE target_id := NEW.id; END IF;
  ELSE
    IF TG_OP = 'DELETE' THEN target_id := OLD.transaction_id; ELSE target_id := NEW.transaction_id; END IF;
  END IF;
  SELECT status, currency_code, ledger_scope
    INTO journal_status, journal_currency, journal_scope
    FROM finance.ledger_transactions WHERE id = target_id;
  IF NOT FOUND OR journal_status = 'draft' THEN RETURN NULL; END IF;
  SELECT count(*),
         COALESCE(sum(amount_minor) FILTER (WHERE entry_side = 'debit'), 0),
         COALESCE(sum(amount_minor) FILTER (WHERE entry_side = 'credit'), 0)
    INTO line_count, debit_total, credit_total
    FROM finance.ledger_entries WHERE transaction_id = target_id;
  IF line_count < 2 OR debit_total <> credit_total THEN
    RAISE EXCEPTION 'posted ledger transaction % is not balanced', target_id USING ERRCODE = '23514';
  END IF;
  IF EXISTS (
    SELECT 1 FROM finance.ledger_entries e
    JOIN finance.ledger_accounts a ON a.id = e.account_id
    WHERE e.transaction_id = target_id
      AND (e.currency_code <> journal_currency OR a.currency_code <> journal_currency OR a.ledger_scope <> journal_scope)
  ) THEN
    RAISE EXCEPTION 'posted ledger transaction % has currency or scope mismatch', target_id USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE OR REPLACE FUNCTION system.guard_posted_ledger_mutation() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, finance, system
AS $$
DECLARE parent_status text;
BEGIN
  IF TG_TABLE_NAME = 'ledger_transactions' THEN
    IF OLD.status IN ('posted', 'reversed') THEN
      RAISE EXCEPTION 'posted ledger transactions are immutable' USING ERRCODE = '55000';
    END IF;
  ELSE
    SELECT status INTO parent_status FROM finance.ledger_transactions WHERE id = OLD.transaction_id;
    IF parent_status IN ('posted', 'reversed') THEN
      RAISE EXCEPTION 'entries of posted ledger transactions are immutable' USING ERRCODE = '55000';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE CONSTRAINT TRIGGER ledger_transaction_integrity
AFTER INSERT OR UPDATE ON finance.ledger_transactions
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION system.enforce_ledger_integrity();
CREATE CONSTRAINT TRIGGER ledger_entry_integrity
AFTER INSERT OR UPDATE OR DELETE ON finance.ledger_entries
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION system.enforce_ledger_integrity();
CREATE TRIGGER ledger_transaction_immutable
BEFORE UPDATE OR DELETE ON finance.ledger_transactions
FOR EACH ROW EXECUTE FUNCTION system.guard_posted_ledger_mutation();
CREATE TRIGGER ledger_entry_immutable
BEFORE UPDATE OR DELETE ON finance.ledger_entries
FOR EACH ROW EXECUTE FUNCTION system.guard_posted_ledger_mutation();
REVOKE ALL ON FUNCTION system.enforce_ledger_integrity() FROM PUBLIC, socialone_app;
REVOKE ALL ON FUNCTION system.guard_posted_ledger_mutation() FROM PUBLIC, socialone_app;
