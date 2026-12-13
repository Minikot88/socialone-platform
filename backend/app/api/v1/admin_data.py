"""Explicit Admin Center projections over the canonical business tables."""
from dataclasses import dataclass

from app.coupons import ADMIN_COUPON_FIELDS, COUPON_STATUS
from app.notifications import DELIVERY_STATUS


@dataclass(frozen=True)
class Resource:
    permission: str | None
    source: str
    searchable: tuple[str, ...] = ('id', 'label', 'status')
    editor: str | None = None


RESOURCES = {
    'customers': Resource('users', """SELECT id::text,name AS label,
        CASE WHEN suspended=1 THEN 'suspended' ELSE 'active' END AS status,membership
        FROM users u WHERE role='customer' AND NOT EXISTS(SELECT 1 FROM role_assignments a WHERE a.user_id=u.id)"""),
    'roles': Resource('roles', """SELECT r.id::text,r.name AS label,'custom' AS status,
        ARRAY(SELECT permission FROM role_permissions p WHERE p.role_id=r.id ORDER BY permission) AS permissions,
        (SELECT count(*) FROM role_assignments a WHERE a.role_id=r.id) AS assignments FROM staff_roles r"""),
    'providers': Resource('provider', """SELECT p.id,p.name AS label,
        CASE WHEN s.enabled IS TRUE THEN 'scheduled' WHEN s.enabled IS FALSE THEN 'paused' ELSE 'default' END AS status,
        p.mode,s.interval_minutes,s.next_run_at,s.last_attempt_at,s.last_outcome
        FROM providers p LEFT JOIN admin_provider_schedules s ON s.provider=p.id""", editor='providers'),
    'games': Resource('catalog', """SELECT id::text,name AS label,CASE WHEN available=1 THEN 'available'
        ELSE 'unavailable' END AS status,category,source,checked AS updated FROM game_products""",
        searchable=('id', 'label', 'category', 'source')),
    'packages': Resource('catalog', """SELECT p.id::text,p.name AS label,CASE WHEN p.available=0 THEN 'unavailable'
        WHEN p.published=1 THEN 'published' ELSE 'draft' END AS status,g.name AS game,p.cost,p.retail AS price,
        p.promotion,p.minimum_profit,p.checked AS updated,g.provider_id,g.source,g.code AS game_code,
        p.external_id FROM game_packages p JOIN game_products g ON g.id=p.game_id""",
        searchable=('id', 'label', 'game', 'provider_id', 'game_code', 'external_id')),
    'services': Resource('catalog', """SELECT id::text,name AS label,CASE WHEN active=1 THEN 'published' ELSE 'draft' END AS status,
        category,platform,cost,price,markup_bps,rate_unit,minimum,maximum,unit,minimum_price,description,external_id FROM services
        UNION ALL SELECT 'social:'||d.external_id,coalesce(c.name,d.name),
        CASE WHEN d.available=0 THEN 'unavailable' ELSE lower(coalesce(c.state,'Draft')) END,
        coalesce(c.category,d.category),c.platform,NULL,c.price,NULL,c.rate_unit,NULL,NULL,NULL,NULL,c.description,d.external_id
        FROM provider_drafts d LEFT JOIN social_catalog c USING(external_id)""",
        searchable=('id', 'label', 'category', 'platform')),
    'products': Resource('catalog', """SELECT p.id::text,p.name AS label,p.state AS status,p.sku,p.category,p.price,p.cost,p.updated,
        (SELECT count(*) FROM shop_inventory i WHERE i.product_id=p.id AND i.order_id IS NULL AND NOT i.withdrawn AND
          NOT EXISTS(SELECT 1 FROM shop_reservations r WHERE r.inventory_id=i.id AND r.expires_at>now())) AS stock
        FROM shop_products p""", searchable=('id', 'label', 'sku', 'category'), editor='products'),
    'inventory': Resource('catalog', """SELECT i.id::text,p.name AS label,CASE WHEN i.withdrawn THEN 'withdrawn'
        WHEN i.order_id IS NOT NULL THEN 'delivered'
        WHEN EXISTS(SELECT 1 FROM shop_reservations r WHERE r.inventory_id=i.id AND r.expires_at>now()) THEN 'reserved'
        ELSE 'available' END AS status,i.product_id,i.created AS updated
        FROM shop_inventory i JOIN shop_products p ON p.id=i.product_id""",
        searchable=('id', 'label', 'product_id'), editor='products'),
    'orders': Resource('orders', """SELECT 'social:'||o.id AS id,service_name AS label,
        CASE WHEN EXISTS(SELECT 1 FROM refunded_orders r WHERE r.order_id=o.id) THEN 'refunded' ELSE o.status END AS status,
        total AS amount,mode,created AS updated FROM orders o
        UNION ALL SELECT 'game:'||id,game_name,status,retail,mode,created FROM game_orders
        UNION ALL SELECT 'shop:'||id,product_name,state,total,'TEST',created FROM shop_orders"""),
    'payments': Resource('finance', """SELECT row_number() OVER (ORDER BY created,user_id,reference)::text AS id,
        channel AS label,'demo' AS status,amount,'THB' AS currency,created AS updated FROM demo_payments
        UNION ALL SELECT 'sandbox:'||reference,method,status,amount,currency,created_at FROM test_deposits"""),
    'wallets': Resource('finance', """SELECT id::text,'Test Wallet' AS label,
        CASE WHEN suspended=1 THEN 'suspended' ELSE 'active' END AS status,balance FROM users u
        WHERE role='customer' AND NOT EXISTS(SELECT 1 FROM role_assignments a WHERE a.user_id=u.id)"""),
    'refunds': Resource('finance', """SELECT 'shop:'||coalesce(q.order_id,r.order_id) AS id,'Digital Shop' AS label,
        CASE WHEN r.order_id IS NULL THEN 'requested' ELSE 'refunded' END AS status,
        coalesce(r.amount,o.total) AS amount,coalesce(r.created,q.created) AS updated
        FROM shop_refund_requests q FULL JOIN shop_refunds r ON r.order_id=q.order_id
        JOIN shop_orders o ON o.id=coalesce(q.order_id,r.order_id)
        UNION ALL SELECT kind||':'||id,'Test Wallet','refunded',amount,created FROM ledger WHERE kind IN ('game_refund','refund')
        UNION ALL SELECT 'sandbox:'||r.reference,'Test deposit',d.status,d.provider_refunded,r.requested_at
        FROM test_deposit_refunds r JOIN test_deposits d USING(reference)""", editor='finance'),
    'pricing': Resource('finance', """SELECT 'service:'||id AS id,'Social service' AS label,'changed' AS status,
        service_id::text AS item,previous AS previous_price,current AS price,created AS updated FROM price_history
        UNION ALL SELECT 'package:'||id,'Game package','changed',package_id::text,NULL,retail,created FROM game_price_history
        UNION ALL SELECT 'social:'||id,'24Social','changed',external_id,NULL,price,created FROM social_catalog_prices
        UNION ALL SELECT 'current-package:'||id,name,'current',id::text,NULL,retail,checked FROM game_packages
        UNION ALL SELECT 'current-service:'||id,name,'current',id::text,NULL,price,NULL FROM services
        UNION ALL SELECT 'current-product:'||id,name,'current',id::text,NULL,price,updated FROM shop_products"""),
    'promotions': Resource('finance', f'''SELECT code AS id,code AS label,
        {COUPON_STATUS} AS status,{ADMIN_COUPON_FIELDS} FROM coupons'''),
    'membership': Resource('users', """SELECT id,label,'configured' AS status,discount,
        (SELECT count(*) FROM users WHERE membership=m.id) AS members FROM memberships m"""),
    'content': Resource('support', """SELECT slug AS id,title AS label,state AS status,category,game,
        publish_at AS updated FROM market_articles""", editor='content'),
    'images': Resource('catalog', """SELECT id::text,alt AS label,status,entity,reference,role,updated
        FROM media_assets""", editor='assets'),
    'seo': Resource('support', """SELECT entity||':'||reference||':'||locale AS id,title AS label,
        state AS status,locale,entity,version,updated FROM localized_content
        UNION ALL SELECT source_path,target_path,'redirect:'||status,NULL,'redirect',NULL,updated FROM seo_redirects
        UNION ALL SELECT path,path,CASE WHEN include_in_sitemap THEN 'sitemap' ELSE 'excluded' END,
            NULL,'search_policy',NULL,updated FROM search_page_policy""", editor='seo'),
    'notifications': Resource('support', f"""SELECT event_id::text AS id,kind AS label,status,channel,
        delivered_count AS recipients,attempts,last_error,last_failure_at,published_at AS updated
        FROM ({DELIVERY_STATUS}) AS deliveries""", editor='support'),
    'support': Resource('support', """SELECT id::text,'Support ticket' AS label,status,created AS updated
        FROM tickets""", editor='support'),
    'system': Resource('backup', """SELECT id::text,action AS label,'recorded' AS status,actor_id,created AS updated
        FROM audit_log"""),
}

# Reports use categorical aggregates over canonical rows. A separate permission
# grants access to these summaries without access to customer or transaction rows.
REPORTS = """
    SELECT 'game' AS scope,'orders' AS metric,count(*) AS total,coalesce(sum(retail),0) AS amount
      FROM game_orders WHERE mode='MOCK'
    UNION ALL SELECT 'social','orders',count(*),coalesce(sum(total),0) FROM orders WHERE mode='TEST'
    UNION ALL SELECT 'shop','delivered',count(*),coalesce(sum(total),0) FROM shop_orders WHERE state='delivered'
    UNION ALL SELECT 'shop','refunded',count(*),coalesce(sum(amount),0) FROM shop_refunds
    UNION ALL SELECT 'payments','demo',count(*),coalesce(sum(amount),0) FROM demo_payments
    UNION ALL SELECT 'payments','sandbox_paid',count(*),coalesce(sum(amount),0) FROM test_deposits WHERE status='paid'
    UNION ALL SELECT 'support','open',count(*),NULL FROM tickets WHERE status='open'
"""

REPORT_SOURCE = f"SELECT scope||':'||metric AS id,scope AS label,metric AS status,total,amount FROM ({REPORTS}) AS metrics"

BUSINESS = """
    SELECT 'audit' AS id,'System activity' AS label,'records' AS status,count(*) AS total,'count' AS unit FROM audit_log
    WHERE :owner HAVING :owner
    UNION ALL SELECT 'customers','Active customers','active',count(*),'count' FROM users u
        WHERE :customers AND role='customer' AND suspended=0
          AND NOT EXISTS(SELECT 1 FROM role_assignments a WHERE a.user_id=u.id)
        HAVING :customers
    UNION ALL SELECT 'catalog','Published products','published',count(*),'count' FROM shop_products
        WHERE :catalog AND state='published' HAVING :catalog
    UNION ALL SELECT 'orders','Orders','all',(
        (SELECT count(*) FROM orders)+(SELECT count(*) FROM game_orders)+(SELECT count(*) FROM shop_orders)),'count' WHERE :orders
    UNION ALL SELECT 'payments','Sandbox payments','paid',count(*),'count' FROM test_deposits
        WHERE :finance AND status='paid' HAVING :finance
    UNION ALL SELECT 'sales','Net digital-shop test sales','net',coalesce(sum(total),0),'satang'
        FROM shop_orders WHERE :finance AND state='delivered' HAVING :finance
    UNION ALL SELECT 'support','Open support tickets','open',count(*),'count' FROM tickets
        WHERE :support AND status='open' HAVING :support
"""
