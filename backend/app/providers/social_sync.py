"""Read-only 24Social snapshots; catalog remains draft until local review."""
import json
import os

import provider_sync

import server
import socialone


def sync_interval_seconds():
    try:
        seconds = int(os.environ.get('SOCIALONE_SOCIAL_SYNC_SECONDS', '3600'))
    except ValueError:
        return 3600
    return max(60, min(86400, seconds))


def sync_social(db, origin='cli'):
    if not socialone.provider_allowed(db):
        raise server.ApiError(400, 'Provider ถูกปิดจากการตั้งค่า Local')
    if not provider_sync.catalog_sync_available(db, '24social'):
        raise server.ApiError(409, 'กำลังซิงก์แค็ตตาล็อก 24Social')
    snapshot = server.provider_read('services')
    complete, _ = provider_sync.snapshot_completeness(snapshot)
    if not complete:
        raise server.ApiError(502, 'แค็ตตาล็อก Provider ที่ได้รับไม่ครบถ้วน')
    db.execute('BEGIN IMMEDIATE')
    rate_changes = {}
    summary = provider_sync.sync_catalog(db, snapshot, rate_changes=rate_changes)
    receipt = {**summary, 'origin': origin, 'categories': len({r.get('category', '') for r in snapshot['services']})}
    receipt['source_hashes'] = provider_sync.source_fingerprints(snapshot['services'])
    if rate_changes:
        receipt['rate_changes'] = rate_changes
    db.execute("INSERT INTO provider_sync_log(action,outcome,summary) VALUES('services','ok',?)",
               (json.dumps(receipt),))
    db.commit()
    return {**summary, 'services': len(snapshot['services']), 'categories': receipt['categories']}


def record_failure(db, origin, status):
    summary = json.dumps({'origin': origin, 'http_status': status})
    db.execute("INSERT INTO provider_sync_log(action,outcome,summary) VALUES('services','read_failed',?)", (summary,))
    db.commit()


def main():
    from app.workers.celery_app import domain

    try:
        with domain() as api, api.db() as db:
            try:
                result = sync_social(db)
            except server.ApiError as error:
                db.rollback()
                if error.code != 409:
                    record_failure(db, 'cli', error.code)
                raise
        print(json.dumps({'provider': '24social', 'mode': 'LIVE_READ_ONLY', **result}))
    except server.ApiError as error:
        print(json.dumps({'provider': '24social', 'result': 'FAILED', 'status': error.code}))
        raise SystemExit(1) from None


if __name__ == '__main__':
    main()
