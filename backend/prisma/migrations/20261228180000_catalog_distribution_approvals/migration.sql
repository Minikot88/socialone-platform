-- Additive owner-reviewed distribution approvals. No existing products are approved.
CREATE TABLE "catalog"."distribution_approvals" (
  "product_id" UUID NOT NULL,
  "market_id" UUID NOT NULL,
  "actor_id" UUID NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'revoked',
  "scope_fingerprint" CHAR(64) NOT NULL,
  "evidence_ref" TEXT NOT NULL,
  "expires_at" TIMESTAMPTZ(6),
  "reviewed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "pk_distribution_approvals_product_id" PRIMARY KEY ("product_id"),
  CONSTRAINT "ck_distribution_approvals_status" CHECK ("status" IN ('approved', 'revoked')),
  CONSTRAINT "ck_distribution_approvals_fingerprint" CHECK ("scope_fingerprint" ~ '^[0-9a-f]{64}$'),
  CONSTRAINT "ck_distribution_approvals_evidence" CHECK (length(trim("evidence_ref")) BETWEEN 3 AND 200)
);
CREATE INDEX "ix_distribution_approvals_market_status" ON "catalog"."distribution_approvals"("market_id", "status");
ALTER TABLE "catalog"."distribution_approvals" ADD CONSTRAINT "fk_distribution_approvals_product_id" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "catalog"."distribution_approvals" ADD CONSTRAINT "fk_distribution_approvals_market_id" FOREIGN KEY ("market_id") REFERENCES "catalog"."markets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "catalog"."distribution_approvals" ADD CONSTRAINT "fk_distribution_approvals_actor_id" FOREIGN KEY ("actor_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
