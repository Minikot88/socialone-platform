-- Additive V49 support: loyalty, referrals, daily check-in, SEO and versioned legal content.
-- Intentionally not applied to Aiven in this change.

CREATE TABLE "digital"."loyalty_programs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'inactive',
    "qualification_enabled" BOOLEAN NOT NULL DEFAULT false,
    "rewards_enabled" BOOLEAN NOT NULL DEFAULT false,
    "starts_at" TIMESTAMPTZ(6),
    "ends_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_loyalty_programs_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_loyalty_programs_status" CHECK ("status" IN ('inactive', 'active', 'suspended')),
    CONSTRAINT "ck_loyalty_programs_window" CHECK ("ends_at" IS NULL OR "starts_at" IS NULL OR "ends_at" > "starts_at")
);
CREATE UNIQUE INDEX "uq_loyalty_programs_code" ON "digital"."loyalty_programs"("code");
CREATE INDEX "ix_loyalty_programs_status_window" ON "digital"."loyalty_programs"("status", "starts_at", "ends_at");

CREATE TABLE "digital"."loyalty_accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "program_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "balance_points" BIGINT NOT NULL DEFAULT 0,
    "current_tier_id" UUID,
    "tier_progress" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'inactive',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_loyalty_accounts_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_loyalty_accounts_balance_points" CHECK ("balance_points" >= 0),
    CONSTRAINT "ck_loyalty_accounts_status" CHECK ("status" IN ('inactive', 'active', 'suspended')),
    CONSTRAINT "fk_loyalty_accounts_program_id" FOREIGN KEY ("program_id") REFERENCES "digital"."loyalty_programs"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_loyalty_accounts_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "uq_loyalty_accounts_program_user" ON "digital"."loyalty_accounts"("program_id", "user_id");
CREATE INDEX "ix_loyalty_accounts_user_status" ON "digital"."loyalty_accounts"("user_id", "status");

CREATE TABLE "digital"."loyalty_transactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "account_id" UUID NOT NULL,
    "entry_type" TEXT NOT NULL,
    "points_delta" BIGINT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "reference_type" TEXT,
    "reference_id" TEXT,
    "reversal_of_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_loyalty_transactions_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_loyalty_transactions_entry_type" CHECK ("entry_type" IN ('earn', 'redeem', 'adjustment', 'reversal')),
    CONSTRAINT "ck_loyalty_transactions_nonzero_delta" CHECK ("points_delta" <> 0),
    CONSTRAINT "ck_loyalty_transactions_reversal_link" CHECK (("entry_type" = 'reversal') = ("reversal_of_id" IS NOT NULL)),
    CONSTRAINT "fk_loyalty_transactions_account_id" FOREIGN KEY ("account_id") REFERENCES "digital"."loyalty_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_loyalty_transactions_reversal_of_id" FOREIGN KEY ("reversal_of_id") REFERENCES "digital"."loyalty_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "uq_loyalty_transactions_idempotency_key" ON "digital"."loyalty_transactions"("idempotency_key");
CREATE UNIQUE INDEX "uq_loyalty_transactions_reversal_of_id" ON "digital"."loyalty_transactions"("reversal_of_id");
CREATE INDEX "ix_loyalty_transactions_account_created" ON "digital"."loyalty_transactions"("account_id", "created_at" DESC);
CREATE INDEX "ix_loyalty_transactions_reference" ON "digital"."loyalty_transactions"("reference_type", "reference_id");

CREATE TABLE "digital"."loyalty_redemptions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "account_id" UUID NOT NULL,
    "points" BIGINT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "idempotency_key" TEXT NOT NULL,
    "loyalty_transaction_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_loyalty_redemptions_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_loyalty_redemptions_points" CHECK ("points" > 0),
    CONSTRAINT "ck_loyalty_redemptions_status" CHECK ("status" IN ('pending', 'approved', 'rejected', 'cancelled', 'completed')),
    CONSTRAINT "fk_loyalty_redemptions_account_id" FOREIGN KEY ("account_id") REFERENCES "digital"."loyalty_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_loyalty_redemptions_transaction_id" FOREIGN KEY ("loyalty_transaction_id") REFERENCES "digital"."loyalty_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "uq_loyalty_redemptions_idempotency_key" ON "digital"."loyalty_redemptions"("idempotency_key");
CREATE UNIQUE INDEX "uq_loyalty_redemptions_transaction_id" ON "digital"."loyalty_redemptions"("loyalty_transaction_id");
CREATE INDEX "ix_loyalty_redemptions_account_created" ON "digital"."loyalty_redemptions"("account_id", "created_at" DESC);
CREATE INDEX "ix_loyalty_redemptions_status_created" ON "digital"."loyalty_redemptions"("status", "created_at" DESC);

CREATE TABLE "digital"."loyalty_tiers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "program_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'inactive',
    "qualification_rules" JSONB NOT NULL DEFAULT '{}',
    "benefits" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_loyalty_tiers_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_loyalty_tiers_rank" CHECK ("rank" > 0),
    CONSTRAINT "ck_loyalty_tiers_status" CHECK ("status" IN ('inactive', 'active', 'retired')),
    CONSTRAINT "fk_loyalty_tiers_program_id" FOREIGN KEY ("program_id") REFERENCES "digital"."loyalty_programs"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "uq_loyalty_tiers_program_code" ON "digital"."loyalty_tiers"("program_id", "code");
CREATE UNIQUE INDEX "uq_loyalty_tiers_program_rank" ON "digital"."loyalty_tiers"("program_id", "rank");
CREATE INDEX "ix_loyalty_tiers_program_status_rank" ON "digital"."loyalty_tiers"("program_id", "status", "rank");
ALTER TABLE "digital"."loyalty_accounts" ADD CONSTRAINT "fk_loyalty_accounts_current_tier_id" FOREIGN KEY ("current_tier_id") REFERENCES "digital"."loyalty_tiers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "digital"."loyalty_tier_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "account_id" UUID NOT NULL,
    "old_tier_id" UUID,
    "new_tier_id" UUID,
    "actor_user_id" UUID,
    "reason" TEXT NOT NULL,
    "changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_loyalty_tier_history_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_loyalty_tier_history_tier_changed" CHECK ("old_tier_id" IS DISTINCT FROM "new_tier_id"),
    CONSTRAINT "fk_loyalty_tier_history_account_id" FOREIGN KEY ("account_id") REFERENCES "digital"."loyalty_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_loyalty_tier_history_old_tier_id" FOREIGN KEY ("old_tier_id") REFERENCES "digital"."loyalty_tiers"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_loyalty_tier_history_new_tier_id" FOREIGN KEY ("new_tier_id") REFERENCES "digital"."loyalty_tiers"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_loyalty_tier_history_actor_user_id" FOREIGN KEY ("actor_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "ix_loyalty_tier_history_account_changed" ON "digital"."loyalty_tier_history"("account_id", "changed_at" DESC);
CREATE INDEX "ix_loyalty_tier_history_actor" ON "digital"."loyalty_tier_history"("actor_user_id");

CREATE TABLE "identity"."referral_codes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'inactive',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_referral_codes_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_referral_codes_status" CHECK ("status" IN ('inactive', 'active', 'suspended')),
    CONSTRAINT "fk_referral_codes_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "uq_referral_codes_user_id" ON "identity"."referral_codes"("user_id");
CREATE UNIQUE INDEX "uq_referral_codes_code" ON "identity"."referral_codes"("code");
CREATE INDEX "ix_referral_codes_status_created" ON "identity"."referral_codes"("status", "created_at" DESC);

CREATE TABLE "identity"."referrals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "referral_code_id" UUID NOT NULL,
    "inviter_user_id" UUID NOT NULL,
    "invitee_user_id" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "qualified_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_referrals_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_referrals_not_self" CHECK ("inviter_user_id" <> "invitee_user_id"),
    CONSTRAINT "ck_referrals_status" CHECK ("status" IN ('pending', 'qualified', 'rejected', 'rewarded')),
    CONSTRAINT "fk_referrals_referral_code_id" FOREIGN KEY ("referral_code_id") REFERENCES "identity"."referral_codes"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_referrals_inviter_user_id" FOREIGN KEY ("inviter_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_referrals_invitee_user_id" FOREIGN KEY ("invitee_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "uq_referrals_invitee_user_id" ON "identity"."referrals"("invitee_user_id");
CREATE INDEX "ix_referrals_inviter_created" ON "identity"."referrals"("inviter_user_id", "created_at" DESC);
CREATE INDEX "ix_referrals_code_status" ON "identity"."referrals"("referral_code_id", "status");

CREATE TABLE "identity"."daily_checkin_programs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'inactive',
    "reward_enabled" BOOLEAN NOT NULL DEFAULT false,
    "points_award" BIGINT NOT NULL DEFAULT 0,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "starts_at" TIMESTAMPTZ(6),
    "ends_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_daily_checkin_programs_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_daily_checkin_programs_status" CHECK ("status" IN ('inactive', 'active', 'suspended')),
    CONSTRAINT "ck_daily_checkin_programs_points_award" CHECK ("points_award" >= 0),
    CONSTRAINT "ck_daily_checkin_programs_window" CHECK ("ends_at" IS NULL OR "starts_at" IS NULL OR "ends_at" > "starts_at")
);
CREATE UNIQUE INDEX "uq_daily_checkin_programs_code" ON "identity"."daily_checkin_programs"("code");
CREATE INDEX "ix_daily_checkin_programs_status_window" ON "identity"."daily_checkin_programs"("status", "starts_at", "ends_at");

CREATE TABLE "identity"."daily_check_ins" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "program_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "checkin_date" DATE NOT NULL,
    "points_awarded" BIGINT NOT NULL DEFAULT 0,
    "loyalty_transaction_id" UUID,
    "status" TEXT NOT NULL DEFAULT 'recorded',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_daily_check_ins_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_daily_check_ins_points_awarded" CHECK ("points_awarded" >= 0),
    CONSTRAINT "ck_daily_check_ins_status" CHECK ("status" IN ('recorded', 'awarded', 'rejected')),
    CONSTRAINT "fk_daily_check_ins_program_id" FOREIGN KEY ("program_id") REFERENCES "identity"."daily_checkin_programs"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_daily_check_ins_user_id" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_daily_check_ins_transaction_id" FOREIGN KEY ("loyalty_transaction_id") REFERENCES "digital"."loyalty_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "uq_daily_check_ins_program_user_date" ON "identity"."daily_check_ins"("program_id", "user_id", "checkin_date");
CREATE UNIQUE INDEX "uq_daily_check_ins_transaction_id" ON "identity"."daily_check_ins"("loyalty_transaction_id");
CREATE INDEX "ix_daily_check_ins_user_date" ON "identity"."daily_check_ins"("user_id", "checkin_date" DESC);

CREATE TABLE "content"."seo_metadata" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "entity_type" TEXT NOT NULL,
    "entity_id" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "canonical_url" TEXT,
    "robots" TEXT NOT NULL DEFAULT 'index,follow',
    "open_graph" JSONB NOT NULL DEFAULT '{}',
    "include_in_sitemap" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_seo_metadata_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_seo_metadata_status" CHECK ("status" IN ('draft', 'published', 'archived')),
    CONSTRAINT "ck_seo_metadata_title_nonblank" CHECK (length(btrim("title")) > 0),
    CONSTRAINT "ck_seo_metadata_path_absolute" CHECK (left("path", 1) = '/'),
    CONSTRAINT "ck_seo_metadata_published_at" CHECK ("status" <> 'published' OR "published_at" IS NOT NULL),
    CONSTRAINT "fk_seo_metadata_locale" FOREIGN KEY ("locale") REFERENCES "master"."languages"("locale") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "uq_seo_metadata_entity_locale" ON "content"."seo_metadata"("entity_type", "entity_id", "locale");
CREATE UNIQUE INDEX "uq_seo_metadata_locale_path" ON "content"."seo_metadata"("locale", "path");
CREATE INDEX "ix_seo_metadata_status_published" ON "content"."seo_metadata"("status", "published_at" DESC);

CREATE TABLE "content"."legal_documents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_legal_documents_id" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "uq_legal_documents_code" ON "content"."legal_documents"("code");

CREATE TABLE "content"."legal_document_versions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "document_id" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "effective_at" TIMESTAMPTZ(6),
    "published_at" TIMESTAMPTZ(6),
    "content_sha256" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_legal_document_versions_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_legal_document_versions_status" CHECK ("status" IN ('draft', 'published', 'retired')),
    CONSTRAINT "ck_legal_document_versions_content_nonblank" CHECK (length(btrim("title")) > 0 AND length(btrim("body")) > 0),
    CONSTRAINT "ck_legal_document_versions_hash" CHECK ("content_sha256" IS NULL OR "content_sha256" ~ '^[a-f0-9]{64}$'),
    CONSTRAINT "ck_legal_document_versions_published_dates" CHECK ("status" <> 'published' OR ("published_at" IS NOT NULL AND "effective_at" IS NOT NULL)),
    CONSTRAINT "fk_legal_document_versions_document_id" FOREIGN KEY ("document_id") REFERENCES "content"."legal_documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_legal_document_versions_locale" FOREIGN KEY ("locale") REFERENCES "master"."languages"("locale") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "uq_legal_document_versions_document_locale_version" ON "content"."legal_document_versions"("document_id", "locale", "version");
CREATE INDEX "ix_legal_document_versions_current" ON "content"."legal_document_versions"("document_id", "locale", "status", "effective_at" DESC);
CREATE INDEX "ix_legal_document_versions_locale_status_effective" ON "content"."legal_document_versions"("locale", "status", "effective_at" DESC);

ALTER TABLE "identity"."user_consents" ADD COLUMN "legal_document_version_id" UUID;
ALTER TABLE "identity"."user_consents" ADD CONSTRAINT "fk_user_consents_legal_document_version_id" FOREIGN KEY ("legal_document_version_id") REFERENCES "content"."legal_document_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "ix_user_consents_2" ON "identity"."user_consents"("legal_document_version_id");
