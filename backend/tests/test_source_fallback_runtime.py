"""Exercise the receipt-backed public projection during failed reads in rollback-only QA."""
import json
from uuid import uuid4

import pytest
from sqlalchemy import text
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login
from test_social_catalog_contract import approved_row

import provider_payload
import provider_sync
import server
from app.api.v1.social_catalog import public_services
from app.database.legacy_contract import DomainConnection
from app.main import app
from app.workers import celery_app as worker


def publication(service_id):
    with app.state.engine.begin() as db:
        visible = next(s for s in public_services(db) if s['id'] == service_id)
        draft = db.execute(text("""SELECT d.payload,d.available,d.imported,d.review_status,d.reviewed_at,
            c.price,c.version,c.state,c.review_note,c.reviewer,c.reviewed_at FROM provider_drafts d
            JOIN social_catalog c USING(external_id) WHERE d.external_id=:id"""), {'id': service_id}).one()
        receipt = db.execute(text("""SELECT id,created,summary FROM provider_sync_log
            WHERE action='services' AND outcome='ok' AND summary::jsonb->>'complete'='true'
            ORDER BY id DESC LIMIT 1""")).one()
        return visible, tuple(draft), tuple(receipt)


@pytest.mark.parametrize('origin', ['scheduled', 'admin_schedule', 'manual'])
def test_partial_read_preserves_published_offer_and_success_time(isolated_catalog_client, monkeypatch, origin):
    client = isolated_catalog_client
    owner = admin_login(client)
    service_id = str(10**12 + uuid4().int % 10**12)
    row = approved_row(service_id, reviewer=owner['id'])
    payload = {**json.loads(row['payload']), 'name': row['source_name'], 'category': row['source_category']}
    row['payload'] = json.dumps(payload)
    monkeypatch.setenv('SOCIALONE_QA_INSTANCE', uuid4().hex)
    with app.state.engine.begin() as db:
        db.execute(text("""INSERT INTO provider_drafts
            (external_id,name,category,payload,available,review_status,reviewed_by,reviewed_at)
            VALUES(:external_id,:source_name,:source_category,:payload,1,'approved',:reviewer,now())"""), row)
        db.execute(text("""INSERT INTO social_catalog(external_id,state,name,platform,category,
            description,price,rate_unit,policy_url,review_note,reviewer,reviewed_at,is_fixture)
            VALUES(:external_id,'Published',:name,:platform,:category,:description,:price,:rate_unit,
            :policy_url,:review_note,:reviewer,now(),true)"""), row)
        receipt = {'complete': True, 'origin': 'qa-host-read', 'received': 1,
                   'source_hashes': provider_sync.source_fingerprints([payload])}
        db.execute(text("""INSERT INTO provider_sync_log(action,outcome,summary)
            VALUES('services','ok',:receipt)"""), {'receipt': json.dumps(receipt)})
    before = publication(service_id)
    assert before[0]['price'] == row['price']
    new_id = str(int(service_id) + 1)
    snapshot = provider_payload.validate('services', [
        {**payload, 'rate': '999.99'}, {**payload, 'service': new_id}, None,
    ], 'unused-test-token')
    assert snapshot['rejected'] == 1 and len(snapshot['services']) == 2

    def partial(action):
        assert action == 'services'
        return snapshot

    monkeypatch.setattr(server.socialone, 'provider_allowed', lambda db: True)
    monkeypatch.setattr(server, 'provider_read', partial)
    if origin == 'manual':
        post(client, 'admin/provider', {'action': 'services', 'import_drafts': True}, owner['csrf'], 502)
    else:
        with app.state.engine.begin() as db, pytest.raises(server.ApiError) as failed:
            worker.run_social_snapshot(DomainConnection(db), origin)
        assert failed.value.code == 502
    assert publication(service_id) == before
    with app.state.engine.begin() as db:
        assert not db.scalar(text('SELECT 1 FROM provider_drafts WHERE external_id=:id'), {'id': new_id})
        failure = db.execute(text("""SELECT id,outcome,summary FROM provider_sync_log
            WHERE action='services' ORDER BY id DESC LIMIT 1""")).one()
        assert failure.id > before[2][0] and failure.outcome == 'read_failed'
        assert json.loads(failure.summary) == {'origin': origin, 'http_status': 502}

