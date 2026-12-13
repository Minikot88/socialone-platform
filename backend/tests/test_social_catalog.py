"""Public catalog publication requires a separate, current compliance decision."""
import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from types import SimpleNamespace
from uuid import uuid4

import pytest
from sqlalchemy import text
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login
from test_postgres_runtime import create_customer

import provider_payload
from app.database.legacy_contract import DomainConnection
from app.api.v1 import social_catalog
from app.main import app
from app.providers import social_sync


def staff_row(service_id, **changes):
    now = datetime(2026, 12, 13, tzinfo=timezone.utc)
    return {
        'external_id': service_id, 'source_name': 'Video editing', 'source_category': 'YouTube - Editing',
        'imported': now, 'payload': '{}', 'available': 1, 'state': 'Approved', 'version': 1,
        'name': 'Video editing', 'category': 'Editing', 'platform': 'YouTube',
        'description': 'Editing a supplied video file', 'price': 250, 'rate_unit': 1000,
        'policy_url': 'https://support.google.com/youtube/answer/3399767',
        'review_note': 'Reviewed the written delivery scope.', 'reviewed_at': now, 'reviewer': 7,
        'is_fixture': False, **changes,
    }


@pytest.mark.parametrize('changes', [
    {'reviewer': None},
    {'reviewed_at': None},
    {'review_note': 'short'},
    {'policy_url': 'https://example.test/policy'},
    {'platform': 'TikTok'},
])
def test_staff_catalog_reports_only_current_compliance_evidence(changes):
    assert social_catalog.staff_view(staff_row('11'))['compliance'] == 'Compliant'
    assert social_catalog.staff_view(staff_row('22', **changes))['compliance'] == 'Unreviewed'


def test_staff_catalog_counts_eligible_only_with_valid_review_evidence(monkeypatch):
    rows = [
        staff_row('11'),
        staff_row('22', policy_url='https://example.test/policy', state='Published'),
        staff_row('33', source_name='Buy YouTube likes', reviewer=None),
        staff_row('44', available=0),
    ]
    db = SimpleNamespace(execute=lambda _statement: SimpleNamespace(mappings=lambda: rows))

    @contextmanager
    def marketplace(_request, *, staff):
        assert staff
        yield db, {'permissions': ['catalog']}

    monkeypatch.setattr(social_catalog, 'marketplace', marketplace)
    summary = social_catalog.list_catalog(SimpleNamespace())['summary']
    assert summary['imported'] == 4 and summary['available'] == 3
    assert summary['reviewed'] == 2 and summary['restricted'] == 1
    assert summary['eligible'] == 1 and summary['held'] == 2


def test_source_price_history_survives_newer_unrelated_receipts():
    def valid_json(value, _type):
        try:
            json.loads(value)
            return True
        except (TypeError, ValueError):
            return False

    def extract_path(value, key, service_id):
        change = json.loads(value).get(key, {}).get(service_id) if value is not None else None
        return json.dumps(change) if change is not None else None

    class LocalHistoryDatabase:
        def __init__(self, connection):
            self.connection = connection

        def execute(self, statement, params):
            sql = str(statement).replace('CAST(summary AS jsonb)', 'summary')
            return SimpleNamespace(mappings=lambda: self.connection.execute(sql, params))

    with sqlite3.connect(':memory:') as connection:
        connection.row_factory = sqlite3.Row
        connection.create_function('pg_input_is_valid', 2, valid_json)
        connection.create_function('jsonb_extract_path', 3, extract_path)
        connection.executescript('''
            CREATE TABLE social_catalog_prices (id integer, external_id text, price integer,
                rate_unit integer, actor_id integer, created text);
            CREATE TABLE provider_sync_log (id integer primary key, action text, outcome text,
                created text, summary text);
        ''')
        change = {'previous': None, 'current': {'rate': '1.0123', 'currency': 'THB', 'rate_unit': '1000'}}
        quiet_service = json.dumps({'rate_changes': {'11': change}})
        other_service = json.dumps({'rate_changes': {'22': change}})
        connection.executemany('INSERT INTO provider_sync_log VALUES (?, ?, ?, ?, ?)', [
            (1, 'services', 'ok', 'first', quiet_service),
            *((number, 'services', 'ok', 'later', other_service) for number in range(2, 203)),
            (203, 'balance', 'ok', 'later', quiet_service),
            (204, 'services', 'read_failed', 'later', quiet_service),
            (205, 'services', 'ok', 'later', '{malformed historical receipt'),
        ])
        result = social_catalog.detail(LocalHistoryDatabase(connection), staff_row('11'))
        assert result['history'] == []
        assert result['source_price_history'] == [{'sync_id': 1, 'created': 'first', 'change': json.dumps(change)}]


def test_social_catalog_publication_and_price_history(isolated_catalog_client, monkeypatch):
    client = isolated_catalog_client
    root = 'market/staff/social-catalog'
    sid, restricted = (str(uuid4().int % 10**16 + 1) for _ in range(2))
    assert client.get('/api/v1/' + root).status_code == 401
    assert client.get(f'/api/v1/{root}/{sid}').status_code == 401
    customer = create_customer(client)
    assert client.get('/api/v1/' + root).status_code == 403
    assert client.get(f'/api/v1/{root}/{sid}').status_code == 403
    post(client, f'{root}/{sid}/status', {'version': '0' * 64, 'action': 'disable'}, customer['csrf'], 403)
    admin = admin_login(client)
    fields = {'service': sid, 'name': 'Video editing', 'category': 'YouTube - Editing',
              'type': 'Default', 'rate': '1.0123', 'currency': 'THB', 'rate_unit': '1000',
              'min': '1', 'max': '10', 'description': 'Editing a supplied video', 'refill': False}
    restricted_fields = {**fields, 'service': restricted, 'name': 'Buy YouTube likes'}
    monkeypatch.setattr(social_sync.socialone, 'provider_allowed', lambda db: True)
    monkeypatch.setattr(social_sync.server, 'provider_key', lambda: None)

    def sync(*items):
        # This fixture owns an outer rollback transaction. Only complete snapshots may publish changes.
        snapshot = provider_payload.validate('services', list(items), 'fixture-key')
        def read(action):
            if action == 'services':
                return snapshot
            assert action == 'balance'
            return {'currency': 'THB', 'balance': '0'}
        monkeypatch.setattr(social_sync.server, 'provider_read', read)
        with app.state.engine.connect() as db:
            return social_sync.sync_social(DomainConnection(db), origin='contract_fixture')

    with app.state.engine.connect() as db:
        previous_count = db.scalar(text('SELECT count(*) FROM provider_drafts WHERE available=1'))
    result = sync(fields, restricted_fields)
    assert result['new'] == 2 and result['removed'] == previous_count and result['complete']
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM social_catalog WHERE external_id IN (:sid,:restricted)'),
                         {'sid': sid, 'restricted': restricted}) == 0
    staged = {row['external_id']: row for row in client.get('/api/v1/' + root).json()['services']}
    assert staged[sid]['state'] == 'Draft' and staged[restricted]['state'] == 'Restricted'
    assert staged[sid]['fields'] == {key: value for key, value in fields.items()
                                    if key not in ('service', 'name', 'category')}
    assert staged[sid]['source_category'] == fields['category']
    repeat = sync(fields, restricted_fields)
    assert repeat['unchanged'] == 2 and repeat['removed'] == 0
    initial = client.get(f'/api/v1/{root}/{sid}').json()
    assert initial['version'] == staged[sid]['version']
    assert len(initial['source_price_history']) == 1
    settings = {'name': 'YouTube video editing', 'category': 'Editing', 'description': 'Editing a supplied video file',
                'platform': 'YouTube', 'price': 250, 'rate_unit': 1000}
    evidence = {'policy_url': 'https://support.google.com/youtube/answer/3399767',
                'note': 'Reviewer confirmed editing deliverable from written scope.'}
    def public():
        return client.get('/api/v1/market/catalog').json()['services']

    for code in (sid, restricted):
        path = f'{root}/{code}'
        row = client.get('/api/v1/' + path).json()
        saved = post(client, path, {**settings, 'version': row['version']}, admin['csrf'])
        payload = {'version': saved['version']}
        post(client, path + '/status', {**payload, 'action': 'publish'}, admin['csrf'], 409)
        if code == restricted:
            assert saved['state'] == 'Restricted'
            post(client, path + '/status', {**payload, **evidence, 'action': 'approve'}, admin['csrf'], 409)
            reviewed = post(client, path + '/status', {**payload, 'action': 'restrict',
                            'note': 'The provider listing offers artificial engagement.'}, admin['csrf'])
            assert reviewed['state'] == 'Restricted' and reviewed['reviewer'] == admin['id']
            continue
        assert saved['state'] == 'Draft'
        assert all(x['service_id'] != sid for x in public())
        post(client, path + '/status', {**payload, **evidence, 'policy_url': 'https://example.com', 'action': 'approve'}, admin['csrf'], 409)
        approved = post(client, path + '/status', {**payload, **evidence, 'action': 'approve'}, admin['csrf'])
        assert approved['state'] == 'Approved' and all(x['service_id'] != sid for x in public())
        published = post(client, path + '/status', {'version': approved['version'], 'action': 'publish'}, admin['csrf'])
        assert published['state'] == 'Published'
        visible = next(x for x in public() if x['service_id'] == sid)
        assert set(visible) == {'id', 'service_id', 'name', 'category', 'description', 'platform', 'price',
                                'unit', 'rate_unit', 'minimum', 'maximum', 'available', 'source', 'featured'}
        assert visible['price'] == 250 and visible['rate_unit'] == 1000
        assert visible['featured'] is False
        with monkeypatch.context() as env:
            env.setenv('SOCIALONE_FIXTURES', '0')
            assert all(x['service_id'] != sid for x in public())
        post(client, path, {**settings, 'version': saved['version']}, admin['csrf'], 409)
        post(client, path, {**settings, 'version': published['version'], 'price': 100}, admin['csrf'], 409)
        revised = post(client, path, {**settings, 'version': published['version'], 'price': 375}, admin['csrf'])
        assert revised['state'] == 'Draft' and revised['reviewer'] is None
        assert [entry['price'] for entry in revised['history']] == [375, 250]
        post(client, path + '/status', {'version': revised['version'], 'action': 'publish'}, admin['csrf'], 409)
        reviewed = post(client, path + '/status', {'version': revised['version'], **evidence, 'action': 'approve'}, admin['csrf'])
        published = post(client, path + '/status', {'version': reviewed['version'], 'action': 'publish'}, admin['csrf'])
        changed = sync({**fields, 'rate': '1.1234'}, restricted_fields)
        assert changed['changed'] == 1 and changed['removed'] == 0
        imported = client.get('/api/v1/' + path).json()
        assert imported['state'] == 'Draft' and imported['reviewer'] is None
        assert imported['fields']['rate'] == '1.1234' and imported['version'] != published['version']
        source_history = imported['source_price_history']
        assert len(source_history) == 2 and source_history[0]['sync_id'] > source_history[1]['sync_id']
        assert source_history[0]['change'] == {
            'previous': {'rate': '1.0123', 'currency': 'THB', 'rate_unit': '1000'},
            'current': {'rate': '1.1234', 'currency': 'THB', 'rate_unit': '1000'},
        }
        assert all(x['service_id'] != sid for x in public())
        post(client, path + '/status', {'version': published['version'], 'action': 'publish'}, admin['csrf'], 409)
        with app.state.engine.begin() as db:
            db.execute(text('UPDATE provider_drafts SET available=0 WHERE external_id=:id'), {'id': sid})
            db.execute(text('UPDATE provider_drafts SET available=1 WHERE external_id=:id'), {'id': sid})
        assert all(x['service_id'] != sid for x in public())
        draft = client.get('/api/v1/' + path).json()
        assert draft['state'] == 'Draft'
        reviewed = post(client, path + '/status', {'version': draft['version'], **evidence, 'action': 'approve'}, admin['csrf'])
        published = post(client, path + '/status', {'version': reviewed['version'], 'action': 'publish'}, admin['csrf'])
        assert published['reviewer'] == admin['id'] and published['reviewed_at'] == reviewed['reviewed_at']
        assert any(x['service_id'] == sid for x in public())

        disabled = post(client, path + '/status', {'version': published['version'], 'action': 'disable'}, admin['csrf'])
        assert disabled['state'] == 'Disabled' and disabled['version'] != published['version']
        assert disabled['reviewer'] is None and disabled['reviewed_at'] is None
        assert all(x['service_id'] != sid for x in public())

        draft = post(client, path + '/status', {'version': disabled['version'], 'action': 'draft'}, admin['csrf'])
        assert draft['state'] == 'Draft' and draft['version'] != disabled['version']
        assert draft['reviewer'] is None and draft['reviewed_at'] is None
        assert all(x['service_id'] != sid for x in public())
        with app.state.engine.connect() as db:
            actions = db.scalars(text('''SELECT action FROM audit_log WHERE subject=:id AND actor_id=:actor
                AND action IN ('social_catalog_disable','social_catalog_draft') ORDER BY id'''),
                {'id': sid, 'actor': admin['id']}).all()
        assert actions == ['social_catalog_disable', 'social_catalog_draft']
        with app.state.engine.begin() as db:
            db.execute(text("""INSERT INTO provider_sync_log(action,outcome,summary)
                SELECT 'services','ok',:summary FROM generate_series(1,201)"""),
                {'summary': json.dumps({'origin': 'contract_fixture', 'rate_changes': {restricted: {
                    'previous': None, 'current': {'rate': '1.0123'},
                }}})})
        after_unrelated_imports = client.get('/api/v1/' + path).json()
        assert after_unrelated_imports['source_price_history'] == source_history
