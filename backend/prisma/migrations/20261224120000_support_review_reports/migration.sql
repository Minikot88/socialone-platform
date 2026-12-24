CREATE TABLE "support"."review_reports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "review_id" UUID NOT NULL,
    "reporter_user_id" UUID NOT NULL,
    "reason_code" TEXT NOT NULL,
    "details_redacted" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "moderated_by" UUID,
    "moderation_reason" TEXT,
    "resolution" TEXT,
    "resolved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pk_review_reports_id" PRIMARY KEY ("id"),
    CONSTRAINT "ck_review_reports_reason_code" CHECK ("reason_code" IN ('spam', 'harassment', 'misleading', 'privacy', 'other')),
    CONSTRAINT "ck_review_reports_status" CHECK ("status" IN ('pending', 'reviewing', 'resolved', 'rejected')),
    CONSTRAINT "ck_review_reports_resolution_state" CHECK (("status" IN ('resolved', 'rejected')) = ("resolved_at" IS NOT NULL AND "moderated_by" IS NOT NULL))
);

CREATE UNIQUE INDEX "uq_review_reports_review_reporter" ON "support"."review_reports"("review_id", "reporter_user_id");
CREATE INDEX "ix_review_reports_status_created" ON "support"."review_reports"("status", "created_at" DESC);
CREATE INDEX "ix_review_reports_review_created" ON "support"."review_reports"("review_id", "created_at" DESC);
CREATE INDEX "ix_review_reports_reporter_created" ON "support"."review_reports"("reporter_user_id", "created_at" DESC);

ALTER TABLE "support"."review_reports" ADD CONSTRAINT "fk_review_reports_review_id" FOREIGN KEY ("review_id") REFERENCES "support"."reviews"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "support"."review_reports" ADD CONSTRAINT "fk_review_reports_reporter_id" FOREIGN KEY ("reporter_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "support"."review_reports" ADD CONSTRAINT "fk_review_reports_moderated_by" FOREIGN KEY ("moderated_by") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
