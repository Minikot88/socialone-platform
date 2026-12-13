import asyncio
from contextlib import nullcontext
from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from redis.exceptions import RedisError
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

from app.api.v1 import admin_center
from app.api.v1.market_access import RouteContext
from app.database.connection import REVISION
from app.main import app
from app.workers import celery_app as worker

BASE = '/api/v1/admin-center/'
MENUS = {
    'dashboard', 'customers', 'roles', 'providers', 'games', 'packages', 'services',
    'products', 'inventory', 'orders', 'payments', 'wallets', 'refunds', 'pricing',
    'promotions', 'membership', 'content', 'seo', 'notifications', 'support', 'reports', 'system',
    'security',
}


def grant(client, account, rights):
    owner = admin_login(client)
    role = post(client, 'admin/role', {'name': 'Admin ' + uuid4().hex, 'permissions': rights}, owner['csrf'])
    post(client, 'admin/role-assignment', {'id': account['id'], 'role_id': role['id']}, owner['csrf'])
    return role


@pytest.mark.parametrize('metadata_available', [True, False])
def test_system_status_requires_backup_permission_and_only_returns_observed_data(monkeypatch, metadata_available):
    observed = datetime(2026, 12, 13, tzinfo=UTC)
    query_count = 0

    class Database:
        def begin(self):
            return nullcontext(self)

        def begin_nested(self):
            return nullcontext()

        def scalar(self, statement):
            nonlocal query_count
            query_count += 1
            if 'alembic_version' in str(statement):
                if not metadata_available:
                    raise SQLAlchemyError('private database information')
                return REVISION
            assert str(statement) == 'SELECT count(*) FROM sqlite_imports'
            return 1

        def execute(self, statement):
            sql = str(statement)
            assert sql.strip().startswith('SELECT')
            if 'market_outbox' in sql:
                return self.result(pending=2, failed=1, latest_at=observed)
            assert 'admin_provider_schedules' in sql
            return self.result(enabled=0, due=0, failed=0, latest_at=None)

        @staticmethod
        def result(**row):
            class Result:
                def mappings(self):
                    return self

                def one(self):
                    return row

            return Result()

    test_app = FastAPI()
    test_app.include_router(admin_center.router)
    test_app.state.engine = Database()
    actor = {'role': 'admin', 'permissions': []}
    monkeypatch.setattr(RouteContext, 'session', lambda *_args, **_kwargs: actor)
    monkeypatch.delenv('SOCIALONE_REDIS_URL', raising=False)
    with TestClient(test_app) as browser:
        assert browser.get(BASE + 'system/status').status_code == 403
        assert query_count == 0
        actor['permissions'] = ['backup']
        actor['role'] = 'customer'
        assert browser.get(BASE + 'system/status').status_code == 403
        assert query_count == 0
        actor['role'] = 'admin'
        response = browser.get(BASE + 'system/status')

    assert response.status_code == 200
    result = response.json()
    assert result['revision'] == (REVISION if metadata_available else None)
    assert result['imported'] is (True if metadata_available else None)
    assert result['mode'] == 'LOCAL_TEST'
    assert result['database'] == 'postgresql'
    assert datetime.fromisoformat(result['observed_at']).utcoffset().total_seconds() == 0
    checks = {check['component']: check for check in result['checks']}
    assert checks['postgresql']['status'] == ('OK' if metadata_available else 'UNAVAILABLE')
    assert checks['postgresql']['latency_ms'] >= 0
    assert checks['postgresql']['checked_at']
    assert 'private database information' not in response.text
    assert checks['fastapi']['status'] == 'OK' and checks['fastapi']['latency_ms'] is None
    assert checks['redis']['status'] == 'NOT_CHECKED' and checks['redis']['reason'] == 'not_configured'
    assert checks['celery_queue']['checked_at'] is None
    assert checks['notification_outbox']['status'] == 'DEGRADED'
    assert checks['notification_outbox']['counts'] == {'pending': 2, 'failed': 1}
    assert datetime.fromisoformat(checks['notification_outbox']['latest_at']) == observed
    assert checks['provider_schedules']['counts'] == {'enabled': 0, 'due': 0, 'failed': 0}
    for component in ('celery_worker', 'celery_beat', 'nginx', 'ssr', 'frontend'):
        assert checks[component]['status'] == 'NOT_CHECKED' and checks[component]['checked_at'] is None


@pytest.mark.parametrize('queue_failure', [False, True])
def test_system_redis_probe_uses_one_bounded_read_and_redacts_errors(monkeypatch, queue_failure):
    calls = []

    class RedisConnection:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            pass

        async def ping(self):
            calls.append('ping')
            return True

        def pipeline(self, *, transaction):
            assert transaction is False
            return self

        def llen(self, key):
            calls.append(key)

        async def execute(self):
            if queue_failure:
                raise RedisError('message containing a private address')
            return [1, 2, 0, 0]

    def from_url(_url, **options):
        assert options['retry'].get_retries() == 0
        assert options['socket_timeout'] <= 1 and options['socket_connect_timeout'] <= 1
        return RedisConnection()

    monkeypatch.setenv('SOCIALONE_REDIS_URL', 'redis://redis:6379/0')
    monkeypatch.setattr(admin_center.Redis, 'from_url', from_url)
    redis, queue = asyncio.run(admin_center._system_redis_checks())
    assert calls == ['ping', 'celery', 'celery\x06\x163', 'celery\x06\x166', 'celery\x06\x169']
    assert redis.status == 'OK' and redis.source == 'redis_ping' and redis.latency_ms >= 0
    assert queue.status == ('UNAVAILABLE' if queue_failure else 'OK')
    assert queue.reason == ('probe_failed' if queue_failure else None)
    assert queue.counts == ({} if queue_failure else {'waiting': 3})
    assert 'private address' not in queue.model_dump_json()


def test_system_redis_probe_deadline_cancels_wait_without_retrying(monkeypatch):
    pings = 0

    class UnresponsiveRedis:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            pass

        async def ping(self):
            nonlocal pings
            pings += 1
            await asyncio.Future()

    monkeypatch.setenv('SOCIALONE_REDIS_URL', 'redis://redis:6379/0')
    monkeypatch.setattr(admin_center.Redis, 'from_url', lambda *_args, **_kwargs: UnresponsiveRedis())
    redis, queue = asyncio.run(asyncio.wait_for(admin_center._system_redis_checks(), timeout=2.5))
    assert pings == 1
    assert redis.status == 'UNAVAILABLE' and redis.reason == 'probe_failed'
    assert queue.status == 'NOT_CHECKED' and queue.reason == 'broker_unavailable'


def test_paginated_search_prioritizes_exact_id_over_substring_matches(client):
    from app.api.v1.admin_center import ListQuery, page_resource

    source = """SELECT * FROM (VALUES ('459','prefix-470','active'), ('470','customer','active'),
                 ('4701','another','active')) AS people(id,label,status)"""
    with app.state.engine.connect() as db:
        for direction in ('asc', 'desc'):
            query = ListQuery(q='470', size=1, direction=direction)
            first = page_resource(db, source, ('id', 'label'), query)
            assert first['total'] == 3
            assert first['rows'][0]['id'] == '470'
            follow = page_resource(db, source, ('id', 'label'), query.model_copy(update={'page': 2}))
            assert follow['rows'][0]['id'] == ('459' if direction == 'asc' else '4701')


def test_admin_menu_permission_and_database_matrix(client):
    assert client.get(BASE + 'menus').status_code == 401
    customer = create_customer(client)
    assert client.get(BASE + 'menus').status_code == 403
    owner = admin_login(client)
    offered = client.get(BASE + 'menus').json()['menus']
    assert len(offered) == len(MENUS)
    assert {item['id'] for item in offered} == MENUS
    for key in (*sorted(MENUS - {'security'}), 'images'):
        listing = client.get(BASE + 'lists/' + key)
        assert listing.status_code == 200, (key, listing.json())
        assert isinstance(listing.json()['rows'], list)
        assert 'no-store' in listing.headers['Cache-Control']
    assert client.get(BASE + 'lists/customers?sort=password').status_code == 422
    assert client.get(BASE + 'lists/customers?size=101').status_code == 422
    filtered = client.get(BASE + 'lists/customers', params={'q': str(customer['id']), 'status': 'active', 'size': 1}).json()
    assert filtered['rows'][0]['id'] == str(customer['id'])
    assert 'email' not in filtered['rows'][0]
    assert 'password' not in filtered['rows'][0]
    assert client.get(BASE + 'reports/export').headers['content-disposition'].startswith('attachment;')
    post(client, 'admin-center/bulk/customers', {'ids': [str(customer['id']), 'missing']}, owner['csrf'], 409)
    assert client.get(BASE + 'lists/customers', params={'q': str(customer['id']), 'status': 'active'}).json()['total'] >= 1
    for permission, allowed in [
        ('catalog', {'games', 'packages', 'services', 'products', 'inventory', 'images'}),
        ('finance', {'payments', 'wallets', 'refunds', 'pricing', 'promotions'}),
        ('support', {'content', 'seo', 'notifications', 'support'}),
        ('reports', {'reports'}),
        ('publish', set()),
    ]:
        delegate = create_customer(client)
        grant(client, delegate, [permission])
        login_customer(client, delegate)
        for key in (*sorted(MENUS - {'security'}), 'images'):
            response = client.get(BASE + 'lists/' + key)
            assert response.status_code == (200 if key in allowed | {'dashboard'} else 403), (permission, key)
        assert client.get(BASE + 'reports/export').status_code == (200 if permission == 'reports' else 403)
        if permission == 'reports':
            csv = client.get(BASE + 'reports/export').text
            assert csv.startswith('scope,metric,count,amount_satang')
            assert customer['email'] not in csv and 'user_id' not in csv


@pytest.mark.parametrize('entity', ['products', 'content', 'images', 'services'])
def test_drafts_require_distinct_reviewer_and_approved_version(client, monkeypatch, entity):
    monkeypatch.setenv('SOCIALONE_FIXTURES', '0')
    monkeypatch.setenv('SOCIALONE_SHOP_KEY', 'isolated-admin-test-stock-secret-12345')
    editor = create_customer(client)
    reviewer = create_customer(client)
    grant(client, editor, ['catalog', 'support', 'publish'])
    grant(client, reviewer, ['publish'])
    editor = login_customer(client, editor)
    mark = uuid4().hex[:10]
    product = {'sku': 'LOCAL-' + mark.upper(), 'name': 'Licensed add-on', 'game': 'Local title',
               'category': 'license', 'description': 'Download entitlement', 'platform': 'PC', 'region': 'TH',
               'warranty': 'Original terms', 'resale_record': 'Reviewed distribution rights', 'price': 1000,
               'cost': 800, 'markup_bps': 2500, 'state': 'draft', 'publication_verified': True}
    service = {'name': 'Design consultation ' + mark, 'category': 'Creative', 'platform': 'Local',
               'description': 'Consulting appointment', 'unit': 'hour', 'minimum': 1, 'maximum': 3,
               'cost': 1000, 'price': 1, 'markup_bps': 5000}
    article = {'slug': 'studio-' + mark, 'title': 'Studio release', 'summary': 'Release note', 'body': 'Details',
               'category': 'news', 'source_url': 'https://24term.in.th/developer', 'verified': True,
               'publication_verified': True, 'state': 'draft'}
    asset = {'entity': 'article', 'reference': article['slug'], 'role': 'cover',
             'url': 'https://24term.in.th/images/cover.webp', 'source_url': 'https://24term.in.th/developer',
             'alt': 'Description of the approved cover', 'license_note': 'Reviewed rights documentation', 'status': 'pending'}
    asset.update(owner_name='Isolated fixture owner', rights_url='https://24term.in.th/terms',
                 usage_scope='editorial', provenance='official', rights_checked_at='2026-01-01T00:00:00Z')

    def save(route, body, expected=200):
        return post(client, route, body, editor['csrf'], expected)

    if entity == 'products':
        save('shop/staff/products', {**product, 'state': 'published'}, 409)
        ref = str(save('shop/staff/products', product)['id'])
        code = 'SYNTH-' + uuid4().hex
        save(f'shop/staff/products/{ref}/stock', {'codes': [code]})
        assert code not in client.get(BASE + 'lists/inventory').text
        assert 'ciphertext' not in client.get(BASE + 'lists/inventory').text
    elif entity == 'content':
        save('market/staff/articles', {**article, 'state': 'published'}, 409)
        ref = save('market/staff/articles', article)['slug']
    elif entity == 'images':
        save('market/staff/articles', article)
        save('market/staff/assets', {**asset, 'status': 'approved'}, 409)
        ref = str(save('market/staff/assets', asset)['id'])
        with app.state.engine.begin() as db:
            db.execute(text("UPDATE media_assets SET http_status=200,media_type='image/webp',health_checked_at=now() WHERE id=:id"), {'id':int(ref)})
    else:
        save('admin-center/services', {**service, 'confirmed': False}, 422)
        saved = save('admin-center/services', {**service, 'confirmed': True})
        assert saved['price'] == 1500
        ref = str(saved['id'])
        save('admin/service', {'id': int(ref), 'price': 1500, 'active': 1}, 409)
    review = {'entity': entity, 'reference': ref}
    rid = save('admin-center/reviews', review)['id']
    assert save('admin-center/reviews', review)['id'] == rid
    route = f'admin-center/reviews/{rid}/decision'
    save(route, {'decision': 'approve'}, 403)
    if entity == 'products':
        save('shop/staff/products', {**product, 'description': 'Revised entitlement'})
        reviewer = login_customer(client, reviewer)
        post(client, route, {'decision': 'approve'}, reviewer['csrf'], 409)
        editor = login_customer(client, editor)
        rid = save('admin-center/reviews', review)['id']
        route = f'admin-center/reviews/{rid}/decision'
    reviewer = login_customer(client, reviewer)
    assert client.get(BASE + f'reviews/{rid}').json()['can_decide']
    assert post(client, route, {'decision': 'approve'}, reviewer['csrf'])['state'] == 'approved'
    post(client, route, {'decision': 'approve'}, reviewer['csrf'], 409)
    admin_login(client)
    listed = client.get(BASE + 'lists/' + entity, params={'q': ref, 'status': 'approved' if entity == 'images' else 'published'}).json()
    assert ref in [item['id'] for item in listed['rows']]
    if entity == 'products':
        assert code not in client.get(BASE + 'lists/system').text


def test_provider_schedule_runs_due_read_only_jobs_and_respects_pause(client, monkeypatch):
    owner = admin_login(client)
    body = {'provider': '24term', 'enabled': True, 'interval_minutes': 15}
    post(client, 'admin-center/providers/schedule', body, '', 403)
    post(client, 'admin-center/providers/schedule', body, owner['csrf'])
    calls = []
    monkeypatch.setattr(worker, 'read_provider_snapshot', lambda provider: calls.append(provider) or 'ok')
    worker.admin_provider_schedules('24term')
    assert calls == []
    with app.state.engine.begin() as db:
        db.execute(text("UPDATE admin_provider_schedules SET next_run_at=now()-interval '1 minute' WHERE provider='24term'"))
    worker.admin_provider_schedules('24term')
    worker.admin_provider_schedules('24term')
    assert calls == ['24term']
    provider = client.get(BASE + 'lists/providers', params={'q': '24term'}).json()['rows'][0]
    assert provider['last_outcome'] == 'ok'
    post(client, 'admin-center/providers/schedule', {**body, 'enabled': False}, owner['csrf'])
    worker.admin_provider_schedules('24term')
    assert calls == ['24term']


def test_owner_role_revocation_and_membership_management(client):
    actor = create_customer(client)
    role = grant(client, actor, ['users', 'finance'])
    actor = login_customer(client, actor)
    name = 'local-' + uuid4().hex[:10]
    body = {'confirmed': True, 'id': name, 'label': 'Local member tier', 'discount': 15}
    post(client, 'admin-center/membership', body, actor['csrf'])
    post(client, 'admin-center/membership', {**body, 'discount': 17}, actor['csrf'])
    assert client.get(BASE + 'lists/membership', params={'q': name}).json()['rows'][0]['discount'] == 17
    assert client.get(BASE + 'system/status').status_code == 403
    post(client, 'admin/role', {'id': role['id'], 'delete': True}, actor['csrf'], 403)
    post(client, 'admin-center/membership/standard/delete', {'confirmed': True}, actor['csrf'], 409)
    post(client, 'admin-center/membership/' + name + '/delete', {'confirmed': True}, actor['csrf'])
    token = client.cookies.get('socialone_v4_session')
    client.cookies.clear()
    owner = admin_login(client)
    post(client, 'admin/role-assignment', {'id': actor['id'], 'role_id': None}, owner['csrf'])
    assert client.get(BASE + 'lists/membership', headers={'Cookie': 'socialone_v4_session=' + token}).status_code == 403


def test_search_sort_paging_bulk_and_audit(client):
    owner = admin_login(client)
    suffix = uuid4().hex[:10].upper()
    codes = [f'{suffix}-{tag}' for tag in ('A', 'B', 'C')]
    for code in codes:
        post(client, 'admin/coupon', {'code': code, 'discount': 5, 'active': 1}, owner['csrf'])
    query = {'q': suffix, 'status': 'active', 'sort': 'label', 'direction': 'desc', 'size': 1}
    first = client.get(BASE + 'lists/promotions', params=query).json()
    second = client.get(BASE + 'lists/promotions', params={**query, 'page': 2}).json()
    assert first['total'] == second['total'] == 3
    assert [first['rows'][0]['id'], second['rows'][0]['id']] == list(reversed(codes[1:]))
    assert post(client, 'admin-center/bulk/promotions', {'confirmed': True, 'ids': codes[:2]}, owner['csrf']) == {'updated': 2}
    assert client.get(BASE + 'lists/promotions', params={'q': suffix, 'status': 'disabled'}).json()['total'] == 2
    with app.state.engine.connect() as connection:
        logs = connection.scalars(text("""SELECT subject FROM audit_log WHERE actor_id=:id
            AND action='admin_bulk_promotions' ORDER BY id DESC LIMIT 2"""), {'id': owner['id']}).all()
    assert logs == ['promotion', 'promotion']
