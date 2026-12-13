"""Publish due editorial events and deliver PostgreSQL outbox entries in-app."""
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.affiliate_alerts import deliver_affiliate_alert
from app.publication import fixture_mode

BATCH_SIZE = 100
MAX_ATTEMPTS = 5

# Date-only facts use the Bangkok calendar day. Record when the worker observes a
# date-only release as due without inferring an exact release time.
EDITORIAL_EVENTS = """
    calendar AS (SELECT (now() AT TIME ZONE 'Asia/Bangkok')::date AS bangkok_today),
    due AS NOT MATERIALIZED (
        SELECT a.slug,a.title,lower(a.game) AS game,a.category,a.starts_at,a.ends_at,a.publish_at,
            d.release_date,d.sale_end_date,calendar.bangkok_today,
            jsonb_build_array(a.category,extract(epoch FROM a.publish_at),
                CASE WHEN a.starts_at IS NULL THEN NULL ELSE extract(epoch FROM a.starts_at) END,
                CASE WHEN a.ends_at IS NULL THEN NULL ELSE extract(epoch FROM a.ends_at) END,
                d.release_date,d.sale_end_date)::text AS schedule_key
        FROM market_articles a LEFT JOIN game_content_details d ON d.article_slug=a.slug AND d.verified_at IS NOT NULL
        CROSS JOIN calendar
        WHERE a.verified AND (:fixtures OR (a.content_origin='admin' AND a.publication_verified))
          AND a.state IN ('published','scheduled') AND a.publish_at<=now()
          AND a.category IN ('skin','event','promotion','news','patch','maintenance')
          AND (a.ends_at IS NULL OR a.ends_at>now())
          AND (d.sale_end_date IS NULL OR d.sale_end_date>=calendar.bangkok_today)
          AND (:fixtures OR a.category NOT IN ('skin','event') OR d.article_slug IS NOT NULL)
    ), candidates AS (
        SELECT CASE category WHEN 'skin' THEN 'NEW_SKIN' WHEN 'event' THEN 'GAME_EVENT'
                   WHEN 'promotion' THEN 'PROMOTION' ELSE 'GAME_UPDATE' END AS kind, slug,title,game,
               greatest(publish_at,starts_at,
                   CASE WHEN starts_at IS NULL AND release_date IS NOT NULL THEN now() END) AS due_at,
               starts_at IS NULL AND release_date IS NOT NULL AS date_only,schedule_key
        FROM due WHERE coalesce(starts_at<=now(),release_date<=bangkok_today,true)
        UNION ALL
        SELECT 'GAME_REMINDER',slug,'ใกล้เริ่ม: ' || title,game,
            greatest(publish_at,starts_at-interval '1 day'),false,schedule_key
        FROM due WHERE category IN ('skin','event') AND starts_at>now() AND starts_at<=now()+interval '1 day'
        UNION ALL
        SELECT 'GAME_REMINDER',slug,'ใกล้ถึงวันที่ประกาศ: ' || title,game,
            greatest(publish_at,now()),true,schedule_key
        FROM due WHERE category IN ('skin','event') AND starts_at IS NULL AND release_date=bangkok_today+1
        UNION ALL
        SELECT 'GAME_END_REMINDER',slug,'ใกล้สิ้นสุด: ' || title,game,
            greatest(publish_at,ends_at-interval '1 day'),false,schedule_key
        FROM due WHERE category IN ('skin','event') AND ends_at>now() AND ends_at<=now()+interval '1 day'
        UNION ALL
        SELECT 'GAME_END_REMINDER',slug,'ใกล้สิ้นสุด: ' || title,game,
            greatest(publish_at,now()),true,schedule_key
        FROM due WHERE category IN ('skin','event') AND ends_at IS NULL
          AND sale_end_date=bangkok_today+1
    )
"""

SCHEDULED = text(f"""
    WITH {EDITORIAL_EVENTS}
    INSERT INTO market_outbox(kind,reference,title,game,published_at,schedule_key)
    SELECT c.kind,c.slug,c.title,c.game,c.due_at,c.schedule_key FROM candidates c
    WHERE NOT EXISTS (
        SELECT 1 FROM market_outbox e WHERE e.kind=c.kind AND e.reference=c.slug
          AND (e.processed_at IS NOT NULL OR e.failed_at IS NOT NULL OR EXISTS (
              SELECT 1 FROM market_notifications n WHERE n.event_id=e.id))
    ) AND (
        NOT EXISTS (SELECT 1 FROM market_outbox e WHERE e.kind=c.kind AND e.reference=c.slug)
        OR EXISTS (
            SELECT 1 FROM market_outbox e WHERE e.kind=c.kind AND e.reference=c.slug
              AND e.processed_at IS NULL AND e.failed_at IS NULL
              AND NOT EXISTS (SELECT 1 FROM market_notifications n WHERE n.event_id=e.id)
              AND (e.title IS DISTINCT FROM c.title OR e.game IS DISTINCT FROM c.game
                   OR e.schedule_key IS DISTINCT FROM c.schedule_key)
        )
    )
    ORDER BY CASE WHEN EXISTS (
        SELECT 1 FROM market_outbox e WHERE e.kind=c.kind AND e.reference=c.slug
    ) THEN 1 ELSE 0 END,c.due_at,c.kind,c.slug
    LIMIT :batch
    ON CONFLICT(kind,reference) DO UPDATE SET
        title=EXCLUDED.title,game=EXCLUDED.game,
        schedule_key=EXCLUDED.schedule_key,
        published_at=CASE
            WHEN (SELECT c.date_only FROM candidates c
                WHERE c.kind=EXCLUDED.kind AND c.slug=EXCLUDED.reference)
            THEN CASE WHEN market_outbox.schedule_key IS DISTINCT FROM EXCLUDED.schedule_key
                      THEN now() ELSE market_outbox.published_at END
            ELSE EXCLUDED.published_at END
    WHERE market_outbox.processed_at IS NULL AND market_outbox.failed_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM market_notifications n WHERE n.event_id=market_outbox.id)
      AND (market_outbox.title IS DISTINCT FROM EXCLUDED.title
           OR market_outbox.game IS DISTINCT FROM EXCLUDED.game
           OR market_outbox.schedule_key IS DISTINCT FROM EXCLUDED.schedule_key)
""")

PENDING_EDITORIAL = text(f"""
    WITH {EDITORIAL_EVENTS}
    SELECT e.id,e.affiliate_review_id FROM market_outbox e
    WHERE e.processed_at IS NULL AND e.failed_at IS NULL AND e.next_attempt_at<=now()
      AND (e.kind NOT IN ('NEW_SKIN','GAME_EVENT','PROMOTION','GAME_UPDATE','GAME_REMINDER','GAME_END_REMINDER')
           OR EXISTS (SELECT 1 FROM candidates c WHERE c.kind=e.kind AND c.slug=e.reference
               AND c.title=e.title AND c.game IS NOT DISTINCT FROM e.game
               AND c.schedule_key=e.schedule_key))
    ORDER BY e.next_attempt_at,e.id LIMIT :batch FOR UPDATE SKIP LOCKED
""")

RECIPIENTS = text(f"""
    WITH {EDITORIAL_EVENTS}, raw_event AS (
        SELECT * FROM market_outbox WHERE id=:id AND processed_at IS NULL AND failed_at IS NULL
          AND affiliate_review_id IS NULL
    ), valid_event AS MATERIALIZED (
        SELECT e.* FROM raw_event e
        WHERE e.kind NOT IN ('NEW_SKIN','GAME_EVENT','PROMOTION','GAME_UPDATE','GAME_REMINDER','GAME_END_REMINDER')
           OR EXISTS (SELECT 1 FROM candidates c WHERE c.kind=e.kind AND c.slug=e.reference
               AND c.title=e.title AND c.game IS NOT DISTINCT FROM e.game
               AND c.schedule_key=e.schedule_key)
    ), audience AS (
        SELECT user_id FROM valid_event WHERE user_id IS NOT NULL
        UNION
        SELECT f.user_id FROM valid_event e JOIN market_game_follows f
          ON f.game=e.game AND f.followed_at<=e.published_at
        UNION
        SELECT f.user_id FROM valid_event e JOIN game_content_details d ON d.article_slug=e.reference
          JOIN game_content_follows f ON f.game_id=d.game_id AND f.followed_at<=e.published_at
          AND ((f.kind='character' AND f.reference=d.character_name) OR
               (f.kind IN ('skin','event') AND f.reference=d.article_slug))
        UNION
        SELECT f.user_id FROM valid_event e JOIN market_wishlist f
          ON f.product_id=e.product_id AND f.followed_at<=e.published_at
        UNION
        SELECT p.user_id FROM valid_event e JOIN market_preferences p ON p.promotions
        WHERE e.kind='PROMOTION' AND e.game=''
    ), inserted AS (
        INSERT INTO market_notifications(user_id,event_id)
        SELECT a.user_id,e.id FROM audience a CROSS JOIN valid_event e
        LEFT JOIN market_preferences p ON p.user_id=a.user_id
        CROSS JOIN business_settings b
        WHERE CASE e.kind
            WHEN 'PRODUCT_RESTOCKED' THEN coalesce((b.settings->>'notify_restock')::boolean,true) AND coalesce(p.restock,true)
            WHEN 'NEW_PRODUCT' THEN coalesce((b.settings->>'notify_new_products')::boolean,true) AND coalesce(p.new_products,true)
            WHEN 'PRICE_CHANGE' THEN coalesce((b.settings->>'notify_price_changes')::boolean,true) AND coalesce(p.price_changes,true)
            WHEN 'PROMOTION' THEN coalesce((b.settings->>'notify_promotions')::boolean,true) AND coalesce(p.promotions,false)
            WHEN 'GAME_REMINDER' THEN coalesce((b.settings->>'notify_game_updates')::boolean,true) AND coalesce(p.game_updates,true) AND coalesce(p.game_reminders,true)
            WHEN 'GAME_END_REMINDER' THEN coalesce((b.settings->>'notify_game_updates')::boolean,true) AND coalesce(p.game_updates,true) AND coalesce(p.game_reminders,true)
            WHEN 'GAME_UPDATE' THEN coalesce((b.settings->>'notify_game_updates')::boolean,true) AND coalesce(p.game_updates,true)
            WHEN 'GAME_EVENT' THEN coalesce((b.settings->>'notify_game_updates')::boolean,true) AND coalesce(p.game_updates,true)
            WHEN 'NEW_SKIN' THEN coalesce((b.settings->>'notify_game_updates')::boolean,true) AND coalesce(p.game_updates,true)
            WHEN 'SUPPORT_REPLY' THEN coalesce(p.support,true)
            ELSE true END
          AND (e.product_id IS NULL OR EXISTS (
              SELECT 1 FROM shop_products s WHERE s.id=e.product_id AND s.state='published'
                AND (:fixtures OR (s.content_origin='admin' AND s.publication_verified))))
        ON CONFLICT DO NOTHING
        RETURNING event_id
    ), completed AS (
        UPDATE market_outbox e SET processed_at=now()
        FROM valid_event v WHERE e.id=v.id AND e.processed_at IS NULL AND e.failed_at IS NULL
        RETURNING e.id
    )
    SELECT EXISTS(SELECT 1 FROM completed)
""")


def deliver_notifications(db):
    fixtures = fixture_mode()
    db.execute(SCHEDULED, {'fixtures': fixtures, 'batch': BATCH_SIZE})
    events = db.execute(PENDING_EDITORIAL, {'fixtures': fixtures, 'batch': BATCH_SIZE}).all()
    for event_id, affiliate_review_id in events:
        try:
            with db.begin_nested():
                if affiliate_review_id is None:
                    db.scalar(RECIPIENTS, {'id': event_id, 'fixtures': fixtures})
                else:
                    deliver_affiliate_alert(db, event_id, fixtures)
        except SQLAlchemyError:
            # Keep sanitized diagnostics, then let future Beat ticks retry after backoff.
            db.execute(text("""
                UPDATE market_outbox SET attempts=attempts+1, last_failure_at=now(), last_error='in_app_write_failed',
                    next_attempt_at=now()+make_interval(secs => 15 * power(2, least(attempts,4))),
                    failed_at=CASE WHEN attempts+1>=:maximum THEN now() END
                WHERE id=:id
            """), {'id': event_id, 'maximum': MAX_ATTEMPTS})
