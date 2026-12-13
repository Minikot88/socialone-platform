-- PostgreSQL 17, isolated socialone_r2_rehearsal recovery at revision 0027_studio_locales.
-- Run with psql -qXAt -v ON_ERROR_STOP=1 after restoring the dump and its ACLs.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path = pg_catalog, public;
SET LOCAL TIME ZONE 'UTC';

WITH wallet_totals AS (
    SELECT user_id, sum(amount) AS amount FROM public.ledger GROUP BY user_id
), public_constraints AS (
    SELECT * FROM pg_constraint WHERE connamespace = 'public'::regnamespace
), expected_primary_keys(relation) AS (
    VALUES ('users'), ('ledger'), ('financial_journal'), ('orders'), ('order_events'),
           ('game_orders'), ('game_order_events'), ('game_provider_ledger'), ('shop_orders'),
           ('shop_checkouts'), ('shop_refunds'), ('affiliate_interests'), ('website_revisions'),
           ('studio_items'), ('studio_item_revisions'), ('sqlite_imports'), ('alembic_version')
), expected_foreign_keys(source, target, minimum) AS (
    VALUES ('ledger', 'users', 1), ('financial_journal', 'users', 1),
           ('orders', 'users', 1), ('orders', 'services', 1), ('orders', 'coupons', 1),
           ('order_events', 'orders', 1), ('game_orders', 'users', 1),
           ('game_orders', 'game_packages', 1), ('game_order_events', 'game_orders', 1),
           ('game_provider_ledger', 'game_orders', 1), ('shop_orders', 'users', 1),
           ('shop_orders', 'shop_products', 1), ('shop_orders', 'shop_checkouts', 1),
           ('shop_checkouts', 'users', 1), ('shop_refunds', 'shop_orders', 1),
           ('affiliate_interests', 'users', 1), ('affiliate_interests', 'affiliate_offers', 1),
           ('website_revisions', 'users', 1), ('studio_items', 'users', 2),
           ('studio_item_revisions', 'studio_items', 1), ('studio_item_revisions', 'users', 1)
), key_health AS (
    SELECT count(*) FILTER (WHERE c.contype = 'p') AS primary_keys,
           count(*) FILTER (WHERE c.contype = 'f') AS foreign_keys,
           count(*) FILTER (WHERE c.contype = 'p' AND (
               NOT c.convalidated OR NOT coalesce(i.indisvalid AND i.indisready AND i.indisprimary, false)
           )) AS invalid_primary_keys,
           count(*) FILTER (WHERE c.contype = 'f' AND (
               NOT c.convalidated OR NOT coalesce(i.indisvalid AND i.indisready AND i.indisunique, false)
               OR NOT EXISTS (SELECT 1 FROM pg_trigger t WHERE t.tgconstraint = c.oid AND t.tgisinternal)
               OR EXISTS (SELECT 1 FROM pg_trigger t WHERE t.tgconstraint = c.oid
                          AND t.tgenabled NOT IN ('O', 'A'))
           )) AS invalid_foreign_keys
    FROM public_constraints c LEFT JOIN pg_index i ON i.indexrelid = c.conindid
), key_gaps AS (
    SELECT (SELECT count(*) FROM expected_primary_keys e WHERE NOT EXISTS (
               SELECT 1 FROM public_constraints c
               WHERE c.contype = 'p' AND c.conrelid = to_regclass('public.' || e.relation)
           )) AS missing_primary_keys,
           (SELECT count(*) FROM expected_foreign_keys e WHERE e.minimum > (
               SELECT count(*) FROM public_constraints c WHERE c.contype = 'f'
                 AND c.conrelid = to_regclass('public.' || e.source)
                 AND c.confrelid = to_regclass('public.' || e.target)
           )) AS missing_foreign_keys
), app_history_policy(relation, allow_insert) AS (
    VALUES ('ledger', true), ('order_events', true), ('game_order_events', true),
           ('game_provider_ledger', true), ('shop_checkouts', true), ('shop_refunds', true),
           ('website_revisions', true), ('studio_item_revisions', true),
           ('alembic_version', false), ('sqlite_imports', false), ('financial_journal', false),
           ('financial_actual_payments', false), ('financial_actual_refunds', false),
           ('financial_actual_remaining', false), ('financial_balance_observations', false),
           ('financial_stock_events', false), ('financial_wallet_reservations', false)
), app_history_privileges AS (
    SELECT relation, allow_insert,
           has_table_privilege('socialone_app', 'public.' || relation, 'SELECT') AS can_read,
           has_table_privilege('socialone_app', 'public.' || relation, 'INSERT') AS can_insert,
           has_any_column_privilege('socialone_app', 'public.' || relation, 'INSERT') AS any_insert,
           has_any_column_privilege('socialone_app', 'public.' || relation, 'UPDATE')
               OR has_table_privilege('socialone_app', 'public.' || relation, 'DELETE,TRUNCATE') AS can_edit
    FROM app_history_policy
), website_chain AS (
    SELECT w.*, row_number() OVER (ORDER BY w.version) AS expected_version,
           prior.value AS prior_value
    FROM public.website_revisions w LEFT JOIN public.website_revisions prior ON prior.version = w.restored_from
), studio_translations AS (
    SELECT translations FROM public.studio_items
    UNION ALL
    SELECT snapshot->'translations' FROM public.studio_item_revisions WHERE snapshot ? 'translations'
), content_health AS (
    SELECT (SELECT count(*) FROM website_chain
            WHERE version <> expected_version OR jsonb_typeof(value) IS DISTINCT FROM 'object'
               OR (action = 'rollback' AND value IS DISTINCT FROM
                   CASE WHEN restored_from = 0 THEN '{}'::jsonb ELSE prior_value END)) AS website_issues,
           (SELECT count(*) FROM studio_translations s
            WHERE jsonb_typeof(s.translations) IS DISTINCT FROM 'object' OR EXISTS (
                SELECT 1 FROM jsonb_each(CASE WHEN jsonb_typeof(s.translations) = 'object'
                    THEN s.translations ELSE '{}'::jsonb END) AS locale(key, fields)
                WHERE locale.key NOT IN ('th','en','zh-hans','zh-hant','ja','ko','id','ms','vi','es','pt','fr','de','ar')
                   OR jsonb_typeof(locale.fields) IS DISTINCT FROM 'object' OR EXISTS (
                       SELECT 1 FROM jsonb_each(CASE WHEN jsonb_typeof(locale.fields) = 'object'
                           THEN locale.fields ELSE '{}'::jsonb END) AS field(key, value)
                       WHERE field.key NOT IN ('title','summary','body','image_alt')
                          OR jsonb_typeof(field.value) IS DISTINCT FROM 'string'
                   )
            )) AS studio_translation_issues,
           (SELECT count(*) FROM public.studio_item_revisions
            WHERE jsonb_typeof(snapshot) IS DISTINCT FROM 'object'
               OR snapshot->'id' IS DISTINCT FROM to_jsonb(item_id)) AS studio_revision_issues
), snapshot_rows(area, dataset, payload) AS (
    -- Only stable business columns feed the order fingerprints. Targets, UIDs,
    -- provider payloads, payment URLs, inventory secrets and credentials are excluded.
    SELECT 'orders', 'orders', jsonb_build_array(id,user_id,service_id,quantity,total,cost,status,created,mode,coupon_recorded)
        FROM public.orders
    UNION ALL SELECT 'orders', 'game_orders', jsonb_build_array(id,user_id,package_id,retail,expected_cost,status,created,mode)
        FROM public.game_orders
    UNION ALL SELECT 'orders', 'shop_orders', jsonb_build_array(id,user_id,product_id,checkout_id,total,cost,state,created)
        FROM public.shop_orders
    UNION ALL SELECT 'history', 'order_events', to_jsonb(r) FROM public.order_events r
    UNION ALL SELECT 'history', 'game_order_events', to_jsonb(r) FROM public.game_order_events r
    UNION ALL SELECT 'history', 'shop_checkouts', jsonb_build_array(id,user_id,subtotal,discount,total,fee,created)
        FROM public.shop_checkouts
    UNION ALL SELECT 'history', 'shop_refunds', jsonb_build_array(order_id,actor_id,amount,created) FROM public.shop_refunds
    UNION ALL SELECT 'history', 'refunded_orders', to_jsonb(r) FROM public.refunded_orders r
    UNION ALL SELECT 'financial', 'ledger', to_jsonb(r) FROM public.ledger r
    UNION ALL SELECT 'financial', 'journal', to_jsonb(r) FROM public.financial_journal r
    UNION ALL SELECT 'financial', 'actual_payments', to_jsonb(r) FROM public.financial_actual_payments r
    UNION ALL SELECT 'financial', 'actual_refunds', to_jsonb(r) FROM public.financial_actual_refunds r
    UNION ALL SELECT 'financial', 'actual_remaining', to_jsonb(r) FROM public.financial_actual_remaining r
    UNION ALL SELECT 'financial', 'provider_balances', to_jsonb(r) FROM public.financial_balance_observations r
    UNION ALL SELECT 'financial', 'provider_ledger', to_jsonb(r) FROM public.game_provider_ledger r
    UNION ALL SELECT 'financial', 'stock_events', to_jsonb(r) FROM public.financial_stock_events r
    UNION ALL SELECT 'financial', 'wallet_reservations', to_jsonb(r) FROM public.financial_wallet_reservations r
    UNION ALL SELECT 'financial', 'test_deposits', jsonb_build_array(reference,user_id,amount,currency,status,credited_at,provider_refunded,created_at)
        FROM public.test_deposits
    UNION ALL SELECT 'financial', 'test_deposit_refunds', jsonb_build_array(reference,requested_by,requested_at,confirmed_at)
        FROM public.test_deposit_refunds
    UNION ALL SELECT 'website', 'website_revisions', to_jsonb(r) FROM public.website_revisions r
    UNION ALL SELECT 'studio', 'studio_items', to_jsonb(r) FROM public.studio_items r
    UNION ALL SELECT 'studio', 'studio_item_revisions', to_jsonb(r) FROM public.studio_item_revisions r
), digest_rows(area, dataset, payload, wallet_user_id) AS (
    SELECT area, dataset, payload, NULL::bigint FROM snapshot_rows
    UNION ALL SELECT 'financial', 'wallet_balances', jsonb_build_array(id,balance), id FROM public.users
), row_hashes AS (
    SELECT area, wallet_user_id,
           encode(sha256(convert_to(jsonb_build_array(dataset, payload)::text, 'UTF8')), 'hex') AS hash
    FROM digest_rows
), areas(area, source_area) AS (
    VALUES ('orders', 'orders'), ('history', 'history'), ('financial', 'financial'),
           ('website', 'website'), ('studio', 'studio'), ('financial_before_journey', 'financial')
), journey_cutoff AS (
    SELECT nullif(current_setting('socialone.recovery_max_user', true), '')::bigint AS max_user_id
), fingerprints AS (
    -- Sort the fixed-width hashes so physical row order is irrelevant and duplicates are preserved.
    SELECT a.area, encode(sha256(convert_to(coalesce(string_agg(r.hash, '' ORDER BY r.hash COLLATE "C"), ''), 'UTF8')), 'hex') AS digest
    FROM areas a CROSS JOIN journey_cutoff c
    LEFT JOIN row_hashes r ON r.area = a.source_area AND (
        a.area <> 'financial_before_journey' OR r.wallet_user_id IS NULL
        OR c.max_user_id IS NULL OR r.wallet_user_id <= c.max_user_id
    )
    GROUP BY a.area
)
SELECT jsonb_build_object(
    'database', current_database(),
    'revision', (SELECT max(version_num) FROM public.alembic_version HAVING count(*) = 1),
    'tables', (SELECT count(*) FROM pg_tables WHERE schemaname = 'public'),
    'users', (SELECT count(*) FROM public.users),
    'max_user_id', (SELECT max(id) FROM public.users),
    'imports', (SELECT count(*) FROM public.sqlite_imports),
    'ledger_rows', (SELECT count(*) FROM public.ledger),
    'differences', (SELECT count(*) FROM public.financial_differences),
    'mismatches', (SELECT count(*) FROM public.users u LEFT JOIN wallet_totals l ON l.user_id = u.id
                   WHERE u.balance IS DISTINCT FROM coalesce(l.amount, 0)),
    'interest_rows', (SELECT count(*) FROM public.affiliate_interests),
    'unvalidated_constraints', (SELECT count(*) FROM public_constraints WHERE NOT convalidated),
    'invalid_indexes', (SELECT count(*) FROM pg_index i JOIN pg_class c ON c.oid = i.indrelid
                        WHERE c.relnamespace = 'public'::regnamespace AND NOT (i.indisvalid AND i.indisready)),
    'primary_keys', k.primary_keys,
    'foreign_keys', k.foreign_keys,
    'invalid_primary_keys', k.invalid_primary_keys,
    'invalid_foreign_keys', k.invalid_foreign_keys,
    'missing_primary_keys', g.missing_primary_keys,
    'missing_foreign_keys', g.missing_foreign_keys,
    'pk_valid', k.invalid_primary_keys = 0 AND g.missing_primary_keys = 0,
    'fk_valid', k.invalid_foreign_keys = 0 AND g.missing_foreign_keys = 0,
    'app_role_safe', (SELECT NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
                         AND NOT pg_has_role(oid, 'socialone_migrator', 'MEMBER')
                         AND has_schema_privilege(oid, 'public', 'USAGE')
                         AND NOT has_schema_privilege(oid, 'public', 'CREATE')
                      FROM pg_roles WHERE rolname = 'socialone_app'),
    'app_privilege_issues', (SELECT count(*) FROM app_history_privileges
                             WHERE NOT can_read OR can_edit
                                OR (allow_insert AND NOT can_insert) OR (NOT allow_insert AND any_insert)),
    'app_read_ledger', (SELECT can_read FROM app_history_privileges WHERE relation = 'ledger'),
    'app_edit_ledger', (SELECT can_edit FROM app_history_privileges WHERE relation = 'ledger'),
    'app_edit_revision', (SELECT can_edit OR any_insert FROM app_history_privileges WHERE relation = 'alembic_version'),
    'app_edit_journal', (SELECT can_edit OR any_insert FROM app_history_privileges WHERE relation = 'financial_journal'),
    'app_edit_interests', (SELECT bool_and(has_table_privilege('socialone_app','public.affiliate_interests',p.privilege))
                           FROM (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) AS p(privilege)),
    'receipt_column', EXISTS (
        SELECT 1 FROM pg_attribute WHERE attrelid = 'public.orders'::regclass
          AND attname = 'coupon_recorded' AND atttypid = 'boolean'::regtype AND attnotnull AND NOT attisdropped
    ),
    'interest_constraints', (SELECT string_agg(contype::text, '' ORDER BY contype) = 'cffp'
                            FROM public_constraints WHERE conrelid = 'public.affiliate_interests'::regclass AND convalidated),
    'interest_indexes', (SELECT count(*) = 2 FROM pg_index WHERE indrelid = 'public.affiliate_interests'::regclass
                         AND indisvalid AND indexrelid IN (to_regclass('public.affiliate_recent_by_user'),
                                                          to_regclass('public.affiliate_subscribed'))),
    'price_review_constraint', EXISTS (
        SELECT 1 FROM public_constraints WHERE conrelid = 'public.affiliate_offer_reviews'::regclass
          AND conname = 'affiliate_review_prices' AND contype = 'c' AND convalidated
    ),
    'review_alert_index', EXISTS (
        SELECT 1 FROM pg_index WHERE indrelid = 'public.market_outbox'::regclass
          AND indexrelid = to_regclass('public.affiliate_alert_per_review') AND indisunique AND indisvalid
    ),
    'order_counts', jsonb_build_object(
        'orders', (SELECT count(*) FROM public.orders),
        'game_orders', (SELECT count(*) FROM public.game_orders),
        'shop_orders', (SELECT count(*) FROM public.shop_orders)
    ),
    'order_history_counts', jsonb_build_object(
        'order_events', (SELECT count(*) FROM public.order_events),
        'game_order_events', (SELECT count(*) FROM public.game_order_events),
        'shop_checkouts', (SELECT count(*) FROM public.shop_checkouts),
        'shop_refunds', (SELECT count(*) FROM public.shop_refunds),
        'refunded_orders', (SELECT count(*) FROM public.refunded_orders)
    ),
    'website_rows', (SELECT count(*) FROM public.website_revisions),
    'website_issues', c.website_issues,
    'studio_rows', (SELECT count(*) FROM public.studio_items),
    'studio_translated_rows', (SELECT count(*) FROM public.studio_items WHERE translations <> '{}'::jsonb),
    'studio_revision_rows', (SELECT count(*) FROM public.studio_item_revisions),
    'studio_translation_issues', c.studio_translation_issues,
    'studio_revision_issues', c.studio_revision_issues,
    'studio_translation_constraint', EXISTS (
        SELECT 1 FROM pg_attribute a JOIN public_constraints t ON t.conrelid = a.attrelid
        WHERE a.attrelid = 'public.studio_items'::regclass AND a.attname = 'translations' AND NOT a.attisdropped
          AND a.atttypid = 'jsonb'::regtype AND a.attnotnull
          AND t.contype = 'c' AND t.convalidated AND t.conkey = ARRAY[a.attnum]
    ),
    'financial_before_journey', (SELECT digest FROM fingerprints WHERE area = 'financial_before_journey'),
    'digests', (SELECT jsonb_object_agg(area, digest) FROM fingerprints WHERE area <> 'financial_before_journey')
)
FROM key_health k CROSS JOIN key_gaps g CROSS JOIN content_health c;

COMMIT;
