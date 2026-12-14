"""Offline checks of source pricing requirements for reviewed Social services."""
import json
from types import SimpleNamespace
from unittest.mock import Mock

import pytest

import provider_sync
from app.api.v1 import social_catalog

SOURCE_PRICE = {'rate': '1.0123', 'currency': 'THB', 'rate_unit': '1000'}
REVIEWED = {
    'policy_url': 'https://support.google.com/youtube/answer/3399767',
    'review_note': 'Reviewed written permission and delivery scope.',
    'reviewer': 7, 'reviewed_at': '2026-12-01T00:00:00Z', 'is_fixture': False,
}


def catalog_row(source_price, retail_unit=1000, price=102, *, service_id='11'):
    return {
        'external_id': service_id,
        'payload': json.dumps({'service': service_id, 'type': 'Default', 'min': '1', 'max': '10000', **source_price}),
        'source_name': 'Video editing', 'source_category': 'YouTube - Editing', 'available': True,
        'state': 'Draft', 'name': 'Video editing', 'platform': 'YouTube', 'category': 'Editing',
        'description': 'Editing a supplied video file', 'price': price, 'rate_unit': retail_unit,
        'merchandising_featured': False,
    }


def approved_row(service_id='11', *, source_price=SOURCE_PRICE, retail_unit=1000, price=102, **changes):
    return {**catalog_row(source_price, retail_unit, price, service_id=service_id),
            **REVIEWED, 'state': 'Published', **changes}


def source_receipt(candidates, *, origin='cli', complete=True, outcome='ok'):
    return {'origin': origin, 'complete': complete, 'outcome': outcome,
            'source_hashes': provider_sync.source_fingerprints([json.loads(row['payload']) for row in candidates])}


def public_catalog_db(candidates, *receipts):
    def execute(statement, params):
        assert 'FROM provider_drafts' in str(statement)
        rows = [row for row in candidates if row['available'] and row['state'] == 'Published'
                and (params['fixture'] or not row['is_fixture'])]
        return SimpleNamespace(mappings=lambda: rows)

    def scalar(statement, params=None):
        sql = str(statement)
        if 'FROM website_revisions' in sql:
            return {'markets': {'social': True}}
        assert 'FROM provider_sync_log' in sql
        assert "outcome='ok'" in sql and "->>'complete'='true'" in sql
        assert "(:qa AND summary::jsonb->>'origin'='qa-host-read')" in sql
        assert "(NOT :qa AND summary::jsonb->>'origin' IN ('cli','manual','scheduled','admin_schedule'))" in sql
        origins = {'qa-host-read'} if params['qa'] else {'cli', 'manual', 'scheduled', 'admin_schedule'}
        return next((row['source_hashes'] for row in receipts
                     if row['origin'] in origins and row['complete'] and row['outcome'] == 'ok'), None)

    return SimpleNamespace(scalar=Mock(side_effect=scalar), execute=Mock(side_effect=execute))


@pytest.fixture(autouse=True)
def offline_catalog(monkeypatch):
    # Enable the read feature without exposing any configured secrets or transport.
    monkeypatch.setattr(social_catalog.server, 'os', SimpleNamespace(environ={'SOCIAL_API_ENABLED': '1'}))
    monkeypatch.setattr(social_catalog, 'native_preview', lambda request=None: False)
    monkeypatch.setattr(social_catalog, 'fixture_mode', lambda: False)


@pytest.mark.parametrize(('source_price', 'retail_unit', 'price'), [
    (SOURCE_PRICE, 1000, 102),
    ({**SOURCE_PRICE, 'rate_unit': '1'}, 1, 102),
])
def test_review_accepts_confirmed_matching_price(source_price, retail_unit, price):
    social_catalog.ensure_eligible(catalog_row(source_price, retail_unit, price))
    assert social_catalog.verified_price(source_price, price, retail_unit)


@pytest.mark.parametrize(('source_price', 'retail_unit', 'price'), [
    ({key: value for key, value in SOURCE_PRICE.items() if key != 'currency'}, 1000, 102),
    ({key: value for key, value in SOURCE_PRICE.items() if key != 'rate_unit'}, 1000, 102),
    ({**SOURCE_PRICE, 'rate_unit': 'per 1000'}, 1000, 102),
    ({**SOURCE_PRICE, 'rate_unit': '0'}, 1000, 102),
    ({**SOURCE_PRICE, 'currency': 'USD'}, 1000, 102),
    (SOURCE_PRICE, 1, 102),
    ({**SOURCE_PRICE, 'rate_unit': '1'}, 1000, 102),
    (SOURCE_PRICE, 1000, 101),
])
def test_metadata_review_does_not_verify_unconfirmed_or_below_cost_price(source_price, retail_unit, price):
    social_catalog.ensure_eligible(catalog_row(source_price, retail_unit, price))
    assert not social_catalog.verified_price(source_price, price, retail_unit)


def test_public_catalog_shows_approved_metadata_and_suppresses_unverified_prices():
    candidates = [
        approved_row(), approved_row('22', source_price={'rate': '1.0123'}),
        approved_row('33', retail_unit=1), approved_row('44', price=101),
        approved_row('55', policy_url=None), approved_row('66', policy_url='https://example.test/policy'),
        approved_row('77', reviewer=None), approved_row('88', review_note=''), approved_row('99', reviewed_at=None),
        approved_row('100', platform='Instagram'),
        approved_row('101', policy_url='http://support.google.com/youtube/answer/3399767'),
        approved_row('102', policy_url='https://user@support.google.com/youtube/answer/3399767'),
        approved_row('103', policy_url='https://support.google.com:8443/youtube/answer/3399767'),
        approved_row('104', policy_url='https://support.google.com/'),
        approved_row('105', name='YouTube followers'), approved_row('106', category='Buy likes'),
        approved_row('107', description='Get 1000 views'), approved_row('108', name='Synthetic QA video editing'),
        approved_row('109', price=None, retail_unit=None, source_price={}),
        approved_row('110', source_price={'type': 'Unsupported', 'rate': '1.0123'}),
        approved_row('111', source_price={'min': '11', 'max': '10', 'rate': '1.0123'}),
        approved_row('112', source_price={'min': True, 'rate': '1.0123'}),
    ]
    db = public_catalog_db(candidates, source_receipt(candidates))

    public = {row['service_id']: row for row in social_catalog.public_services(db)}

    assert set(public) == {'11', '22', '33', '44', '109'}
    assert public['11']['pricing_verified'] and public['11']['price'] == 102 and public['11']['rate_unit'] == 1000
    assert public['11']['featured'] is False
    for row in public.values():
        assert row['catalog_visible'] and not row['purchasable']
        assert (row['service_type'], row['minimum'], row['maximum']) == ('Default', 1, 10000)
        assert {'rate', 'payload', 'currency', 'balance', 'review_note'}.isdisjoint(row)
    for service_id in ('22', '33', '44', '109'):
        row = public[service_id]
        assert not row['pricing_verified'] and row['price'] is None
        assert row['rate_unit'] is None and row['unit'] is None


def test_explicit_isolated_fixture_keeps_public_projection_without_real_review_evidence(monkeypatch):
    monkeypatch.setattr(social_catalog, 'fixture_mode', lambda: True)
    candidate = {**catalog_row(SOURCE_PRICE, service_id='fixture-11'), 'name': 'Synthetic QA video editing',
                 'state': 'Published', 'is_fixture': True,
                 'merchandising_featured': True}
    db = public_catalog_db([candidate])

    public, = social_catalog.public_services(db)

    assert public['service_id'] == 'fixture-11'
    assert public['featured'] is True
    assert db.scalar.call_count == 1  # Only the website policy is consulted.
    monkeypatch.setattr(social_catalog, 'fixture_mode', lambda: False)
    assert social_catalog.public_services(public_catalog_db([candidate], source_receipt([candidate]))) == []


@pytest.mark.parametrize('origin', ['cli', 'manual', 'scheduled', 'admin_schedule'])
def test_main_public_catalog_uses_matching_read_receipt_without_dispatch(origin):
    candidate = approved_row()
    db = public_catalog_db([candidate], source_receipt([candidate], origin=origin))

    public, = social_catalog.public_services(db)

    assert public['service_id'] == '11'
    assert db.scalar.call_args.args[1] == {'qa': False}


@pytest.mark.parametrize(('origin', 'complete', 'outcome'), [
    ('qa-host-read', True, 'ok'), ('cli', False, 'ok'), ('cli', True, 'read_failed'),
])
def test_main_public_catalog_rejects_wrong_receipt_origin_or_status(origin, complete, outcome):
    candidate = approved_row()
    db = public_catalog_db([candidate], source_receipt([candidate], origin=origin, complete=complete, outcome=outcome))

    assert social_catalog.public_services(db) == []


def test_native_preview_requires_host_receipt_even_in_isolated_qa(monkeypatch):
    monkeypatch.setattr(social_catalog, 'fixture_mode', lambda: True)
    monkeypatch.setattr(social_catalog, 'native_preview', lambda request=None: True)
    candidate = approved_row()
    db = public_catalog_db([candidate], source_receipt([candidate]))
    assert social_catalog.public_services(db) == []
    assert db.scalar.call_args.args[1] == {'qa': True}

    db = public_catalog_db([candidate], source_receipt([candidate], origin='qa-host-read'))
    assert [item['service_id'] for item in social_catalog.public_services(db)] == ['11']


@pytest.mark.parametrize('invalid', ['absent-receipt', 'absent-hash', 'wrong-hash', 'changed-payload', 'wrong-service'])
def test_main_public_catalog_rejects_unbound_source_payload(invalid):
    candidate = approved_row()
    fields = json.loads(candidate['payload'])
    receipt = source_receipt([candidate])
    if invalid == 'absent-receipt':
        assert social_catalog.public_services(public_catalog_db([candidate])) == []
        return
    if invalid == 'absent-hash':
        receipt['source_hashes'].clear()
    elif invalid == 'wrong-hash':
        receipt['source_hashes']['11'] = '0' * 64
    elif invalid == 'changed-payload':
        candidate['payload'] = json.dumps({**fields, 'description': 'Edited editorial text'})
    else:
        fields['service'] = '22'
        candidate['payload'] = json.dumps(fields)
        receipt['source_hashes']['11'] = provider_sync.source_fingerprints([fields])['22']

    assert social_catalog.public_services(public_catalog_db([candidate], receipt)) == []


@pytest.mark.parametrize('invalid_payload', ['{', '[]', 'null'])
def test_bad_stored_payload_does_not_hide_a_distinct_verified_service(invalid_payload):
    valid, bad = approved_row(), approved_row('22')
    receipt = source_receipt([valid, bad])
    bad['payload'] = invalid_payload

    assert [row['service_id'] for row in social_catalog.public_services(public_catalog_db([bad, valid], receipt))] == ['11']


def test_provider_read_refuses_enabled_process_without_credentials(monkeypatch):
    construct_request = Mock(side_effect=AssertionError('Unexpected provider transport'))
    monkeypatch.setattr(social_catalog.server, 'Request', construct_request)

    with pytest.raises(social_catalog.server.ApiError) as error:
        social_catalog.server.provider_read('services')

    assert error.value.code == 400
    construct_request.assert_not_called()
