"""In-process compatibility contracts in disposable SQLite; no listener or provider calls.

These unit checks do not replace the PostgreSQL / port18015 acceptance tests.
"""
from email.message import Message
from http.cookies import SimpleCookie
from types import SimpleNamespace
from uuid import uuid4

import pytest

import server
import socialone


class LocalRequest:
    def __init__(self):
        self.handler = server.Handler.__new__(server.Handler)
        self.handler.server = SimpleNamespace(server_address=('127.0.0.1', 18015))
        self.handler.client_address = ('127.0.0.1', 54321)
        self.token = ''
        self.user = None

    def call(self, path, body=None, method=None, expected=200):
        self.handler.headers = Message()
        self.handler.headers['Cookie'] = 'panel_session=' + self.token
        if self.user:
            self.handler.headers['X-CSRF-Token'] = self.user['csrf']
        try:
            with server.db() as connection:
                result, cookie = self.handler.route(connection, method or ('POST' if body is not None else 'GET'), '/api/' + path, body or {})
        except server.ApiError as error:
            assert error.code == expected, (path, error.code, expected)
            return {'error': error.message}
        assert expected == 200, (path, 'request unexpectedly succeeded')
        if cookie:
            parsed = SimpleCookie(cookie)
            self.token = parsed['panel_session'].value
        if path in ('register','login') and result.get('user'):
            self.user = result['user']
        return result

    def register(self, **changes):
        self.call('register', {'email': 'closure-' + uuid4().hex + '@example.test', 'password': 'SyntheticPassword123!',
                              'name': 'Isolated closure account', **changes})
        return self.user

    def owner(self):
        self.call('login', {'email': 'admin@local.test', 'password': server.ADMIN_PASSWORD})
        return self.user


@pytest.fixture
def local_domain(tmp_path, monkeypatch):
    monkeypatch.setattr(server, 'DB', tmp_path / 'closure.sqlite3')
    monkeypatch.setattr(socialone, 'limits', socialone.RateLimits())
    monkeypatch.setenv('SOCIALONE_DEMO', '1')
    monkeypatch.setenv('SOCIAL_API_ENABLED', '0')
    monkeypatch.setenv('SOCIALONE_24TERM_ENABLED', '0')
    server.init()
    return LocalRequest()


def balance(request):
    snapshot = request.call('wallet')
    assert snapshot['balance'] == sum(row['amount'] for row in snapshot['ledger'])
    return snapshot['balance']


def test_readiness_and_unknown_operation_cannot_mutate_money(local_domain):
    request = local_domain
    assert request.call('health')['status'] == 'ok'
    assert request.call('me')['user'] is None
    request.call('wallet', expected=401)
    request.register()
    assert balance(request) == 0
    request.call('unsupported-operation', {}, expected=404)
    assert balance(request) == 0


def test_auth_budget_and_invalid_referrals_are_atomic(local_domain, monkeypatch):
    request = local_domain
    with monkeypatch.context() as patch:
        patch.setattr(socialone.limits, 'accept', lambda *args: False)
        patch.setattr(socialone.limits, 'accept_sensitive', lambda *args: False)
        request.call('login', {'email': 'admin@local.test', 'password': server.ADMIN_PASSWORD}, expected=429)
    request.call('login', {'email': 'invalid-address', 'password': 'SyntheticPassword123!'}, expected=400)
    email = 'closure-' + uuid4().hex + '@example.test'
    request.call('register', {'email': email, 'name': 'Rejected referral', 'password': 'SyntheticPassword123!',
                            'referral': 'UNRECOGNIZED'}, expected=400)
    with server.db() as db:
        assert db.execute('SELECT count(*) FROM users WHERE email=?', (email,)).fetchone()[0] == 0
    with monkeypatch.context() as patch:
        patch.setenv('SOCIALONE_DEMO', '0')
        request.call('login', {'email': 'admin@local.test', 'password': server.ADMIN_PASSWORD}, expected=401)


def test_duplicate_registration_and_real_referral_link_do_not_create_credit(local_domain):
    request = local_domain
    parent = request.register()
    email = 'closure-' + uuid4().hex + '@example.test'
    child = request.register(email=email, referral='DEMO-' + str(parent['id']))
    request.call('register', {'email': email, 'name': 'Same account', 'password': 'SyntheticPassword123!'}, expected=409)
    with server.db() as db:
        assert db.execute('SELECT inviter_id FROM referrals WHERE user_id=?', (child['id'],)).fetchone()[0] == parent['id']
    assert balance(request) == 0


def test_missing_status_identifiers_fail_before_provider_work(local_domain):
    request = local_domain
    request.register()
    request.call('mock-status', expected=400)
    request.call('mock-status', {'id': [str(i + 1) for i in range(21)]}, method='GET', expected=400)
    assert balance(request) == 0


def test_single_order_retry_conflicts_preserve_original_price_and_debit(local_domain):
    request = local_domain
    buyer = request.register()
    request.call('topup', {'amount': 10000, 'request_id': uuid4().hex})
    request.call('order', {'service_id': 999999999, 'quantity': 1, 'target': 'Fixture', 'request_id': uuid4().hex}, expected=400)
    body = {'service_id': 101, 'quantity': 1, 'target': 'https://example.test/local-only', 'request_id': uuid4().hex}
    order = request.call('order', body)
    assert balance(request) == 6100
    request.call('order', {**body, 'quantity': 2}, expected=409)
    assert balance(request) == 6100
    request.owner()
    request.call('admin/service', {'id': 101, 'price': 4900, 'active': 1})
    with server.db() as db:
        receipt = db.execute('SELECT user_id,total,cost FROM orders WHERE id=?', (order['order'],)).fetchone()
        assert tuple(receipt) == (buyer['id'], 3900, 2500)


def test_rate_per_thousand_quote_and_single_order_charge_match(local_domain):
    request = local_domain
    customer = request.register()
    request.call('topup', {'amount': 10000, 'request_id': uuid4().hex})
    # Add the PG0005 rate fields to this disposable compatibility fixture only.
    with server.db() as db:
        db.execute('ALTER TABLE services ADD COLUMN rate_unit INTEGER')
        db.execute('ALTER TABLE services ADD COLUMN rate_cost_thb TEXT')
        db.execute("UPDATE services SET price=1234,maximum=1000,rate_unit=1000,rate_cost_thb='1.00' WHERE id=101")
    quote = request.call('quote', {'service_id': 101, 'quantity': 1000})
    assert quote['total'] == 1234
    body = {'service_id': 101, 'quantity': 1000, 'target': 'https://example.test/rate', 'request_id': uuid4().hex}
    order = request.call('order', body)
    assert balance(request) == 10000 - quote['total']
    assert request.call('order', body)['order'] == order['order']
    with server.db() as db:
        row = db.execute('SELECT user_id,total,cost FROM orders WHERE id=?', (order['order'],)).fetchone()
        assert tuple(row) == (customer['id'], 1234, 100)


def test_mock_timeout_has_no_financial_effect(local_domain, monkeypatch):
    request = local_domain
    request.register()
    request.call('topup', {'amount': 10000, 'request_id': uuid4().hex})
    def timeout(*args):
        raise TimeoutError('Synthetic local timeout')
    monkeypatch.setattr(server.MockProvider, 'create_orders', timeout)
    request.call('mock-orders', {}, expected=504)
    assert balance(request) == 10000


def test_direct_compatibility_batch_guard_and_unknown_action_preserve_balance(local_domain):
    request = local_domain
    owner = request.owner()
    for resource, expected in [('mock-orders', 403), ('unsupported-operation', 404)]:
        with pytest.raises(server.ApiError) as error, server.db() as db:
            socialone.portal_post(db, owner, resource, {}, server)
        assert error.value.code == expected
    assert balance(request) == 0


def test_password_rotation_and_profile_change_preserve_credit(local_domain):
    request = local_domain
    customer = request.register()
    request.call('topup', {'amount': 2000, 'request_id': uuid4().hex})
    request.call('profile', {'name': 'Updated local customer'})
    assert request.call('me')['user']['name'] == 'Updated local customer'
    request.call('password', {'current': 'IncorrectPassword123!', 'password': 'ChangedPassword123!'}, expected=400)
    assert balance(request) == 2000
    request.call('password', {'current': 'SyntheticPassword123!', 'password': 'ChangedPassword123!'})
    request.call('wallet', expected=401)
    request.call('login', {'email': customer['email'], 'password': 'ChangedPassword123!'})
    assert balance(request) == 2000


def test_domain_batch_debits_exactly_once_and_rejects_reference_reuse(local_domain):
    request = local_domain
    customer = request.register()
    request.call('topup', {'amount': 10000, 'request_id': uuid4().hex})
    body = {'service_id': 101, 'quantity': 1, 'targets': ['https://example.test/one'],
            'expected_total': 3900, 'request_id': uuid4().hex}
    with server.db() as db:
        first = socialone.portal_post(db, customer, 'mock-orders', body, server)
    with server.db() as db:
        assert socialone.portal_post(db, customer, 'mock-orders', body, server) == first
    with pytest.raises(server.ApiError) as error, server.db() as db:
        socialone.portal_post(db, customer, 'mock-orders', {**body, 'targets': ['https://example.test/two']}, server)
    assert error.value.code == 409
    assert balance(request) == 6100


def test_staff_finance_visibility_does_not_grant_order_control(local_domain):
    request = local_domain
    staff = request.register()
    request.owner()
    rid = request.call('admin/role', {'name': 'Finance only', 'permissions': ['finance']})['id']
    request.call('admin/role-assignment', {'id': staff['id'], 'role_id': rid})
    request.call('login', {'email': staff['email'], 'password': 'SyntheticPassword123!'})
    dashboard = request.call('admin/dashboard')
    assert 'revenue' in dashboard['stats']
    assert 'orders' not in dashboard['stats'] and 'total_users' not in dashboard['stats']
    request.call('order-action', {'order_id': 999999999, 'action': 'refund'}, expected=403)
    assert balance(request) == 0
