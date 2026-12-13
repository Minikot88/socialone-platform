"""Affiliate source policy and isolated PostgreSQL staff administration regressions."""
from uuid import uuid4

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.pool import StaticPool
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

from app.api.v1 import affiliate_sources
from app.api.v1.affiliate_sources import (
    _destination_host,
    _feed_url,
    _policy_valid,
)
from app.api.v1.compatibility import RouteContext
from app.main import app
from server import ApiError

STAFF = 'affiliate/staff/'
SOURCES_URL = '/api/v1/' + STAFF + 'sources'
HISTORY_URL = '/api/v1/' + STAFF + 'feeds/{feed_id}/policy-checks'


@pytest.fixture
def source_allowlists(monkeypatch):
    monkeypatch.setenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS', 'merchant.example')
    monkeypatch.setenv('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS', 'feeds.example')


@pytest.mark.parametrize('url', [
    'http://feeds.example/catalog',
    'https://fixture:fixture@feeds.example/catalog',
    'https://feeds.example/catalog?fixture=1',
    'https://feeds.example/catalog#fixture',
    'https://feeds.example:/catalog',
    'https://feeds.example:8443/catalog',
    'https://127.0.0.1/catalog',
    'https://localhost/catalog',
    'https://feeds.example\\catalog',
])
def test_feed_url_rejects_disallowed_syntax(url):
    with pytest.raises(ValueError):
        _feed_url(url)


@pytest.mark.parametrize('host', ['https://merchant.example', 'merchant.example/catalog', 'merchant.example:443'])
def test_partner_accepts_a_host_without_url_parts(host):
    with pytest.raises(ValueError):
        _destination_host(host)


def test_static_policy_requires_both_exact_allowlists_and_enabled_hierarchy(source_allowlists):
    permitted = {
        'source_url': 'https://FEEDS.example.:443/catalog', 'destination_host': 'Merchant.example.',
        'feed_enabled': True, 'partner_enabled': True, 'network_enabled': True,
    }
    assert _feed_url(permitted['source_url']) == 'https://feeds.example/catalog'
    assert _destination_host(permitted['destination_host']) == 'merchant.example'
    assert _policy_valid(permitted)
    for key in ('feed_enabled', 'partner_enabled', 'network_enabled'):
        assert not _policy_valid({**permitted, key: False})
    assert not _policy_valid({**permitted, 'source_url': 'https://child.feeds.example/catalog'})
    assert not _policy_valid({**permitted, 'destination_host': 'child.merchant.example'})
    assert not _policy_valid({**permitted, 'source_url': 'https://feeds.example/catalog?fixture=1'})


def test_staff_sources_openapi_response_types():
    schema = app.openapi()
    routes = {
        'sources': ('get', 'StaffSources'), 'networks': ('post', 'NetworkRecord'),
        'partners': ('post', 'PartnerRecord'), 'feeds': ('post', 'FeedRecord'),
        'feeds/{feed_id}/validate': ('post', 'FeedRun'),
        'feeds/{feed_id}/policy-checks': ('get', 'PolicyCheckPage'),
    }
    for path, (method, model) in routes.items():
        response = schema['paths']['/api/v1/' + STAFF + path][method]['responses']['200']
        assert response['content']['application/json']['schema'] == {'$ref': f'#/components/schemas/{model}'}


def test_policy_checks_use_per_feed_scope_with_bounded_lossless_cursor(monkeypatch):
    # Exercise the SQL and route against synthetic data with no shared database or HTTP service.
    candidate = FastAPI()
    candidate.include_router(affiliate_sources.router)
    # TestClient serves requests on another thread.
    candidate.state.engine = create_engine('sqlite://', poolclass=StaticPool, connect_args={'check_same_thread': False})
    identity = {'role': 'admin', 'permissions': ['catalog']}

    def session(*_args, csrf):
        assert csrf is False
        if not identity:
            raise ApiError(401, 'Sign in required')
        return identity

    monkeypatch.setattr(RouteContext, 'session', session)
    stamp = '2026-12-13T04:02:00Z'
    first_id = 9007199254740993  # Above JavaScript Number.MAX_SAFE_INTEGER.
    with candidate.state.engine.begin() as db:
        db.exec_driver_sql('CREATE TABLE affiliate_networks (id integer)')
        db.exec_driver_sql('CREATE TABLE affiliate_partners (id integer)')
        db.exec_driver_sql('''CREATE TABLE affiliate_feeds (id integer, partner_id integer, type text, source_url text,
            interval_minutes integer, enabled boolean, updated_by integer, updated_at text)''')
        db.exec_driver_sql('''CREATE TABLE affiliate_feed_runs (id integer primary key, feed_id integer, outcome text,
            received integer DEFAULT 0, drafted integer DEFAULT 0, rejected integer DEFAULT 0,
            actor_id integer DEFAULT 1, created_at text)''')
        db.execute(text('''INSERT INTO affiliate_feeds VALUES
            (1, 1, 'gear', 'https://feeds.example/quiet', 15, 1, 1, :stamp),
            (2, 1, 'gear', 'https://feeds.example/busy', 15, 1, 1, :stamp),
            (3, 1, 'gear', 'https://feeds.example/empty', 15, 1, 1, :stamp)'''), {'stamp': stamp})
        db.execute(text('INSERT INTO affiliate_feed_runs (id,feed_id,outcome,created_at) VALUES (:id,:feed,:outcome,:stamp)'), [
            {'id': first_id + i, 'feed': 1 if i < 3 else 2,
             'outcome': 'failed' if i == 2 else 'blocked' if i == 0 else 'validated', 'stamp': stamp}
            for i in range(205)
        ])

    history = HISTORY_URL.format(feed_id=1)
    try:
        with TestClient(candidate) as client:
            summary = client.get(SOURCES_URL + '?include_runs=false')
            assert summary.status_code == 200
            assert summary.json()['runs'] == []
            assert summary.json()['latest_policy_checks']['1']['id'] == str(first_id + 1)
            assert '3' not in summary.json()['latest_policy_checks']
            legacy = client.get(SOURCES_URL).json()
            assert len(legacy['runs']) == 200 and all(row['feed_id'] == 2 for row in legacy['runs'])

            first = client.get(history, params={'limit': 1})
            assert first.status_code == 200
            assert [row['id'] for row in first.json()['checks']] == [str(first_id + 1)]
            assert first.json()['next_before_id'] == str(first_id + 1)
            second = client.get(history, params={'before_id': first.json()['next_before_id'], 'limit': 1})
            assert second.status_code == 200
            assert [row['id'] for row in second.json()['checks']] == [str(first_id)]
            assert second.json()['next_before_id'] is None
            assert client.get(history, params={'limit': 51}).status_code == 422
            assert client.get(history, params={'before_id': 0}).status_code == 422
            assert client.get(HISTORY_URL.format(feed_id=3)).json() == {'checks': [], 'next_before_id': None}
            assert client.get(HISTORY_URL.format(feed_id=4)).status_code == 404
            identity['permissions'] = ['publish']
            assert client.get(history).status_code == 403
            identity.clear()
            assert client.get(history).status_code == 401
    finally:
        candidate.state.engine.dispose()


def test_staff_source_lifecycle_and_policy_run_history(isolated_catalog_client, source_allowlists, monkeypatch):
    client = isolated_catalog_client
    owner = admin_login(client)

    def deny_outbound(*_args, **_kwargs):
        pytest.fail('Affiliate URL policy validation attempted outbound HTTP')

    monkeypatch.setattr(httpx.HTTPTransport, 'handle_request', deny_outbound)
    monkeypatch.setattr(httpx.AsyncHTTPTransport, 'handle_async_request', deny_outbound)
    name = 'Synthetic network ' + uuid4().hex
    network = post(client, STAFF + 'networks', {'name': name}, owner['csrf'])
    assert network['enabled'] is False
    post(client, STAFF + 'networks', {'name': f' {name.upper()} '}, owner['csrf'], 409)
    post(client, STAFF + 'networks', {'id': 2**63 - 1, 'name': name}, owner['csrf'], 404)

    partner_data = {'network_id': network['id'], 'name': 'Synthetic partner',
                    'destination_host': 'Merchant.example.', 'enabled': True}
    post(client, STAFF + 'partners', {**partner_data, 'network_id': 2**63 - 1}, owner['csrf'], 404)
    post(client, STAFF + 'partners', {**partner_data, 'destination_host': 'child.merchant.example'}, owner['csrf'], 422)
    partner = post(client, STAFF + 'partners', partner_data, owner['csrf'])
    assert partner['destination_host'] == 'merchant.example'
    post(client, STAFF + 'partners', partner_data, owner['csrf'], 409)
    partner = post(client, STAFF + 'partners', {**partner_data, 'id': partner['id'],
                                               'name': 'Updated synthetic partner'}, owner['csrf'])
    assert partner['name'] == 'Updated synthetic partner'

    feed_data = {'partner_id': partner['id'], 'type': 'gear', 'source_url': 'https://feeds.example/catalog',
                 'interval_minutes': 15, 'enabled': True}
    post(client, STAFF + 'feeds', {**feed_data, 'partner_id': 2**63 - 1}, owner['csrf'], 404)
    post(client, STAFF + 'feeds', {**feed_data, 'source_url': 'https://child.feeds.example/catalog'}, owner['csrf'], 422)
    post(client, STAFF + 'feeds', {**feed_data, 'source_url': 'https://feeds.example/catalog?fixture=1'}, owner['csrf'], 422)
    post(client, STAFF + 'feeds', {**feed_data, 'interval_minutes': 14}, owner['csrf'], 422)
    feed = post(client, STAFF + 'feeds', feed_data, owner['csrf'])
    post(client, STAFF + 'feeds', {**feed_data, 'source_url': 'https://FEEDS.example.:443/catalog'}, owner['csrf'], 409)
    feed = post(client, STAFF + 'feeds', {**feed_data, 'id': feed['id'], 'interval_minutes': 60}, owner['csrf'])
    assert feed['interval_minutes'] == 60

    validate = STAFF + f'feeds/{feed["id"]}/validate'
    post(client, STAFF + f'feeds/{2**63 - 1}/validate', {}, owner['csrf'], 404)
    post(client, validate, {'enabled': True}, owner['csrf'], 422)
    blocked = post(client, validate, {}, owner['csrf'])
    assert blocked['outcome'] == 'blocked'
    network = post(client, STAFF + 'networks', {'id': network['id'], 'name': name, 'enabled': True}, owner['csrf'])
    accepted = post(client, validate, None, owner['csrf'])
    assert accepted['outcome'] == 'validated'
    monkeypatch.delenv('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS')
    withdrawn = post(client, validate, {}, owner['csrf'])
    assert withdrawn['outcome'] == 'blocked'
    post(client, STAFF + 'feeds', {**feed_data, 'id': feed['id']}, owner['csrf'], 422)
    feed = post(client, STAFF + 'feeds', {**feed_data, 'id': feed['id'], 'enabled': False}, owner['csrf'])
    for run in (blocked, accepted, withdrawn):
        assert run['actor_id'] == owner['id'] and run['feed_id'] == feed['id']
        assert (run['received'], run['drafted'], run['rejected']) == (0, 0, 0)

    response = client.get(SOURCES_URL)
    assert response.status_code == 200
    listed = response.json()
    assert network in listed['networks'] and partner in listed['partners'] and feed in listed['feeds']
    assert [run for run in listed['runs'] if run['feed_id'] == feed['id']] == [withdrawn, accepted, blocked]
    assert listed['latest_policy_checks'][str(feed['id'])]['id'] == str(withdrawn['id'])
    history = HISTORY_URL.format(feed_id=feed['id'])
    first = client.get(history, params={'limit': 2})
    assert first.status_code == 200
    assert [check['id'] for check in first.json()['checks']] == [str(withdrawn['id']), str(accepted['id'])]
    assert first.json()['next_before_id'] == str(accepted['id'])
    second = client.get(history, params={'before_id': first.json()['next_before_id']})
    assert second.status_code == 200
    assert [check['id'] for check in second.json()['checks']] == [str(blocked['id'])]
    assert second.json()['next_before_id'] is None
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM affiliate_offers WHERE feed_id=:id'), {'id': feed['id']}) == 0
        audits = db.execute(text('SELECT actor_id,action FROM audit_log WHERE subject=:subject ORDER BY id'),
                            {'subject': f'affiliate-feed:{feed["id"]}'}).all()
    assert audits == [(owner['id'], action) for action in (
        'affiliate_feed_created', 'affiliate_feed_updated', 'affiliate_feed_policy_blocked',
        'affiliate_feed_policy_validated', 'affiliate_feed_policy_blocked', 'affiliate_feed_updated',
    )]


def test_staff_source_routes_require_catalog_permission_and_csrf(isolated_catalog_client):
    client = isolated_catalog_client
    assert client.get(SOURCES_URL).status_code == 401
    assert client.get(HISTORY_URL.format(feed_id=1)).status_code == 401
    user = create_customer(client)
    assert client.get(SOURCES_URL).status_code == 403
    assert client.get(HISTORY_URL.format(feed_id=1)).status_code == 403
    requests = {'networks': {'name': 'Synthetic network'},
                'partners': {'name': 'Synthetic partner', 'network_id': 1, 'destination_host': 'merchant.example'},
                'feeds': {'partner_id': 1, 'type': 'gear', 'source_url': 'https://feeds.example/catalog',
                          'interval_minutes': 15}, 'feeds/1/validate': {}}
    for route, body in requests.items():
        post(client, STAFF + route, body, user['csrf'], 403)

    owner = admin_login(client)
    for route, body in requests.items():
        assert client.post('/api/v1/' + STAFF + route, json=body).status_code == 403
    role = post(client, 'admin/role', {'name': 'Synthetic reviewer ' + uuid4().hex,
                                      'permissions': ['publish']}, owner['csrf'])
    post(client, 'admin/role-assignment', {'id': user['id'], 'role_id': role['id']}, owner['csrf'])
    reviewer = login_customer(client, user)
    assert client.get(SOURCES_URL).status_code == 403
    assert client.get(HISTORY_URL.format(feed_id=1)).status_code == 403
    post(client, STAFF + 'networks', requests['networks'], reviewer['csrf'], 403)
