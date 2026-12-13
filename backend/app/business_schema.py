"""PostgreSQL objects for reviewed business settings and immutable audit history."""


def upgrade(op):
    op.execute("""CREATE TABLE business_settings (
        id smallint PRIMARY KEY DEFAULT 1 CHECK (id=1),
        revision bigint NOT NULL DEFAULT 1 CHECK (revision>0),
        settings jsonb NOT NULL,
        updated_by bigint REFERENCES users(id),
        updated_at timestamptz NOT NULL DEFAULT now()
    )""")
    op.execute("""INSERT INTO business_settings(id,settings) VALUES (1,
        jsonb_build_object('minimum_markup_bps',0,'checkout_fee_bps',0,'checkin_points',1,
         'referral_points',1,'refund_window_hours',72,'notify_restock',true,
         'notify_new_products',true,'notify_price_changes',true,'notify_promotions',true,
         'notify_game_updates',true,'affiliate_enabled',true))""")
    op.execute("""CREATE TABLE business_settings_audit (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        actor_id bigint NOT NULL REFERENCES users(id),
        previous_revision bigint NOT NULL,
        revision bigint NOT NULL,
        action text NOT NULL CHECK (action IN ('update','rollback')),
        previous_settings jsonb NOT NULL,
        next_settings jsonb NOT NULL,
        rollback_of bigint REFERENCES business_settings_audit(id),
        created_at timestamptz NOT NULL DEFAULT now(),
        CHECK (revision=previous_revision+1)
    )""")
    op.execute("""CREATE TABLE business_settings_previews (
        id uuid PRIMARY KEY,
        actor_id bigint NOT NULL REFERENCES users(id),
        expected_revision bigint NOT NULL,
        settings jsonb NOT NULL,
        expires_at timestamptz NOT NULL,
        used_at timestamptz
    )""")
    op.execute("""ALTER TABLE shop_checkouts ADD COLUMN fee bigint NOT NULL DEFAULT 0 CHECK(fee>=0)""")
    op.execute("ALTER TABLE shop_checkouts DROP CONSTRAINT shop_checkouts_check")
    op.execute("ALTER TABLE shop_checkouts DROP CONSTRAINT shop_checkouts_total_check")
    op.execute("ALTER TABLE shop_checkouts ADD CONSTRAINT shop_checkouts_total_positive CHECK (total>0)")
    op.execute("ALTER TABLE shop_checkouts ADD CONSTRAINT shop_checkouts_total_balance CHECK (subtotal-discount+fee=total)")
    op.execute("""CREATE FUNCTION business_settings_audit_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN RAISE EXCEPTION 'business settings audit is append-only'; END $$""")
    op.execute("""CREATE TRIGGER business_settings_audit_no_mutation
        BEFORE UPDATE OR DELETE ON business_settings_audit
        FOR EACH ROW EXECUTE FUNCTION business_settings_audit_immutable()""")
def downgrade(op):
    raise RuntimeError('Preserve business settings and audit history; use a forward migration.')
