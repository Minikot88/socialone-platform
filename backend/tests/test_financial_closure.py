"""Financial acceptance on PG55432: exact units, atomic failure and immutable receipts.

All products, prices, users and provider observations here are isolated fixtures.
No external provider requests or real purchases are permitted by this suite.
"""
from concurrent.futures import ThreadPoolExecutor
from threading import Event
from uuid import uuid4

import pytest
from sqlalchemy import text
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

import server
import socialone
from app.api.v1.compatibility import RouteContext
from app.database.legacy_contract import DomainConnection
from app.main import app


def service(client, owner, **changes):
    draft = {'platform': 'Rehearsal', 'category': 'Fixture', 'name': 'Financial fixture ' + uuid4().hex,
             'description': 'Synthetic isolated financial acceptance', 'unit': 'unit', 'cost': 100,
             'price': 1234, 'minimum_price': 100, 'minimum': 1, 'maximum': 1000,
             'active': 1, 'refill': 1, 'cancel': 1, 'review': 'mock', **changes}
    post(client, 'admin/catalog', draft, owner['csrf'])
    with app.state.engine.connect() as db:
        sid = db.scalar(text('SELECT id FROM services WHERE name=:name'), {'name': draft['name']})
    return sid, draft


def wallet(client):
    result = client.get('/api/v1/wallet').json()
    assert result['balance'] == sum(row['amount'] for row in result['ledger'])
    return result


def fund(client, user, amount=10000):
    post(client, 'payment', {'amount': amount, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, user['csrf'])


def grant(client, owner, account, permissions):
    rid = post(client, 'admin/role', {'name': 'Financial role ' + uuid4().hex, 'permissions': permissions}, owner['csrf'])['id']
    post(client, 'admin/role-assignment', {'id': account['id'], 'role_id': rid}, owner['csrf'])


def test_wallet_reads_balance_and_ledger_from_one_postgres_snapshot(client, monkeypatch):
    user = create_customer(client)
    assert wallet(client) == {'balance': 0, 'ledger': []}
    session_read = Event()
    credit_committed = Event()
    original_session = RouteContext.session

    def pause_wallet_read(self, connection, required=True, csrf=False):
        account = original_session(self, connection, required=required, csrf=csrf)
        if not csrf:
            session_read.set()
            assert credit_committed.wait(10), 'Test credit did not commit'
        return account

    with monkeypatch.context() as patch, ThreadPoolExecutor(max_workers=1) as pool:
        patch.setattr(RouteContext, 'session', pause_wallet_read)
        pending = pool.submit(client.get, '/api/v1/wallet')
        try:
            assert session_read.wait(10), 'Wallet request did not read the session'
            fund(client, user, amount=1250)
        finally:
            credit_committed.set()
        response = pending.result(timeout=10)
    assert response.status_code == 200
    result = response.json()
    assert result['balance'] == sum(row['amount'] for row in result['ledger'])
    assert wallet(client)['balance'] == 1250


def test_concurrent_wallet_adjustments_write_one_receipt_and_one_ledger_entry(client):
    customer = create_customer(client)
    owner = admin_login(client)
    reference = str(uuid4())
    body = {'customer_id': customer['id'], 'amount': 1500, 'reason': 'Concurrent test credit',
            'request_id': reference}

    def submit():
        return post(client, 'admin/wallet-adjust', body, owner['csrf'])

    with ThreadPoolExecutor(max_workers=2) as pool:
        first, second = pool.submit(submit), pool.submit(submit)
        assert sorted(result.result().get('duplicate', False) for result in (first, second)) == [False, True]

    post(client, 'admin/wallet-adjust', {**body, 'amount': 1750}, owner['csrf'], 409)
    post(client, 'admin/wallet-adjust', {**body, 'amount': -2000, 'request_id': str(uuid4())}, owner['csrf'], 400)
    login_customer(client, customer)
    result = wallet(client)
    assert result['balance'] == 1500
    assert [(row['kind'], row['amount'], row['reference']) for row in result['ledger']] == [
        ('test_adjustment', 1500, reference),
    ]
    with app.state.engine.connect() as db:
        receipt = db.execute(text('''SELECT actor_id,customer_id,amount,reason
                                     FROM test_wallet_adjustments WHERE reference=:ref'''), {'ref': reference}).one()
    assert tuple(receipt) == (owner['id'], customer['id'], 1500, body['reason'])


def test_single_order_uses_same_rate_units_as_quote_and_batch(client):
    customer = create_customer(client)
    owner = admin_login(client)
    sid, _ = service(client, owner)
    with app.state.engine.begin() as db:
        db.execute(text("UPDATE services SET rate_unit=1000,rate_cost_thb='1.00' WHERE id=:id"), {'id': sid})
    user = login_customer(client, customer)
    fund(client, user)
    quote = post(client, 'quote', {'service_id': sid, 'quantity': 1000}, user['csrf'])
    assert quote['total'] == 1234
    before = wallet(client)['balance']
    body = {'service_id': sid, 'quantity': 1000, 'target': 'https://example.test/isolated', 'request_id': str(uuid4())}
    order = post(client, 'order', body, user['csrf'])
    assert wallet(client)['balance'] == before - quote['total']
    assert post(client, 'order', body, user['csrf'])['order'] == order['order']
    with app.state.engine.connect() as db:
        receipt = db.execute(text('SELECT total,cost FROM orders WHERE id=:id'), {'id': order['order']}).one()
    assert tuple(receipt) == (1234, 100)


def test_credit_reference_conflicts_and_rejected_inputs_never_change_wallet(client):
    user = create_customer(client)
    body = {'amount': 1200, 'channel': 'demo-wallet', 'request_id': str(uuid4())}
    post(client, 'payment', body, user['csrf'])
    post(client, 'payment', body, user['csrf'])
    before = wallet(client)
    for changes, status in [({'channel': 'unsupported'}, 400), ({'channel': 'demo-transfer'}, 409), ({'amount': 1201}, 409)]:
        post(client, 'payment', {**body, **changes}, user['csrf'], status)
        assert wallet(client) == before
    legacy = {'amount': 500, 'request_id': str(uuid4())}
    post(client, 'topup', legacy, user['csrf'])
    before = wallet(client)
    post(client, 'payment', {**legacy, 'channel': 'demo-wallet'}, user['csrf'], 409)
    assert wallet(client) == before
    owner = admin_login(client)
    post(client, 'payment', {**body, 'request_id': str(uuid4())}, owner['csrf'], 403)


def test_batch_validation_and_identity_conflict_preserve_debit(client):
    customer = create_customer(client)
    owner = admin_login(client)
    sid, _ = service(client, owner)
    user = login_customer(client, customer)
    fund(client, user)
    body = {'service_id': sid, 'quantity': 1, 'targets': ['https://example.test/one'],
            'expected_total': 1234, 'request_id': str(uuid4())}
    before = wallet(client)
    post(client, 'mock-orders', {**body, 'targets': []}, user['csrf'], 400)
    post(client, 'quote', {'service_id': sid, 'quantity': 1, 'coupon': 'NO_SUCH_COUPON'}, user['csrf'], 400)
    assert wallet(client) == before
    first = post(client, 'mock-orders', body, user['csrf'])
    assert len(first['orders']) == 1
    assert post(client, 'mock-orders', body, user['csrf']) == first
    before = wallet(client)
    post(client, 'mock-orders', {**body, 'targets': ['https://example.test/other']}, user['csrf'], 409)
    assert wallet(client) == before
    owner = admin_login(client)
    post(client, 'mock-orders', body, owner['csrf'], 403)


def test_refill_finalization_and_refund_are_one_time_and_ordered(client):
    customer = create_customer(client)
    owner = admin_login(client)
    sid, _ = service(client, owner)
    user = login_customer(client, customer)
    fund(client, user)
    oid = post(client, 'mock-orders', {'service_id': sid, 'quantity': 1, 'targets': ['https://example.test/refill'],
                                      'expected_total': 1234, 'request_id': str(uuid4())}, user['csrf'])['orders'][0]
    post(client, 'order-action', {'order_id': oid, 'action': 'refill'}, user['csrf'], 409)
    owner = admin_login(client)
    post(client, 'order-action', {'order_id': oid, 'action': 'refund'}, owner['csrf'], 409)
    for state in ('pending', 'processing'):
        post(client, 'admin/advance', {'order_id': oid, 'expected_status': state}, owner['csrf'])
    user = login_customer(client, customer)
    refill = {'order_id': oid, 'action': 'refill'}
    post(client, 'order-action', refill, user['csrf'])
    post(client, 'order-action', refill, user['csrf'])
    post(client, 'order-action', {'order_id': oid, 'action': 'unsupported'}, user['csrf'], 400)
    owner = admin_login(client)
    complete = {'order_id': oid, 'action': 'complete-refill'}
    post(client, 'order-action', complete, owner['csrf'])
    post(client, 'order-action', complete, owner['csrf'])
    refund = {'order_id': oid, 'action': 'refund'}
    post(client, 'order-action', refund, owner['csrf'])
    post(client, 'order-action', refund, owner['csrf'])
    user = login_customer(client, customer)
    assert wallet(client)['balance'] == 10000
    post(client, 'order-action', refill, user['csrf'], 409)
    with app.state.engine.connect() as db:
        assert db.scalar(text("SELECT count(*) FROM ledger WHERE user_id=:uid AND kind='refund' AND reference=:ref"), {'uid': user['id'], 'ref': str(oid)}) == 1


def test_test_wallet_adjustment_validates_targets_and_never_credits_staff(client):
    customer = create_customer(client)
    owner = admin_login(client)
    body = {'customer_id': customer['id'], 'amount': 0, 'reason': 'Isolated financial audit', 'request_id': str(uuid4())}
    post(client, 'admin/wallet-adjust', body, owner['csrf'], 400)
    post(client, 'admin/wallet-adjust', {**body, 'customer_id': owner['id'], 'amount': 100}, owner['csrf'], 404)
    post(client, 'admin/wallet-adjust', {**body, 'customer_id': 999999999, 'amount': 100}, owner['csrf'], 404)
    login_customer(client, customer)
    assert wallet(client)['balance'] == 0


def test_service_and_coupon_invalid_updates_do_not_reprice_existing_orders(client):
    owner = admin_login(client)
    sid, draft = service(client, owner)
    for changes, status in [({'review': 'unsupported'}, 400), ({'external_id': 'missing-provider-draft'}, 400), ({'id': 999999999}, 404)]:
        post(client, 'admin/catalog', {**draft, 'id': sid, **changes}, owner['csrf'], status)
    post(client, 'admin/coupon', {'code': 'SPACE CODE', 'discount': 5, 'active': 1}, owner['csrf'], 400)
    for body, status in [({'external_id': 'missing', 'note': 'Isolated review evidence', 'decision': 'unsupported'}, 400),
                         ({'external_id': 'missing', 'note': 'Isolated review evidence', 'decision': 'approved'}, 404)]:
        post(client, 'admin/draft-review', body, owner['csrf'], status)
    current = next(s for s in client.get('/api/v1/services').json()['services'] if s['id'] == sid)
    assert current['price'] == draft['price']


def test_profile_password_rotation_revokes_session_without_changing_money(client):
    user = create_customer(client)
    fund(client, user, 1200)
    post(client, 'profile', {'name': 'Updated financial customer'}, user['csrf'])
    assert client.get('/api/v1/me').json()['user']['name'] == 'Updated financial customer'
    post(client, 'password', {'current': 'IncorrectLocalPassword', 'password': 'NewLocalPassword123!'}, user['csrf'], 400)
    assert wallet(client)['balance'] == 1200
    post(client, 'password', {'current': 'OnlyForLocalTest123!', 'password': 'NewLocalPassword123!'}, user['csrf'])
    assert client.get('/api/v1/wallet').status_code == 401
    assert client.post('/api/v1/login', json={'email': user['email'], 'password': 'OnlyForLocalTest123!'}).status_code == 401
    assert client.post('/api/v1/login', json={'email': user['email'], 'password': 'NewLocalPassword123!'}).status_code == 200
    assert wallet(client)['balance'] == 1200


def test_staff_visibility_suspension_and_financial_permission_separation(client):
    customer = create_customer(client)
    fund(client, customer, 1200)
    staff = create_customer(client)
    owner = admin_login(client)
    grant(client, owner, staff, ['users'])
    for changes, status in [({'membership': 'unknown'}, 400), ({'id': 999999999}, 404)]:
        post(client, 'admin/user', {'id': customer['id'], 'membership': 'standard', 'suspended': 0, **changes}, owner['csrf'], status)
    agent = login_customer(client, staff)
    dashboard = client.get('/api/v1/admin/dashboard').json()
    assert {'revenue', 'test_revenue', 'test_data_class', 'orders'}.isdisjoint(dashboard['stats'])
    assert dashboard['orders'] == [] and dashboard['services'] == [] and dashboard['mock_provider'] is None
    post(client, 'admin/user', {'id': staff['id'], 'membership': 'standard', 'suspended': 0}, agent['csrf'], 403)
    post(client, 'admin/user', {'id': customer['id'], 'membership': 'premium', 'suspended': 1}, agent['csrf'])
    assert client.post('/api/v1/login', json={'email': customer['email'], 'password': 'OnlyForLocalTest123!'}).status_code == 401
    owner = admin_login(client)
    post(client, 'admin/user', {'id': customer['id'], 'membership': 'premium', 'suspended': 0}, owner['csrf'])
    login_customer(client, customer)
    assert wallet(client)['balance'] == 1200
    owner = admin_login(client)
    grant(client, owner, staff, ['finance'])
    agent = login_customer(client, staff)
    dashboard = client.get('/api/v1/admin/dashboard').json()
    stats = dashboard['stats']
    assert 'test_revenue' in stats and stats['test_data_class'] == 'QA_FIXTURE'
    assert {'revenue', 'gross_profit', 'total_users'}.isdisjoint(stats)
    post(client, 'order-action', {'order_id': 999999999, 'action': 'refund'}, agent['csrf'], 403)


def test_domain_compatibility_entry_keeps_batch_atomic_and_rejects_unknown_actions(client):
    customer = create_customer(client)
    fund(client, customer)
    owner = admin_login(client)
    sid, _ = service(client, owner)
    body = {'service_id': sid, 'quantity': 1, 'targets': ['https://example.test/domain'],
            'expected_total': 1234, 'request_id': str(uuid4())}
    with app.state.engine.begin() as connection:
        result = socialone.portal_post(DomainConnection(connection), customer, 'mock-orders', body, server)
    assert len(result['orders']) == 1
    for user, resource, status in [(owner, 'mock-orders', 403), (customer, 'not-supported', 404)]:
        with pytest.raises(server.ApiError) as error, app.state.engine.begin() as connection:
            socialone.portal_post(DomainConnection(connection), user, resource, body, server)
        assert error.value.code == status
    login_customer(client, customer)
    assert wallet(client)['balance'] == 10000 - 1234


def test_provider_timeout_and_read_budget_do_not_debit_test_wallet(client, monkeypatch):
    customer = create_customer(client)
    fund(client, customer)
    before = wallet(client)
    def timeout(*args):
        raise TimeoutError('Isolated simulated transport timeout')
    with monkeypatch.context() as patch:
        patch.setattr(server.MockProvider, 'create_orders', timeout)
        post(client, 'mock-orders', {}, customer['csrf'], 504)
    assert wallet(client) == before
    owner = admin_login(client)
    post(client, 'admin/settings', {'provider_allowed': 1}, owner['csrf'])
    calls = []
    with monkeypatch.context() as patch:
        patch.setattr(socialone.limits, 'accept', lambda *args: False)
        patch.setattr(server.ReadOnlyProvider, 'read', lambda *args: calls.append(args))
        post(client, 'admin/provider', {'action': 'balance'}, owner['csrf'], 429)
    assert calls == []
    post(client, 'admin/advance', {'order_id': 999999999, 'expected_status': 'pending'}, owner['csrf'], 404)


def test_stock_withdrawal_rejects_missing_and_delivered_inventory(client):
    from test_commerce_runtime import checkout_quote, fixture
    customer, _, pid, _ = fixture(client)
    post(client, f'shop/products/{pid}/checkout', {
        'request_id': str(uuid4()), 'quote_hash': checkout_quote(client, pid)['quote_hash'],
    }, customer['csrf'])
    before = wallet(client)
    owner = admin_login(client)
    items = client.get(f'/api/v1/shop/staff/inventory/{pid}').json()['inventory']
    delivered = next(i for i in items if i['order_id'] is not None)
    body = {'reason': 'Already delivered inventory audit', 'request_id': str(uuid4())}
    post(client, 'shop/staff/inventory/999999999/withdraw', body, owner['csrf'], 404)
    post(client, f"shop/staff/inventory/{delivered['id']}/withdraw", body, owner['csrf'], 409)
    login_customer(client, customer)
    assert wallet(client) == before
