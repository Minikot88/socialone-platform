"""Local provider configuration and history for the staff operations panel.

This module never contacts either provider. Credentials are read only to report
whether the existing secret source is configured.
"""
from fastapi import APIRouter, Request
from sqlalchemy import text

import server
import term24
from app.api.v1.market_access import marketplace
from app.providers.social_sync import sync_interval_seconds
from app.publication import fixture_mode

router = APIRouter(prefix='/api/v1/admin-center/provider-operations', tags=['Admin Center'])

# Keep the newest catalog attempt independent of both the last success and the
# displayed history, which also includes balance and compatibility reads.
CATALOG_HEALTH_SELECT = """
    SELECT (SELECT successful FROM catalog_attempts ORDER BY id DESC LIMIT 1) AS latest_successful,
           (SELECT created FROM catalog_attempts WHERE successful ORDER BY id DESC LIMIT 1) AS last_success
"""
TERM_CATALOG_HEALTH = text("""WITH catalog_attempts AS NOT MATERIALIZED (
    SELECT id, created, outcome='ok' AS successful FROM game_sync_log
    WHERE ((:qa AND action='qa-host-read') OR (NOT :qa AND action IN ('sync','scheduled-sync')))
)""" + CATALOG_HEALTH_SELECT)
# Older sync summaries may be plain text. Guard the cast within CASE so invalid
# history remains visible without affecting either catalog health calculation.
SOCIAL_CATALOG_HEALTH = text("""WITH social_receipts AS NOT MATERIALIZED (
    SELECT id, created, outcome,
        CASE WHEN pg_input_is_valid(summary, 'jsonb') THEN summary::jsonb END AS receipt
    FROM provider_sync_log
    WHERE action='services'
), catalog_attempts AS NOT MATERIALIZED (
    SELECT id, created, COALESCE(outcome='ok' AND receipt->'complete' = 'true'::jsonb, FALSE) AS successful
    FROM social_receipts
    WHERE jsonb_typeof(receipt)='object' AND ((:qa AND receipt->>'origin'='qa-host-read') OR
        (NOT :qa AND receipt->>'origin' IN ('cli','manual','scheduled','admin_schedule')))
)""" + CATALOG_HEALTH_SELECT)


def _rows(db, query):
    return [dict(row) for row in db.execute(text(query)).mappings().all()]


@router.get('')
def provider_operations(request: Request):
    with marketplace(request, permission='provider') as (db, _):
        providers = _rows(db, """SELECT p.id,p.name,p.mode,s.enabled AS schedule_enabled,s.interval_minutes,s.next_run_at,
            s.last_attempt_at,s.last_outcome FROM providers p
            LEFT JOIN admin_provider_schedules s ON s.provider=p.id ORDER BY p.id""")
        social_allowed = db.scalar(text("SELECT value FROM application_settings WHERE key='provider_allowed'")) == '1'
        social_key = bool(server.provider_key())
        term_key = term24.has_key()
        for provider in providers:
            provider.setdefault('schedule_enabled', False)
            provider.update(configured=False, enabled=False, live_dispatch=False)
            if provider['id'] == '24term':
                provider.update(configured=term_key, enabled=term24.enabled(), live_dispatch=False)
            elif provider['id'] == '24social':
                provider.update(configured=social_key, enabled=server.provider_enabled() and social_allowed,
                                local_allowed=social_allowed, live_dispatch=False,
                                sync_interval_seconds=sync_interval_seconds())

        term_sync = _rows(db, """SELECT action,outcome,created FROM game_sync_log
            ORDER BY id DESC LIMIT 15""")
        social_sync = _rows(db, """SELECT action,outcome,created FROM provider_sync_log
            ORDER BY id DESC LIMIT 15""")
        qa = fixture_mode()
        catalog_health = {
            '24term': db.execute(TERM_CATALOG_HEALTH, {'qa': qa}).mappings().first(),
            '24social': db.execute(SOCIAL_CATALOG_HEALTH, {'qa': qa}).mappings().first(),
        }
        prices = _rows(db, """SELECT '24social' AS provider,service_id AS item,previous,current,created
            FROM price_history UNION ALL
            SELECT '24term' AS provider,package_id AS item,NULL::bigint AS previous,retail AS current,created
            FROM game_price_history ORDER BY created DESC LIMIT 30""")
        for provider in providers:
            catalog = catalog_health.get(provider['id']) or {}
            latest_successful = catalog.get('latest_successful')
            provider['last_sync'] = catalog.get('last_success')
            provider['last_sync_outcome'] = 'ok' if provider['last_sync'] else None
            provider['health'] = ('disabled' if not provider['enabled'] else 'unconfigured' if not provider['configured']
                                  else 'unknown' if latest_successful is None else 'ok' if latest_successful else 'failed')
        errors = [dict(entry, provider='24term') for entry in term_sync if entry['outcome'] not in ('ok', 'success')]
        errors.extend(dict(entry, provider='24social') for entry in social_sync
                      if entry['outcome'] not in ('ok', 'success'))
        errors.sort(key=lambda item: item['created'], reverse=True)
        # Deliberately omit provider response summaries, which may contain sensitive data.
        return {'providers': providers, 'sync': {'24term': term_sync, '24social': social_sync},
                'price_changes': prices[:30], 'errors': errors[:20],
                'mode': 'QA_FIXTURES' if qa else 'LOCAL', 'live_calls': False}
