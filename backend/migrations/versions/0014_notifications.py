"""Extend the V4 outbox and capture domain facts within their transactions."""
from alembic import op

revision = '0014_notifications'
down_revision = '0013_care_policy'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('ALTER TABLE market_outbox DROP CONSTRAINT market_outbox_check')
    op.execute("""ALTER TABLE market_outbox
        ADD COLUMN product_id bigint REFERENCES shop_products(id),
        ADD CONSTRAINT market_outbox_audience CHECK (
            (user_id IS NOT NULL AND game IS NULL AND product_id IS NULL) OR
            (user_id IS NULL AND (game IS NOT NULL OR product_id IS NOT NULL))),
        ADD COLUMN attempts integer NOT NULL DEFAULT 0,
        ADD COLUMN next_attempt_at timestamptz NOT NULL DEFAULT now(),
        ADD COLUMN last_failure_at timestamptz,
        ADD COLUMN last_error text,
        ADD COLUMN failed_at timestamptz""")
    op.execute('DROP INDEX market_pending_events')
    op.execute("""CREATE INDEX market_pending_events ON market_outbox(next_attempt_at,id)
        WHERE processed_at IS NULL AND failed_at IS NULL""")
    op.execute('CREATE INDEX market_notifications_unread ON market_notifications(user_id) WHERE read_at IS NULL')
    op.execute('CREATE INDEX market_notifications_delivery ON market_notifications(event_id)')
    op.execute('ALTER TABLE market_wishlist ADD COLUMN followed_at timestamptz NOT NULL DEFAULT now()')
    op.execute('CREATE INDEX market_wishlist_product ON market_wishlist(product_id,followed_at)')
    op.execute('CREATE INDEX market_game_follows_game ON market_game_follows(game,followed_at)')
    op.execute("""ALTER TABLE market_preferences ADD COLUMN new_products boolean NOT NULL DEFAULT true,
        ADD COLUMN price_changes boolean NOT NULL DEFAULT true,
        ADD COLUMN promotions boolean NOT NULL DEFAULT false,
        ADD COLUMN game_reminders boolean NOT NULL DEFAULT true""")
    op.execute("""CREATE FUNCTION market_capture_notification() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
        recipient bigint;
        notice text;
        label text;
        source_ref text;
    BEGIN
        CASE TG_TABLE_NAME
        WHEN 'order_events' THEN
            SELECT user_id INTO recipient FROM orders WHERE id=NEW.order_id;
            notice := 'ORDER_STATUS';
            source_ref := 'social-event:' || NEW.id;
            label := 'คำสั่งซื้อโซเชียล #' || NEW.order_id || ' · ' || NEW.status;
        WHEN 'game_order_events' THEN
            SELECT user_id INTO recipient FROM game_orders WHERE id=NEW.order_id;
            notice := 'GAME_TOPUP';
            source_ref := 'game-event:' || NEW.id;
            label := 'คำสั่งเติมเกม #' || NEW.order_id || ' · ' || NEW.status;
        WHEN 'ledger' THEN
            IF NEW.kind = 'demo_credit' THEN RETURN NEW; END IF;
            recipient := NEW.user_id;
            source_ref := 'ledger:' || NEW.id;
            notice := 'WALLET';
            label := CASE WHEN NEW.amount > 0 THEN 'ได้รับเครดิตเข้ากระเป๋าเงิน' ELSE 'มีรายการหักเครดิตจากกระเป๋าเงิน' END;
            IF NEW.kind IN ('refund','game_refund','shop_refund') THEN
                INSERT INTO market_outbox(kind,reference,title,user_id)
                VALUES ('REFUND',source_ref,'คืนเครดิตแล้ว',recipient) ON CONFLICT(kind,reference) DO NOTHING;
            ELSIF NEW.kind = 'demo_topup' THEN
                INSERT INTO market_outbox(kind,reference,title,user_id)
                VALUES ('PAYMENT',source_ref,'ได้รับชำระเงินทดสอบแล้ว',recipient) ON CONFLICT(kind,reference) DO NOTHING;
            END IF;
        WHEN 'shop_orders' THEN
            recipient := NEW.user_id;
            notice := 'ORDER_STATUS';
            source_ref := 'shop:' || NEW.id || ':' || NEW.state;
            label := 'คำสั่งซื้อสินค้า #' || NEW.id || ' · ' || NEW.state;
            IF NEW.state = 'delivered' THEN
                INSERT INTO market_outbox(kind,reference,title,user_id)
                VALUES ('ORDER_COMPLETED','shop:' || NEW.id,'รหัสสินค้าพร้อมเปิดดูในรายการซื้อ',recipient)
                ON CONFLICT(kind,reference) DO NOTHING;
            END IF;
        WHEN 'test_deposits' THEN
            recipient := NEW.user_id;
            source_ref := 'test-deposit:' || NEW.reference || ':' || NEW.status;
            IF NEW.status = 'refunded' THEN
                notice := 'REFUND';
                label := 'ยืนยันการคืนเงินทดสอบแล้ว';
            ELSIF NEW.status IN ('paid','failed','expired','review') THEN
                notice := 'PAYMENT';
                label := 'สถานะการชำระเงินทดสอบ · ' || NEW.status;
            ELSE RETURN NEW;
            END IF;
        WHEN 'audit_log' THEN
            source_ref := 'audit:' || NEW.id;
            IF NEW.action IN ('password_change','password_reset') THEN
                recipient := NEW.actor_id;
                notice := 'SECURITY_ALERT';
                label := 'รหัสผ่านบัญชีของคุณถูกเปลี่ยน';
            ELSIF NEW.action = 'ticket_reply' THEN
                SELECT user_id INTO recipient FROM tickets WHERE id=NEW.subject::bigint;
                notice := 'SUPPORT_REPLY';
                label := 'ทีมช่วยเหลือตอบคำร้องแล้ว';
                IF NOT EXISTS(SELECT 1 FROM market_outbox WHERE kind=notice AND reference='ticket:' || NEW.subject) THEN
                    source_ref := 'ticket:' || NEW.subject;
                END IF;
            ELSE RETURN NEW;
            END IF;
        END CASE;
        INSERT INTO market_outbox(kind,reference,title,user_id) VALUES(notice,source_ref,label,recipient)
        ON CONFLICT(kind,reference) DO NOTHING;
        RETURN NEW;
    END $$""")
    for table in ('order_events', 'game_order_events', 'ledger', 'audit_log', 'test_deposits', 'shop_orders'):
        op.execute(f"""CREATE TRIGGER market_notice_insert AFTER INSERT ON {table}
            FOR EACH ROW EXECUTE FUNCTION market_capture_notification()""")
    for table, field in (('test_deposits', 'status'), ('shop_orders', 'state')):
        op.execute(f"""CREATE TRIGGER market_notice_transition AFTER UPDATE OF {field} ON {table}
            FOR EACH ROW WHEN (OLD.{field} IS DISTINCT FROM NEW.{field})
            EXECUTE FUNCTION market_capture_notification()""")
    op.execute("""CREATE FUNCTION market_capture_product() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
        IF NEW.state <> 'published' OR NOT (
            (NEW.content_origin='admin' AND NEW.publication_verified) OR NEW.content_origin='test'
        ) THEN RETURN NEW; END IF;
        IF TG_OP = 'UPDATE' THEN
            IF OLD.state='published' AND OLD.price IS DISTINCT FROM NEW.price THEN
                INSERT INTO market_outbox(kind,reference,title,product_id)
                VALUES ('PRICE_CHANGE','product:' || NEW.id || ':' || gen_random_uuid(),
                        'ราคา ' || NEW.name || ' เปลี่ยนแปลง',NEW.id);
            END IF;
            IF OLD.state='published' AND (OLD.publication_verified OR OLD.content_origin='test') THEN
                RETURN NEW;
            END IF;
        END IF;
        INSERT INTO market_outbox(kind,reference,title,product_id,game)
        VALUES ('NEW_PRODUCT','product:' || NEW.id,'สินค้าใหม่ · ' || NEW.name,NEW.id,lower(NEW.game))
        ON CONFLICT(kind,reference) DO NOTHING;
        RETURN NEW;
    END $$""")
    op.execute("""CREATE TRIGGER market_notice_product AFTER INSERT OR UPDATE ON shop_products
        FOR EACH ROW EXECUTE FUNCTION market_capture_product()""")


def downgrade():
    raise RuntimeError('Preserve notification history and delivery failures with a compatible forward migration')
