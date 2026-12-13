"""Shared rate-limit behavior that does not connect to an external Redis service."""
import hashlib
import hmac
import io
import json
import socket
from pathlib import Path

import pytest
from fastapi import BackgroundTasks, HTTPException, Request

import server
import socialone
from app.api.v1 import customer_security
from app.api.v1.compatibility import RouteContext
from socialone import RateLimits, RateLimitUnavailable, build_rate_limits

SYNTHETIC_KEY = bytes(range(32))


class AtomicRateLimitStore:
    def __init__(self):
        self.entries = {}
        self.now_ms = 1_000_000

    def eval(self, _script, _key_count, key, window, maximum, nonce):
        events = [event for event in self.entries.get(key, []) if event[0] > self.now_ms - int(window) * 1000]
        if len(events) >= int(maximum):
            self.entries[key] = events
            return 0
        events.append((self.now_ms, nonce))
        self.entries[key] = events
        return 1


def test_rate_limits_share_scope_and_expire_old_events_across_instances():
    store = AtomicRateLimitStore()
    first = RateLimits(redis_client=store, scope_key=SYNTHETIC_KEY)
    second = RateLimits(redis_client=store, scope_key=SYNTHETIC_KEY)
    first_peer = ('customer-recovery', 'request', 'peer', '192.0.2.1')
    second_peer = ('customer-recovery', 'request', 'peer', '192.0.2.2')

    assert first.accept_sensitive(first_peer, 2, 60)
    assert second.accept_sensitive(first_peer, 2, 60)
    assert not first.accept_sensitive(first_peer, 2, 60)
    assert second.accept_sensitive(second_peer, 2, 60)

    store.now_ms += 60_001
    assert second.accept_sensitive(first_peer, 2, 60)


def test_sensitive_redis_key_contains_only_a_versioned_hmac_of_the_scope():
    store = AtomicRateLimitStore()
    limiter = RateLimits(redis_client=store, scope_key=SYNTHETIC_KEY)
    scope = ('account', 'person@example.test')

    assert limiter.accept_sensitive(scope, 1, 30)
    canonical = json.dumps(scope, separators=(',', ':')).encode('utf-8')
    expected = 'socialone:rate-limit:private:v1:' + hmac.new(
        SYNTHETIC_KEY, b'SocialOne/private-rate-limit/scope/v1\x00' + canonical, hashlib.sha256,
    ).hexdigest()
    assert list(store.entries) == [expected]
    assert 'person@example.test' not in expected
    assert not expected.endswith(hashlib.sha256(canonical).hexdigest())
    alternate_key = RateLimits(redis_client=store, scope_key=bytes(reversed(SYNTHETIC_KEY)))
    assert alternate_key.accept_sensitive(scope, 1, 30)
    assert len(store.entries) == 2


def test_redis_failure_fails_closed_without_leaking_scope(caplog):
    class UnavailableStore:
        def eval(self, *_args):
            raise OSError('fixture backend unavailable')

    limiter = RateLimits(redis_client=UnavailableStore(), scope_key=SYNTHETIC_KEY)
    assert not limiter.accept(('provider', 'read'), 10, 60)
    with pytest.raises(RateLimitUnavailable) as rejected:
        limiter.accept_sensitive(('account', 'fixture@example.test'), 10, 60)
    assert str(rejected.value) == ''
    assert 'fixture@example.test' not in caplog.text
    assert 'fixture backend unavailable' not in caplog.text


def test_configured_redis_url_creates_a_client_without_fallback(monkeypatch):
    from redis import Redis

    store = AtomicRateLimitStore()
    selected = {}

    def create(url, **options):
        selected['url'] = url
        selected['options'] = options
        return store

    monkeypatch.setattr(Redis, 'from_url', create)
    limiter = RateLimits(redis_url='redis://redis:6379/0')
    assert limiter.redis_client is store
    assert selected['url'] == 'redis://redis:6379/0'
    assert selected['options']['socket_connect_timeout'] <= 0.25


def test_required_shared_limiter_rejects_missing_redis_configuration():
    with pytest.raises(RuntimeError, match='SOCIALONE_REDIS_URL is required'):
        build_rate_limits(require_shared=True)


def test_local_test_limiter_keeps_existing_window_semantics():
    limiter = RateLimits()
    assert limiter.accept(('test',), 1, 60)
    assert not limiter.accept(('test',), 1, 60)


def test_expired_local_sensitive_buckets_release_memory(monkeypatch):
    monkeypatch.setattr(socialone.time, 'monotonic', lambda: 100)
    limiter = RateLimits(scope_key=SYNTHETIC_KEY)
    assert limiter.accept_sensitive(('auth', 'peer', '192.0.2.1'), 1, 60)
    first = next(iter(limiter.requests))
    monkeypatch.setattr(socialone.time, 'monotonic', lambda: 161)
    assert limiter.accept_sensitive(('auth', 'peer', '192.0.2.2'), 1, 60)
    assert first not in limiter.requests


@pytest.mark.parametrize('raw', [SYNTHETIC_KEY.hex().encode(), SYNTHETIC_KEY.hex().encode() + b'\r\n'])
def test_dedicated_mount_loads_a_32_byte_key(monkeypatch, raw):
    monkeypatch.setattr(Path, 'open', lambda *_args: io.BytesIO(raw))
    assert socialone._scope_key_from_file('synthetic-fixture-path') == SYNTHETIC_KEY


@pytest.mark.parametrize('raw', [b'', b'n' * 64, b'a' * 63, b'a' * 67])
def test_invalid_key_does_not_disable_unrelated_shared_scopes(monkeypatch, raw):
    monkeypatch.setattr(Path, 'open', lambda *_args: io.BytesIO(raw))
    key = socialone._scope_key_from_file('synthetic-fixture-path')
    assert key is None
    limiter = RateLimits(redis_client=AtomicRateLimitStore(), scope_key=key)
    assert limiter.accept(('provider', 'read'), 1, 60)
    with pytest.raises(RateLimitUnavailable):
        limiter.accept_sensitive(('auth', 'peer', '192.0.2.1'), 1, 60)


def test_missing_key_mount_does_not_prevent_shared_limiter_initialization(monkeypatch):
    from redis import Redis

    def missing_file(*_args):
        raise FileNotFoundError('synthetic-fixture-path')

    monkeypatch.setattr(Path, 'open', missing_file)
    monkeypatch.setattr(Redis, 'from_url', lambda *_args, **_options: AtomicRateLimitStore())
    limiter = build_rate_limits('redis://redis:6379/0', require_shared=True, scope_key_file='synthetic-fixture-path')
    assert limiter.accept(('provider', 'read'), 1, 60)
    with pytest.raises(RateLimitUnavailable):
        limiter.accept_sensitive(('auth', 'peer', '192.0.2.1'), 1, 60)


def test_trusted_proxy_requires_current_exact_peer_and_one_valid_address(monkeypatch):
    nginx_peers = ['192.0.2.10']

    def dns(host, port, *, type):
        assert (host, port, type) == ('nginx', None, socket.SOCK_STREAM)
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, '', (nginx_peers[0], 0))]

    monkeypatch.setattr(socket, 'getaddrinfo', dns)
    limiter = RateLimits(trusted_proxy='nginx')
    assert limiter.peer_identity('192.0.2.10', ['::ffff:198.51.100.1']) == '198.51.100.1'
    with pytest.raises(RateLimitUnavailable):
        limiter.peer_identity('192.0.2.11', ['198.51.100.1'])
    with pytest.raises(RateLimitUnavailable):
        limiter.peer_identity('192.0.2.10', ['198.51.100.1', '198.51.100.2'])
    with pytest.raises(RateLimitUnavailable):
        limiter.peer_identity('192.0.2.10', ['198.51.100.1, 198.51.100.2'])
    with pytest.raises(RateLimitUnavailable):
        limiter.peer_identity('192.0.2.10', ())
    nginx_peers[0] = '192.0.2.11'
    with pytest.raises(RateLimitUnavailable):
        limiter.peer_identity('192.0.2.10', ['198.51.100.1'])
    assert limiter.peer_identity('192.0.2.11', ['198.51.100.1']) == '198.51.100.1'


def local_request(peer, forwarded=None):
    headers = [] if forwarded is None else [(socialone.RATE_LIMIT_CLIENT_HEADER.encode(), forwarded.encode())]
    return Request({'type': 'http', 'client': (peer, 1), 'headers': headers})


def test_recovery_request_limits_normalized_email_without_account_lookup(monkeypatch):
    limiter = RateLimits(redis_client=AtomicRateLimitStore(), scope_key=SYNTHETIC_KEY)
    monkeypatch.setattr(socialone, 'limits', limiter)
    monkeypatch.setenv('SOCIALONE_RECOVERY_SMTP_PORT', '1025')

    cases = (
        ('192.0.2.1', 'Person@Example.Test', 1),
        ('192.0.2.2', 'person@example.test', 0),
        ('192.0.2.2', 'other@example.test', 1),
    )
    for peer, email, task_count in cases:
        background = BackgroundTasks()
        body = customer_security.RecoveryRequest(email=email)
        assert customer_security.request_recovery(local_request(peer), body, background) == {'ok': True}
        assert len(background.tasks) == task_count


def test_native_qa_ignores_forged_forwarding_and_preserves_other_peer_quota(monkeypatch):
    monkeypatch.setattr(socialone, 'limits', RateLimits())
    monkeypatch.setenv('SOCIALONE_RECOVERY_SMTP_PORT', '1025')
    for idx in range(12):
        body = customer_security.RecoveryRequest(email=f'fixture-{idx}@example.test')
        assert customer_security.request_recovery(
            local_request('192.0.2.1'), body, BackgroundTasks(),
        ) == {'ok': True}

    body = customer_security.RecoveryRequest(email='other@example.test')
    with pytest.raises(HTTPException) as rejected:
        customer_security.request_recovery(
            local_request('192.0.2.1', forwarded='192.0.2.2'), body, BackgroundTasks(),
        )
    assert rejected.value.status_code == 429
    assert customer_security.request_recovery(
        local_request('192.0.2.2'), body, BackgroundTasks(),
    ) == {'ok': True}


def test_reset_has_an_independent_peer_quota(monkeypatch):
    monkeypatch.setattr(socialone, 'limits', RateLimits())
    body = customer_security.RecoveryReset(token='x' * 43, password=' ' * 10)
    for _ in range(20):
        with pytest.raises(HTTPException) as invalid:
            customer_security.reset_password(local_request('192.0.2.1'), body)
        assert invalid.value.status_code == 422  # Password validation stops before storage.

    for peer, expected in (('192.0.2.1', 429), ('192.0.2.2', 422)):
        with pytest.raises(HTTPException) as rejected:
            customer_security.reset_password(local_request(peer), body)
        assert rejected.value.status_code == expected


def test_missing_key_fails_login_and_recovery_before_business_logic(monkeypatch):
    monkeypatch.setenv('SOCIALONE_RECOVERY_SMTP_PORT', '1025')
    monkeypatch.setattr(socialone, 'limits', RateLimits(redis_client=AtomicRateLimitStore()))
    request = local_request('192.0.2.1')
    for path in ('/api/login', '/api/register'):
        with pytest.raises(server.ApiError) as auth_error:
            RouteContext(request).route(None, 'POST', path, {})
        assert auth_error.value.code == 503
        assert auth_error.value.message == socialone.AUTH_RATE_LIMIT_UNAVAILABLE

    background = BackgroundTasks()
    with pytest.raises(HTTPException) as recovery_error:
        customer_security.request_recovery(
            request, customer_security.RecoveryRequest(email='fixture@example.test'), background,
        )
    with pytest.raises(HTTPException) as reset_error:
        body = customer_security.RecoveryReset(token='x' * 43, password='fixture-password')
        customer_security.reset_password(request, body)
    assert recovery_error.value.status_code == reset_error.value.status_code == 503
    assert recovery_error.value.detail == reset_error.value.detail == socialone.AUTH_RATE_LIMIT_UNAVAILABLE
    assert background.tasks == []


def test_legacy_auth_and_compatibility_alias_share_the_transport_peer_budget(monkeypatch):
    limiter = RateLimits(redis_client=AtomicRateLimitStore(), scope_key=SYNTHETIC_KEY)
    monkeypatch.setattr(socialone, 'limits', limiter)
    direct = object.__new__(server.Handler)
    direct.client_address = ('192.0.2.1', 1)
    for _ in range(120):
        # Empty fixture requests stop at field validation without a DB connection.
        with pytest.raises(server.ApiError) as invalid:
            direct.route(None, 'POST', '/api/login', {})
        assert invalid.value.code == 400

    for peer, expected in (('192.0.2.1', 429), ('192.0.2.2', 400)):
        request = local_request(peer, forwarded='192.0.2.99')
        with pytest.raises(server.ApiError) as rejected:
            RouteContext(request).route(None, 'POST', '/api/register', {})
        assert rejected.value.code == expected
