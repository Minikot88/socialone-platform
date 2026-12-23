"""Operational integrity primitives shared by commerce and provider domains."""

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import BYTEA, JSONB, UUID

from app.models.core import _fk, entity, event


settings = entity(
    "settings",
    "system",
    Column("key", Text, nullable=False),
    Column("value", JSONB, nullable=False),
    Column("value_type", Text, nullable=False),
    Column("description", Text),
    Column("updated_by", UUID(as_uuid=True), _fk("identity.users.id", "fk_settings_updater")),
    constraints=(
        UniqueConstraint("key", name="uq_settings_key"),
        CheckConstraint("value_type IN ('string','integer','boolean','json','duration')", name="settings_value_type"),
    ),
    indexes=(Index("ix_settings_updated_by", "updated_by"),),
)

feature_flags = entity(
    "feature_flags",
    "system",
    Column("key", Text, nullable=False),
    Column("enabled", Boolean, nullable=False, server_default=text("false")),
    Column("environment", Text, nullable=False),
    Column("rollout_percent", SmallInteger, nullable=False, server_default=text("0")),
    Column("config", JSONB, nullable=False, server_default=text("'{}'::jsonb")),
    Column("updated_by", UUID(as_uuid=True), _fk("identity.users.id", "fk_feature_flags_updater")),
    constraints=(
        UniqueConstraint("key", "environment", name="uq_feature_flags_key_environment"),
        CheckConstraint("rollout_percent BETWEEN 0 AND 100", name="feature_flags_rollout_range"),
        CheckConstraint("environment IN ('local','test','staging','production')", name="feature_flags_environment"),
    ),
    indexes=(Index("ix_feature_flags_updated_by", "updated_by"),),
)

approval_policies = entity(
    "approval_policies",
    "system",
    Column("operation", Text, nullable=False),
    Column("threshold_minor", BigInteger),
    Column("currency_code", Text, _fk("master.currencies.code", "fk_approval_policies_currency")),
    Column("required_approvals", SmallInteger, nullable=False, server_default=text("1")),
    Column("owner_only", Boolean, nullable=False, server_default=text("false")),
    Column("active", Boolean, nullable=False, server_default=text("true")),
    constraints=(
        UniqueConstraint("operation", name="uq_approval_policies_operation"),
        CheckConstraint("threshold_minor IS NULL OR threshold_minor >= 0", name="approval_policies_threshold_nonnegative"),
        CheckConstraint("required_approvals BETWEEN 1 AND 5", name="approval_policies_required_count"),
    ),
)

approval_requests = entity(
    "approval_requests",
    "system",
    Column("operation", Text, nullable=False),
    Column("requested_by", UUID(as_uuid=True), _fk("identity.users.id", "fk_approval_requests_requester"), nullable=False),
    Column("payload_digest", BYTEA, nullable=False),
    Column("payload_redacted", JSONB, nullable=False),
    Column("expires_at", DateTime(timezone=True), nullable=False),
    Column("status", Text, nullable=False, server_default=text("'pending'")),
    Column("executed_at", DateTime(timezone=True)),
    Column("result_ref", Text),
    constraints=(
        CheckConstraint("octet_length(payload_digest) = 32", name="approval_requests_digest_length"),
        CheckConstraint("status IN ('pending','approved','rejected','expired','executed')", name="approval_requests_status"),
        CheckConstraint("expires_at > created_at", name="approval_requests_expiry_after_creation"),
    ),
    indexes=(
        Index("ix_approval_requests_status_expiry", "status", "expires_at"),
        Index("ix_approval_requests_requester_created", "requested_by", "created_at"),
    ),
)

approval_decisions = event(
    "approval_decisions",
    "system",
    Column("approval_request_id", UUID(as_uuid=True), _fk("system.approval_requests.id", "fk_approval_decisions_request"), nullable=False),
    Column("approver_id", UUID(as_uuid=True), _fk("identity.users.id", "fk_approval_decisions_approver"), nullable=False),
    Column("step", SmallInteger, nullable=False),
    Column("decision", Text, nullable=False),
    Column("reason", Text, nullable=False),
    constraints=(
        UniqueConstraint("approval_request_id", "step", name="uq_approval_decisions_request_step"),
        UniqueConstraint("approval_request_id", "approver_id", name="uq_approval_decisions_request_approver"),
        CheckConstraint("step > 0", name="approval_decisions_step_positive"),
        CheckConstraint("decision IN ('approve','reject')", name="approval_decisions_value"),
    ),
    indexes=(Index("ix_approval_decisions_approver_created", "approver_id", "created_at"),),
)

outbox_events = entity(
    "outbox_events",
    "system",
    Column("event_key", Text, nullable=False),
    Column("aggregate_type", Text, nullable=False),
    Column("aggregate_id", UUID(as_uuid=True), nullable=False),
    Column("event_type", Text, nullable=False),
    Column("payload", JSONB, nullable=False),
    Column("occurred_at", DateTime(timezone=True), nullable=False, server_default=func.now()),
    Column("available_at", DateTime(timezone=True), nullable=False, server_default=func.now()),
    Column("attempts", Integer, nullable=False, server_default=text("0")),
    Column("dispatched_at", DateTime(timezone=True)),
    Column("last_error_redacted", Text),
    constraints=(
        UniqueConstraint("event_key", name="uq_outbox_events_event_key"),
        CheckConstraint("attempts >= 0", name="outbox_events_attempts_nonnegative"),
    ),
    indexes=(
        Index("ix_outbox_events_pending", "available_at", "id", postgresql_where=text("dispatched_at IS NULL")),
        Index("ix_outbox_events_aggregate_occurred", "aggregate_type", "aggregate_id", "occurred_at"),
    ),
)

inbox_events = entity(
    "inbox_events",
    "system",
    Column("provider_account_id", UUID(as_uuid=True), _fk("integration.provider_accounts.id", "fk_inbox_events_provider_account", use_alter=True)),
    Column("source", Text, nullable=False),
    Column("source_event_id", Text, nullable=False),
    Column("event_type", Text, nullable=False),
    Column("payload_digest", BYTEA, nullable=False),
    Column("signature_verified_at", DateTime(timezone=True)),
    Column("received_at", DateTime(timezone=True), nullable=False, server_default=func.now()),
    Column("processed_at", DateTime(timezone=True)),
    Column("processing_status", Text, nullable=False, server_default=text("'received'")),
    constraints=(
        CheckConstraint("octet_length(payload_digest) = 32", name="inbox_events_digest_length"),
        CheckConstraint("processing_status IN ('received','verified','processed','rejected','failed')", name="inbox_events_status"),
    ),
    indexes=(
        Index("uq_inbox_events_account_event", "provider_account_id", "source_event_id", unique=True, postgresql_where=text("provider_account_id IS NOT NULL")),
        Index("uq_inbox_events_source_event", "source", "source_event_id", unique=True, postgresql_where=text("provider_account_id IS NULL")),
        Index("ix_inbox_events_status_received", "processing_status", "received_at"),
    ),
)

idempotency_keys = entity(
    "idempotency_keys",
    "system",
    Column("principal_type", Text, nullable=False),
    Column("principal_id", UUID(as_uuid=True), nullable=False),
    Column("operation", Text, nullable=False),
    Column("key", Text, nullable=False),
    Column("request_digest", BYTEA, nullable=False),
    Column("result_type", Text),
    Column("result_id", UUID(as_uuid=True)),
    Column("expires_at", DateTime(timezone=True), nullable=False),
    Column("completed_at", DateTime(timezone=True)),
    constraints=(
        UniqueConstraint("principal_type", "principal_id", "operation", "key", name="uq_idempotency_keys_scope_key"),
        CheckConstraint("principal_type IN ('user','service','provider')", name="idempotency_keys_principal_type"),
        CheckConstraint("octet_length(request_digest) = 32", name="idempotency_keys_digest_length"),
    ),
    indexes=(
        Index("ix_idempotency_keys_expiry", "expires_at"),
        Index("ix_idempotency_keys_result", "result_type", "result_id"),
    ),
)

scheduled_jobs = entity(
    "scheduled_jobs",
    "system",
    Column("job_key", Text, nullable=False),
    Column("job_type", Text, nullable=False),
    Column("schedule", Text, nullable=False),
    Column("timezone", Text, nullable=False, server_default=text("'UTC'")),
    Column("enabled", Boolean, nullable=False, server_default=text("false")),
    Column("payload", JSONB, nullable=False, server_default=text("'{}'::jsonb")),
    Column("next_run_at", DateTime(timezone=True)),
    Column("last_run_at", DateTime(timezone=True)),
    constraints=(
        UniqueConstraint("job_key", name="uq_scheduled_jobs_job_key"),
        CheckConstraint("timezone <> ''", name="scheduled_jobs_timezone_nonempty"),
        CheckConstraint("schedule <> ''", name="scheduled_jobs_schedule_nonempty"),
    ),
    indexes=(Index("ix_scheduled_jobs_enabled_next_run", "enabled", "next_run_at"),),
)
