from contextlib import contextmanager
from functools import partial
from types import SimpleNamespace
from urllib.error import HTTPError, URLError

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import text
from test_commerce_runtime import post
from test_postgres_runtime import create_customer

import provider_payload
import server
from app.api.v1 import providers
from app.main import app


def test_status_money_and_unknown_states_are_not_guessed():
    result = provider_payload.validate('status', {'status': 'Completed', 'charge': '0.000001', 'remains': '0', 'start_count': '001', 'currency': 'THB'}, 'fixture-secret')
    assert result == {'status': 'Completed', 'charge': '0.000001', 'remains': '0', 'start_count': '1', 'currency': 'THB', 'known_state': True}
    assert not provider_payload.validate('status', {'status': 'New vendor state'}, 'fixture-secret')['known_state']


@pytest.mark.parametrize('payload', [[], {}, {'status': 'Done', 'charge': '-1'}, {'status': 'Done', 'remains': True}])
def test_status_malformed_response_fails_closed(payload):
    with pytest.raises(ValueError):
        provider_payload.validate('status', payload, 'fixture-secret')


def test_authorized_status_requires_staff_confirmation_and_redacts_provider_failure(client, monkeypatch):
    user = create_customer(client)
    body = {'order_id': '123', 'authorized': True}
    post(client, 'market/staff/social-provider/order-status', body, user['csrf'], 403)
    admin = client.post('/api/v1/login', json={'email': 'admin@local.test', 'password': 'LocalAdmin123!'}).json()['user']
    post(client, 'market/staff/social-provider/order-status', {**body, 'authorized': False}, admin['csrf'], 422)
    calls = []
    def status(action, order_id=None):
        calls.append((action, order_id))
        return {'status': 'Completed', 'charge': '0.01', 'currency': 'THB', 'known_state': True}
    monkeypatch.setattr(server, 'provider_read', status)
    result = post(client, 'market/staff/social-provider/order-status', body, admin['csrf'])
    assert result['mode'] == 'LIVE_READ_ONLY' and calls == [('status', '123')]
    def failure(action, order_id=None):
        raise server.ApiError(502, 'Provider read failed')
    monkeypatch.setattr(server, 'provider_read', failure)
    post(client, 'market/staff/social-provider/order-status', body, admin['csrf'], 502)


def test_status_requires_owner_and_literal_confirmation_and_audits_read_failures(monkeypatch):
    owner = False
    allowed = False
    remote_calls = []
    committed_audits = []

    @contextmanager
    def marketplace(request, *, permission):
        assert permission == 'provider'
        audits = []
        db = SimpleNamespace(scalar=lambda query: '1' if allowed else '0',
                             execute=lambda query, params: audits.append(params))
        yield db, {'id': 7, 'is_owner': owner}
        committed_audits.extend(audits)

    def read(action, order_id):
        remote_calls.append((action, order_id))
        raise server.ApiError(429, 'Provider temporarily limited reads')

    monkeypatch.setattr(providers, 'marketplace', marketplace)
    monkeypatch.setattr(server, 'provider_read', read)
    test_app = FastAPI()
    test_app.include_router(providers.router)
    path = '/api/v1/market/staff/social-provider/order-status'
    body = {'order_id': '123', 'authorized': True}

    with TestClient(test_app) as browser:
        for confirmation in (1, 1.0, 'true', False):
            assert browser.post(path, json={**body, 'authorized': confirmation}).status_code == 422
        assert browser.post(path, json={**body, 'order_id': '123,456'}).status_code == 422
        assert browser.post(path, json=body).status_code == 403
        owner = True
        assert browser.post(path, json=body).status_code == 400
        assert remote_calls == [] and committed_audits == []

        allowed = True
        assert browser.post(path, json=body).status_code == 429
        assert remote_calls == [('status', '123')]
        assert committed_audits == [{'user': 7, 'action': 'social_authorized_order_status_failed', 'subject': '123'}]

        monkeypatch.setattr(server, 'provider_read', lambda action, order_id: {'status': 'Completed'})
        response = browser.post(path, json=body)
        assert response.status_code == 200
        assert response.json() == {'order_id': '123', 'mode': 'LIVE_READ_ONLY', 'result': {'status': 'Completed'}}
        assert committed_audits[-1] == {'user': 7, 'action': 'social_authorized_order_status', 'subject': '123'}


def test_social_status_transport_uses_only_explicit_id_and_fixed_provider(monkeypatch):
    from app.providers import http_transport
    monkeypatch.setenv('SOCIAL_API_ENABLED', '1')
    monkeypatch.setenv('SOCIAL_API_KEY', 'fixture-status-key')
    monkeypatch.delenv('SOCIAL_API_KEY_FILE', raising=False)
    monkeypatch.setenv('SOCIALONE_V4_HTTPX', '1')
    calls = []
    def transport(method, url, headers, body, **kwargs):
        http_transport.validate_request(method, url, body)
        calls.append((method, url, body))
        return 200, {'status': 'Partial', 'charge': '1.00001', 'currency': 'THB', 'remains': '2'}
    monkeypatch.setattr(http_transport, 'read_json', transport)
    assert server.provider_read('status', order_id='123')['charge'] == '1.00001'
    assert len(calls) == 1 and calls[0][1] == 'https://24social.in.th/api/v2'
    with pytest.raises(server.ApiError):
        server.provider_read('status')
    assert len(calls) == 1


@pytest.mark.parametrize('outcome,expected_status', [(429, 429), ('timeout', 504), (200, 502), (503, 502)])
def test_social_httpx_classifies_read_failures_once(monkeypatch, outcome, expected_status):
    from app.providers import http_transport

    monkeypatch.setenv('SOCIAL_API_ENABLED', '1')
    monkeypatch.setenv('SOCIALONE_V4_HTTPX', '1')
    monkeypatch.setattr(server, 'provider_key', lambda: 'fixture-key')
    calls = []

    def respond(request):
        calls.append((request.method, request.url.path))
        if outcome == 'timeout':
            raise httpx.ReadTimeout('fixture timeout')
        return httpx.Response(outcome, content=b'<html>fixture body</html>')

    transport = httpx.MockTransport(respond)
    monkeypatch.setattr(http_transport, 'read_json', partial(http_transport.read_json, transport=transport))
    with pytest.raises(server.ApiError) as error:
        server.provider_read('services')
    assert error.value.code == expected_status
    assert 'fixture' not in error.value.message
    assert calls == [('POST', '/api/v2')]


@pytest.mark.parametrize('outcome,expected_status', [(429, 429), ('timeout', 504), (503, 502)])
def test_social_urllib_classifies_read_failures_once(monkeypatch, outcome, expected_status):
    monkeypatch.setenv('SOCIAL_API_ENABLED', '1')
    monkeypatch.setenv('SOCIALONE_V4_HTTPX', '0')
    monkeypatch.setattr(server, 'provider_key', lambda: 'fixture-key')
    calls = []

    class MockOpener:
        def open(self, request, *, timeout):
            calls.append((request.method, request.full_url))
            if outcome == 'timeout':
                raise URLError(TimeoutError('fixture timeout'))
            raise HTTPError(request.full_url, outcome, 'fixture body', {}, None)

    monkeypatch.setattr(server, 'build_opener', lambda *args: MockOpener())
    with pytest.raises(server.ApiError) as error:
        server.provider_read('balance')
    assert error.value.code == expected_status
    assert 'fixture' not in error.value.message
    assert calls == [('POST', 'https://24social.in.th/api/v2')]


def test_social_urllib_preserves_successful_balance_payload(monkeypatch):
    from contextlib import nullcontext
    from types import SimpleNamespace

    monkeypatch.setenv('SOCIAL_API_ENABLED', '1')
    monkeypatch.setenv('SOCIALONE_V4_HTTPX', '0')
    monkeypatch.setattr(server, 'provider_key', lambda: 'fixture-key')
    response = SimpleNamespace(status=200, read=lambda limit: b'{"balance": 12.345, "currency": "THB"}')
    opener = SimpleNamespace(open=lambda request, timeout: nullcontext(response))
    monkeypatch.setattr(server, 'build_opener', lambda *args: opener)

    assert server.provider_read('balance') == {'balance': '12.345', 'currency': 'THB'}


def test_local_provider_disable_blocks_new_status_and_sync_before_transport(client, monkeypatch):
    from app.providers.social_sync import sync_social
    from app.workers.celery_app import domain

    admin = client.post('/api/v1/login', json={'email': 'admin@local.test', 'password': 'LocalAdmin123!'}).json()['user']
    calls = []
    monkeypatch.setattr(server, 'provider_read', lambda *args, **kwargs: calls.append(args))
    with app.state.engine.begin() as db:
        previous = db.scalar(text("SELECT value FROM application_settings WHERE key='provider_allowed'"))
        db.execute(text("UPDATE application_settings SET value='0' WHERE key='provider_allowed'"))
    try:
        assert client.get('/api/v1/market/staff/social-provider').json()['read_enabled'] is False
        post(client, 'market/staff/social-provider', {}, admin['csrf'], 400)
        post(client, 'market/staff/social-provider/order-status', {'order_id': '123', 'authorized': True}, admin['csrf'], 400)
        with domain() as api, api.db() as db:
            with pytest.raises(server.ApiError) as error:
                sync_social(db)
            assert error.value.code == 400
        assert calls == []
    finally:
        with app.state.engine.begin() as db:
            db.execute(text("UPDATE application_settings SET value=:value WHERE key='provider_allowed'"), {'value': previous})
