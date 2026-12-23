"""Shared reference, media, identity and RBAC tables for the 17-schema target.

Additional domain tables are introduced by later, independently reviewed Alembic
revisions. The existing V4 public-schema migration history remains intact.
"""

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    SmallInteger,
    String,
    Table,
    Text,
    UniqueConstraint,
    text,
    func,
)
from sqlalchemy.dialects.postgresql import BYTEA, JSONB, UUID

schemas = (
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

metadata = MetaData(
    naming_convention={
        "ix": "ix_%(table_name)s_%(column_0_name)s",
        "uq": "uq_%(table_name)s_%(column_0_name)s",
        "ck": "ck_%(table_name)s_%(constraint_name)s",
        "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
        "pk": "pk_%(table_name)s",
    }
)


def _id() -> Column:
    return Column(
        "id",
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=func.gen_random_uuid(),
    )


def _created_at() -> Column:
    return Column("created_at", DateTime(timezone=True), nullable=False, server_default=func.now())


def _updated_at() -> Column:
    return Column(
        "updated_at",
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )


def _fk(target: str, name: str, *, ondelete: str = "RESTRICT", use_alter: bool = False) -> ForeignKey:
    return ForeignKey(target, name=name, ondelete=ondelete, use_alter=use_alter)


def entity(name: str, schema: str, *columns: Column, constraints=(), indexes=()) -> Table:
    return Table(
        name,
        metadata,
        _id(),
        *columns,
        _created_at(),
        _updated_at(),
        *constraints,
        *indexes,
        schema=schema,
    )


def event(name: str, schema: str, *columns: Column, constraints=(), indexes=()) -> Table:
    return Table(
        name,
        metadata,
        _id(),
        *columns,
        _created_at(),
        *constraints,
        *indexes,
        schema=schema,
    )


# Shared master data. Codes remain attributes and are not duplicated as tables
# per market, locale or provider.
brands = entity(
    "brands",
    "master",
    Column("code", Text, nullable=False),
    Column("name", Text, nullable=False),
    Column("parent_brand_id", UUID(as_uuid=True), _fk("master.brands.id", "fk_brands_parent_brand")),
    Column(
        "logo_asset_id",
        UUID(as_uuid=True),
        _fk("media.assets.id", "fk_brands_logo_asset", use_alter=True),
    ),
    Column("status", Text, nullable=False, server_default=text("'active'")),
    constraints=(
        UniqueConstraint("code", name="uq_brands_code"),
        CheckConstraint("status IN ('active','inactive','retired')", name="brands_status"),
    ),
    indexes=(Index("ix_brands_parent_brand_id", "parent_brand_id"),),
)

brand_types = entity(
    "brand_types",
    "master",
    Column("code", Text, nullable=False),
    Column("name", Text, nullable=False),
    Column("description", Text),
    constraints=(UniqueConstraint("code", name="uq_brand_types_code"),),
)

brand_type_links = Table(
    "brand_type_links",
    metadata,
    Column("brand_id", UUID(as_uuid=True), _fk("master.brands.id", "fk_brand_type_links_brand"), primary_key=True),
    Column("brand_type_id", UUID(as_uuid=True), _fk("master.brand_types.id", "fk_brand_type_links_type"), primary_key=True),
    _created_at(),
    Index("ix_brand_type_links_type_brand", "brand_type_id", "brand_id"),
    schema="master",
)

category_types = entity(
    "category_types",
    "master",
    Column("code", Text, nullable=False),
    Column("name", Text, nullable=False),
    Column("description", Text),
    constraints=(UniqueConstraint("code", name="uq_category_types_code"),),
)

categories = entity(
    "categories",
    "master",
    Column("category_type_id", UUID(as_uuid=True), _fk("master.category_types.id", "fk_categories_type"), nullable=False),
    Column("parent_id", UUID(as_uuid=True), _fk("master.categories.id", "fk_categories_parent")),
    Column("code", Text, nullable=False),
    Column("name", Text, nullable=False),
    Column("slug", Text, nullable=False),
    Column("sort_order", Integer, nullable=False, server_default=text("0")),
    Column("active", Boolean, nullable=False, server_default=text("true")),
    constraints=(
        UniqueConstraint("category_type_id", "code", name="uq_categories_type_code"),
        UniqueConstraint("category_type_id", "slug", name="uq_categories_type_slug"),
        CheckConstraint("sort_order >= 0", name="categories_sort_order_nonnegative"),
    ),
    indexes=(Index("ix_categories_parent_id", "parent_id"),),
)

countries = entity(
    "countries",
    "master",
    Column("code", String(2), nullable=False),
    Column("name", Text, nullable=False),
    Column("active", Boolean, nullable=False, server_default=text("true")),
    constraints=(
        UniqueConstraint("code", name="uq_countries_code"),
        CheckConstraint("code ~ '^[A-Z]{2}$'", name="countries_code_iso_alpha2"),
    ),
)

currencies = entity(
    "currencies",
    "master",
    Column("code", String(3), nullable=False),
    Column("name", Text, nullable=False),
    Column("minor_unit", SmallInteger, nullable=False),
    Column("active", Boolean, nullable=False, server_default=text("true")),
    constraints=(
        UniqueConstraint("code", name="uq_currencies_code"),
        CheckConstraint("code ~ '^[A-Z]{3}$'", name="currencies_code_iso_alpha3"),
        CheckConstraint("minor_unit BETWEEN 0 AND 4", name="currencies_minor_unit_range"),
    ),
)

languages = entity(
    "languages",
    "master",
    Column("locale", Text, nullable=False),
    Column("name", Text, nullable=False),
    Column("native_name", Text, nullable=False),
    Column("active", Boolean, nullable=False, server_default=text("true")),
    constraints=(UniqueConstraint("locale", name="uq_languages_locale"),),
)

units = entity(
    "units",
    "master",
    Column("code", Text, nullable=False),
    Column("name", Text, nullable=False),
    Column("quantity_scale", SmallInteger, nullable=False, server_default=text("0")),
    constraints=(
        UniqueConstraint("code", name="uq_units_code"),
        CheckConstraint("quantity_scale BETWEEN 0 AND 8", name="units_quantity_scale_range"),
    ),
)

tags = entity(
    "tags",
    "master",
    Column("slug", Text, nullable=False),
    Column("label", Text, nullable=False),
    Column("tag_type", Text, nullable=False, server_default=text("'general'")),
    constraints=(UniqueConstraint("tag_type", "slug", name="uq_tags_type_slug"),),
)


# Media metadata is shared by all product/content domains; bytes remain in
# object storage and the database stores references and content hashes.
assets = entity(
    "assets",
    "media",
    Column("storage_key", Text, nullable=False),
    Column("bucket", Text, nullable=False),
    Column("mime_type", Text, nullable=False),
    Column("byte_size", BigInteger, nullable=False),
    Column("sha256", BYTEA, nullable=False),
    Column("visibility", Text, nullable=False),
    Column(
        "uploader_id",
        UUID(as_uuid=True),
        _fk("identity.users.id", "fk_assets_uploader", use_alter=True),
    ),
    Column("scan_status", Text, nullable=False, server_default=text("'pending'")),
    Column("rights_status", Text, nullable=False, server_default=text("'unknown'")),
    Column("alt_text", Text),
    Column("metadata", JSONB),
    constraints=(
        UniqueConstraint("bucket", "storage_key", name="uq_assets_bucket_storage_key"),
        UniqueConstraint("sha256", "bucket", name="uq_assets_hash_bucket"),
        CheckConstraint("byte_size >= 0", name="assets_byte_size_nonnegative"),
        CheckConstraint("octet_length(sha256) = 32", name="assets_sha256_length"),
        CheckConstraint("visibility IN ('public','private')", name="assets_visibility"),
        CheckConstraint("scan_status IN ('pending','clean','blocked','error')", name="assets_scan_status"),
    ),
    indexes=(
        Index("ix_assets_uploader_created", "uploader_id", "created_at"),
        Index("ix_assets_scan_created", "scan_status", "created_at"),
    ),
)

asset_variants = entity(
    "asset_variants",
    "media",
    Column("asset_id", UUID(as_uuid=True), _fk("media.assets.id", "fk_asset_variants_asset"), nullable=False),
    Column("variant_key", Text, nullable=False),
    Column("storage_key", Text, nullable=False),
    Column("mime_type", Text, nullable=False),
    Column("byte_size", BigInteger, nullable=False),
    Column("width", Integer),
    Column("height", Integer),
    constraints=(
        UniqueConstraint("asset_id", "variant_key", name="uq_asset_variants_asset_key"),
        CheckConstraint("byte_size >= 0", name="asset_variants_byte_size_nonnegative"),
        CheckConstraint("width IS NULL OR width > 0", name="asset_variants_width_positive"),
        CheckConstraint("height IS NULL OR height > 0", name="asset_variants_height_positive"),
    ),
)


# One account identity serves customers, staff and administrators. Credentials,
# sessions and audit history remain separate records with restrictive deletion.
users = entity(
    "users",
    "identity",
    Column("email_normalized", Text, nullable=False),
    Column("username_normalized", Text),
    Column("status", Text, nullable=False, server_default=text("'pending'")),
    Column("email_verified_at", DateTime(timezone=True)),
    Column("phone_verified_at", DateTime(timezone=True)),
    Column("last_login_at", DateTime(timezone=True)),
    Column("row_version", Integer, nullable=False, server_default=text("1")),
    constraints=(
        UniqueConstraint("email_normalized", name="uq_users_email_normalized"),
        UniqueConstraint("username_normalized", name="uq_users_username_normalized"),
        CheckConstraint("email_normalized = lower(btrim(email_normalized))", name="users_email_normalized"),
        CheckConstraint("email_normalized ~ '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$'", name="users_email_format"),
        CheckConstraint("username_normalized IS NULL OR username_normalized = lower(btrim(username_normalized))", name="users_username_normalized"),
        CheckConstraint("status IN ('pending','active','suspended','deletion_pending','deleted')", name="users_status"),
        CheckConstraint("row_version > 0", name="users_row_version_positive"),
    ),
    indexes=(Index("ix_users_status_created", "status", "created_at"),),
)

user_profiles = entity(
    "user_profiles",
    "identity",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_user_profiles_user"), nullable=False),
    Column("display_name", Text, nullable=False),
    Column("phone_e164", Text),
    Column("avatar_asset_id", UUID(as_uuid=True), _fk("media.assets.id", "fk_user_profiles_avatar")),
    Column("birth_date", Date),
    Column("country_code", String(2), _fk("master.countries.code", "fk_user_profiles_country")),
    constraints=(
        UniqueConstraint("user_id", name="uq_user_profiles_user"),
        CheckConstraint("phone_e164 IS NULL OR phone_e164 ~ '^\\+[1-9][0-9]{6,14}$'", name="user_profiles_phone_e164"),
    ),
)

user_credentials = entity(
    "user_credentials",
    "identity",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_user_credentials_user"), nullable=False),
    Column("password_hash", Text, nullable=False),
    Column("credential_version", Integer, nullable=False, server_default=text("1")),
    Column("password_changed_at", DateTime(timezone=True), nullable=False, server_default=func.now()),
    constraints=(
        UniqueConstraint("user_id", name="uq_user_credentials_user"),
        CheckConstraint("credential_version > 0", name="user_credentials_version_positive"),
    ),
)

user_sessions = entity(
    "user_sessions",
    "identity",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_user_sessions_user", ondelete="CASCADE"), nullable=False),
    Column("token_hash", BYTEA, nullable=False),
    Column("context", Text, nullable=False),
    Column("auth_strength", Text, nullable=False),
    Column("expires_at", DateTime(timezone=True), nullable=False),
    Column("revoked_at", DateTime(timezone=True)),
    Column("last_seen_at", DateTime(timezone=True)),
    constraints=(
        UniqueConstraint("token_hash", name="uq_user_sessions_token_hash"),
        CheckConstraint("expires_at > created_at", name="user_sessions_expiry_after_creation"),
        CheckConstraint("auth_strength IN ('password','mfa','passkey')", name="user_sessions_auth_strength"),
    ),
    indexes=(
        Index("ix_user_sessions_user_expiry", "user_id", "expires_at"),
        Index("ix_user_sessions_active_expiry", "expires_at", postgresql_where=text("revoked_at IS NULL")),
    ),
)

user_addresses = entity(
    "user_addresses",
    "identity",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_user_addresses_user"), nullable=False),
    Column("label", Text),
    Column("recipient", Text, nullable=False),
    Column("phone_e164", Text),
    Column("line1", Text, nullable=False),
    Column("line2", Text),
    Column("city", Text, nullable=False),
    Column("region", Text),
    Column("postal_code", Text),
    Column("country_code", String(2), _fk("master.countries.code", "fk_user_addresses_country"), nullable=False),
    Column("is_default", Boolean, nullable=False, server_default=text("false")),
    constraints=(
        CheckConstraint("phone_e164 IS NULL OR phone_e164 ~ '^\\+[1-9][0-9]{6,14}$'", name="user_addresses_phone_e164"),
    ),
    indexes=(
        Index("uq_user_addresses_default", "user_id", unique=True, postgresql_where=text("is_default")),
        Index("ix_user_addresses_user_created", "user_id", "created_at"),
    ),
)

user_preferences = entity(
    "user_preferences",
    "identity",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_user_preferences_user"), nullable=False),
    Column("locale", Text, _fk("master.languages.locale", "fk_user_preferences_locale"), nullable=False),
    Column("theme", Text, nullable=False, server_default=text("'system'")),
    Column("timezone", Text, nullable=False, server_default=text("'UTC'")),
    Column("preferences", JSONB, nullable=False, server_default=text("'{}'::jsonb")),
    constraints=(
        UniqueConstraint("user_id", name="uq_user_preferences_user"),
        CheckConstraint("theme IN ('light','dark','system')", name="user_preferences_theme"),
    ),
    indexes=(Index("ix_user_preferences_locale", "locale"),),
)

verification_challenges = entity(
    "verification_challenges",
    "identity",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_verification_challenges_user", ondelete="CASCADE"), nullable=False),
    Column("challenge_type", Text, nullable=False),
    Column("token_hash", BYTEA, nullable=False),
    Column("expires_at", DateTime(timezone=True), nullable=False),
    Column("consumed_at", DateTime(timezone=True)),
    Column("attempt_count", SmallInteger, nullable=False, server_default=text("0")),
    Column("max_attempts", SmallInteger, nullable=False, server_default=text("5")),
    constraints=(
        UniqueConstraint("token_hash", name="uq_verification_challenges_token_hash"),
        CheckConstraint("challenge_type IN ('email_verify','password_reset')", name="verification_challenges_type"),
        CheckConstraint("attempt_count >= 0", name="verification_challenges_attempt_count"),
        CheckConstraint("max_attempts BETWEEN 1 AND 20", name="verification_challenges_max_attempts"),
    ),
    indexes=(Index("ix_verification_challenges_user_type_expiry", "user_id", "challenge_type", "expires_at"),),
)

mfa_methods = entity(
    "mfa_methods",
    "identity",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_mfa_methods_user"), nullable=False),
    Column("method_type", Text, nullable=False),
    Column("label", Text),
    Column("secret_ciphertext", BYTEA),
    Column("public_key", BYTEA),
    Column("credential_id", BYTEA),
    Column("enabled_at", DateTime(timezone=True)),
    Column("last_used_at", DateTime(timezone=True)),
    constraints=(
        UniqueConstraint("credential_id", name="uq_mfa_methods_credential_id"),
        CheckConstraint("method_type IN ('totp','webauthn')", name="mfa_methods_type"),
        CheckConstraint("(method_type='totp' AND secret_ciphertext IS NOT NULL) OR (method_type='webauthn' AND public_key IS NOT NULL AND credential_id IS NOT NULL)", name="mfa_methods_required_material"),
    ),
    indexes=(Index("ix_mfa_methods_user_enabled", "user_id", "enabled_at"),),
)

mfa_recovery_codes = event(
    "mfa_recovery_codes",
    "identity",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_mfa_recovery_codes_user", ondelete="CASCADE"), nullable=False),
    Column("code_hash", BYTEA, nullable=False),
    Column("consumed_at", DateTime(timezone=True)),
    constraints=(UniqueConstraint("user_id", "code_hash", name="uq_mfa_recovery_codes_user_hash"),),
    indexes=(Index("ix_mfa_recovery_codes_user_consumed", "user_id", "consumed_at"),),
)

user_status_history = event(
    "user_status_history",
    "identity",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_user_status_history_user"), nullable=False),
    Column("old_status", Text),
    Column("new_status", Text, nullable=False),
    Column("reason", Text, nullable=False),
    Column("actor_user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_user_status_history_actor")),
    constraints=(
        CheckConstraint("old_status IS NULL OR old_status IN ('pending','active','suspended','deletion_pending','deleted')", name="user_status_history_old_status"),
        CheckConstraint("new_status IN ('pending','active','suspended','deletion_pending','deleted')", name="user_status_history_new_status"),
    ),
    indexes=(Index("ix_user_status_history_user_created", "user_id", "created_at"),),
)

user_consents = event(
    "user_consents",
    "identity",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_user_consents_user"), nullable=False),
    Column("purpose", Text, nullable=False),
    Column("policy_version", Text, nullable=False),
    Column("decision", Text, nullable=False),
    Column("recorded_at", DateTime(timezone=True), nullable=False, server_default=func.now()),
    Column("source", Text, nullable=False),
    constraints=(CheckConstraint("decision IN ('granted','withdrawn','declined')", name="user_consents_decision"),),
    indexes=(Index("ix_user_consents_user_purpose_recorded", "user_id", "purpose", "recorded_at"),),
)

user_deletion_requests = entity(
    "user_deletion_requests",
    "identity",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_user_deletion_requests_user"), nullable=False),
    Column("requested_at", DateTime(timezone=True), nullable=False, server_default=func.now()),
    Column("due_at", DateTime(timezone=True), nullable=False),
    Column("status", Text, nullable=False, server_default=text("'requested'")),
    Column("completed_at", DateTime(timezone=True)),
    Column("reason_code", Text),
    constraints=(
        CheckConstraint("due_at >= requested_at", name="user_deletion_requests_due_after_request"),
        CheckConstraint("status IN ('requested','reviewing','rejected','completed')", name="user_deletion_requests_status"),
    ),
    indexes=(
        Index("uq_user_deletion_requests_open", "user_id", unique=True, postgresql_where=text("status IN ('requested','reviewing')")),
        Index("ix_user_deletion_requests_status_due", "status", "due_at"),
    ),
)


# Shared RBAC: staff/admin are users with roles, never a second identity table.
roles = entity(
    "roles",
    "access",
    Column("code", Text, nullable=False),
    Column("name", Text, nullable=False),
    Column("description", Text),
    Column("is_system", Boolean, nullable=False, server_default=text("false")),
    constraints=(UniqueConstraint("code", name="uq_roles_code"),),
)

permissions = entity(
    "permissions",
    "access",
    Column("key", Text, nullable=False),
    Column("description", Text, nullable=False),
    Column("resource", Text, nullable=False),
    Column("operation", Text, nullable=False),
    constraints=(
        UniqueConstraint("key", name="uq_permissions_key"),
        UniqueConstraint("resource", "operation", name="uq_permissions_resource_operation"),
    ),
)

user_roles = entity(
    "user_roles",
    "access",
    Column("user_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_user_roles_user"), nullable=False),
    Column("role_id", UUID(as_uuid=True), _fk("access.roles.id", "fk_user_roles_role"), nullable=False),
    Column("granted_by", UUID(as_uuid=True), _fk("identity.users.id", "fk_user_roles_grantor")),
    Column("valid_from", DateTime(timezone=True), nullable=False, server_default=func.now()),
    Column("valid_until", DateTime(timezone=True)),
    Column("revoked_at", DateTime(timezone=True)),
    constraints=(
        UniqueConstraint("user_id", "role_id", "valid_from", name="uq_user_roles_grant_instance"),
        CheckConstraint("valid_until IS NULL OR valid_until > valid_from", name="user_roles_validity_window"),
    ),
    indexes=(
        Index("ix_user_roles_user_active", "user_id", "revoked_at", "valid_until"),
        Index("ix_user_roles_role_user", "role_id", "user_id"),
    ),
)

role_permissions = Table(
    "role_permissions",
    metadata,
    Column("role_id", UUID(as_uuid=True), _fk("access.roles.id", "fk_role_permissions_role"), primary_key=True),
    Column("permission_id", UUID(as_uuid=True), _fk("access.permissions.id", "fk_role_permissions_permission"), primary_key=True),
    Column("granted_by", UUID(as_uuid=True), _fk("identity.users.id", "fk_role_permissions_grantor")),
    _created_at(),
    Index("ix_role_permissions_permission_role", "permission_id", "role_id"),
    schema="access",
)

invitations = entity(
    "invitations",
    "access",
    Column("email_normalized", Text, nullable=False),
    Column("role_id", UUID(as_uuid=True), _fk("access.roles.id", "fk_invitations_role"), nullable=False),
    Column("invited_by", UUID(as_uuid=True), _fk("identity.users.id", "fk_invitations_inviter"), nullable=False),
    Column("token_hash", BYTEA, nullable=False),
    Column("expires_at", DateTime(timezone=True), nullable=False),
    Column("accepted_at", DateTime(timezone=True)),
    Column("revoked_at", DateTime(timezone=True)),
    constraints=(
        UniqueConstraint("token_hash", name="uq_invitations_token_hash"),
        CheckConstraint("email_normalized = lower(btrim(email_normalized))", name="invitations_email_normalized"),
        CheckConstraint("expires_at > created_at", name="invitations_expiry_after_creation"),
    ),
    indexes=(Index("ix_invitations_email_expiry", "email_normalized", "expires_at"),),
)


# Close a metadata-level cycle after all four foundation schemas are defined.
__all__ = ["metadata", "schemas"]
