"""Queue reviewed affiliate notices and revalidate their in-app audience."""
from sqlalchemy import text
from sqlalchemy.engine import Connection

NEW_OFFER = 'AFFILIATE_NEW_PRODUCT'
PRICE_CHANGE = 'AFFILIATE_PRICE_CHANGE'

CURRENT_APPROVAL = """
    o.state='published' AND r.state='approved' AND r.decided_by IS NOT NULL
    AND o.published_at=r.decided_at
    AND NOT EXISTS (
        SELECT 1 FROM affiliate_offer_reviews newer
        WHERE newer.offer_id=o.id AND newer.id>r.id AND newer.state='approved'
    )
"""

QUEUE = text(f"""
    INSERT INTO market_outbox(kind,reference,title,published_at,affiliate_review_id)
    SELECT :kind,'affiliate-offer:' || o.id || ':' || r.id,:label || o.title,r.decided_at,r.id
    FROM affiliate_offers o JOIN affiliate_offer_reviews r ON r.offer_id=o.id
    WHERE o.id=:offer AND r.id=:review AND {CURRENT_APPROVAL}
      AND ((:price_change AND r.proposed_price_minor=o.price_minor)
           OR (NOT :price_change AND r.proposed_price_minor IS NULL))
      AND :price_change = EXISTS (
          SELECT 1 FROM affiliate_offer_reviews prior
          WHERE prior.offer_id=o.id AND prior.id<r.id AND prior.state='approved'
      )
    ON CONFLICT DO NOTHING
""")

ELIGIBILITY_FIELDS = 'o.title,o.merchant,o.source_name,o.provider_name,o.provider_product_id,o.source_url,o.destination_url'

CURRENT_OFFER = text(f"""
    SELECT o.id,o.type,o.category,{ELIGIBILITY_FIELDS},e.kind,e.published_at
    FROM market_outbox e JOIN affiliate_offer_reviews r ON r.id=e.affiliate_review_id
    JOIN affiliate_offers o ON o.id=r.offer_id
    WHERE e.id=:event AND e.processed_at IS NULL AND e.failed_at IS NULL
      AND e.published_at=r.decided_at AND {CURRENT_APPROVAL}
      AND ((e.kind='{PRICE_CHANGE}' AND r.proposed_price_minor=o.price_minor)
           OR (e.kind='{NEW_OFFER}' AND r.proposed_price_minor IS NULL))
    FOR SHARE OF o
""")

# A fresh opt-in cannot claim a queued alert from a previous subscription.
ACTIVE_AT_PUBLICATION = """
    i.saved_at<:published_at AND i.subscribed_at<:published_at
"""

RELATED_OFFERS = text(f"""
    SELECT o.id,{ELIGIBILITY_FIELDS} FROM affiliate_offers o
    WHERE o.state='published' AND o.type=:type AND lower(o.category)=lower(:category)
      AND o.id<>:offer AND EXISTS (
          SELECT 1 FROM affiliate_interests i WHERE i.offer_id=o.id AND {ACTIVE_AT_PUBLICATION}
      )
    FOR SHARE OF o
""")

DELIVER = text(f"""
    WITH audience AS MATERIALIZED (
        SELECT i.user_id FROM affiliate_interests i
        JOIN users u ON u.id=i.user_id
        LEFT JOIN market_preferences p ON p.user_id=i.user_id
        WHERE i.offer_id=ANY(CAST(:subscriptions AS bigint[])) AND {ACTIVE_AT_PUBLICATION}
          AND u.role='customer' AND u.suspended=0
          AND CASE WHEN :price_change THEN coalesce(p.price_changes,true)
                   ELSE coalesce(p.new_products,true) AND coalesce(p.promotions,false) END
        FOR SHARE OF i
    ), delivered AS (
        INSERT INTO market_notifications(user_id,event_id)
        SELECT DISTINCT user_id,CAST(:event AS bigint) FROM audience
        ON CONFLICT DO NOTHING
    )
    UPDATE market_outbox SET processed_at=now()
    WHERE id=:event AND processed_at IS NULL AND failed_at IS NULL
""")


def enqueue_offer_alerts(db: Connection, offer_id: int, review_id: int, price_change: bool) -> None:
    """Record a first publication or confirmed price change within the review transaction."""
    kind = PRICE_CHANGE if price_change else NEW_OFFER
    label = 'ราคาเปลี่ยนแปลง · ' if price_change else 'ข้อเสนอ Affiliate ใหม่ · '
    db.execute(QUEUE, {'kind': kind, 'label': label, 'offer': offer_id, 'review': review_id,
                       'price_change': price_change})


def _eligible(offer, fixtures: bool) -> bool:
    # Import the storefront policy here because the review route also queues alerts.
    from app.api.v1.affiliate import (
        _eligible_preview,
        allowed_destination,
        allowed_source,
    )

    return (allowed_destination(offer['destination_url']) and allowed_source(offer['source_url'])
            and (fixtures or _eligible_preview(offer)))


def deliver_affiliate_alert(db: Connection, event_id: int, fixtures: bool) -> None:
    offer = db.execute(CURRENT_OFFER, {'event': event_id}).mappings().one_or_none()
    # Completing with an empty audience records a skipped event for revoked or stale offers.
    params = {'event': event_id, 'subscriptions': [], 'published_at': None, 'price_change': False}
    if offer is not None and _eligible(offer, fixtures):
        params['published_at'] = offer['published_at']
        params['price_change'] = offer['kind'] == PRICE_CHANGE
        if params['price_change']:
            params['subscriptions'] = [offer['id']]
        else:
            related = db.execute(RELATED_OFFERS, {'offer': offer['id'], 'type': offer['type'],
                                                 'category': offer['category'],
                                                 'published_at': offer['published_at']}).mappings()
            params['subscriptions'] = [item['id'] for item in related if _eligible(item, fixtures)]
    db.execute(DELIVER, params)
