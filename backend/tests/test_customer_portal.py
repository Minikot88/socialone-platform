"""Customer API acceptance against the isolated PostgreSQL rehearsal."""
import csv
import re
from io import StringIO
from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import post
from test_financial_closure import fund
from test_game_financial_closure import game as game_fixture
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

from app.api.v1 import customer_security
from app.main import app

PREFIX = '/api/v1/'
PASSWORD = 'OnlyForLocalTest123!'


def login(client, account, password=PASSWORD, status=200):
    response = client.post(PREFIX + 'login', json={'email': account['email'], 'password': password})
    assert response.status_code == status
    return response.json().get('user')


def portal_get(client, path, expected=200, **params):
    response = client.get(PREFIX + 'customer/' + path, params=params)
    assert response.status_code == expected, (path, response.status_code, response.text)
    assert response.headers['cache-control'] == 'no-store'
    return response


def test_dashboard_history_tracking_and_csv_are_owner_scoped(client):
    portal_get(client, 'dashboard', 401)
    first = create_customer(client)
    reference = uuid4().hex
    payment = {'amount': 20000, 'channel': 'demo-wallet', 'request_id': reference}
    post(client, 'payment', payment, first['csrf'])
    post(client, 'payment', payment, first['csrf'])
    quote = post(client, 'quote', {'service_id': 101, 'quantity': 1}, first['csrf'])
    order = post(client, 'mock-orders', {'mode': 'TEST', 'service_id': 101, 'quantity': 1,
                 'targets': ['https://example.test/customer'], 'expected_total': quote['total'],
                 'request_id': uuid4().hex}, first['csrf'])['orders'][0]
    detail = portal_get(client, f'orders/social/{order}').json()
    assert detail['order']['status'] == 'pending'
    assert detail['events'] and detail['details']['target'].endswith('/customer')
    assert set(detail['order']) == {'reference', 'kind', 'name', 'status', 'amount', 'created'}
    assert portal_get(client, 'history/orders', kind='social', status='pending').json()['items'] == [detail['order']]
    assert portal_get(client, 'history/orders', status='delivered').json()['items'] == []
    assert portal_get(client, 'history/payments', q=reference).json()['items'][0]['amount'] == 20000
    assert portal_get(client, 'history/payments', q=reference, start='2000-01-01', end='2000-01-02').json()['items'] == []
    portal_get(client, 'history/orders', 422, start='2020-02-01', end='2020-01-01')
    result = portal_get(client, 'history/payments/statement', q=reference)
    assert result.headers['content-disposition'].endswith('socialone-payments.csv"')
    rows = list(csv.DictReader(StringIO(result.content.decode('utf-8-sig'))))
    assert len(rows) == 1 and rows[0]['Reference'] == reference and rows[0]['Amount (satang)'] == '20000'
    metrics = portal_get(client, 'dashboard').json()['metrics']
    assert metrics['orders'] == 1 and metrics['spent'] == quote['total'] and metrics['balance'] == 20000 - quote['total']
    second = create_customer(client)
    assert portal_get(client, 'dashboard').json()['metrics']['balance'] == 0
    assert portal_get(client, 'history/orders').json()['items'] == []
    assert reference not in portal_get(client, 'history/payments/statement').text
    portal_get(client, f'orders/social/{order}', 404)
    post(client, 'order-action', {'order_id': order, 'action': 'cancel'}, second['csrf'], 404)
    first = login(client, first)
    post(client, 'order-action', {'order_id': order, 'action': 'cancel'}, first['csrf'])
    assert portal_get(client, f'orders/social/{order}').json()['order']['status'] == 'cancelled'
    assert portal_get(client, 'history/refunds', q=str(order)).json()['items'][0]['amount'] == quote['total']


def test_typed_game_order_detail_is_owner_scoped(client):
    customer = create_customer(client)
    owner = admin_login(client)
    package_id = game_fixture(client, owner)
    customer = login_customer(client, customer)
    fund(client, customer)
    uid = 'synthetic-player-0007'
    reference = uuid4().hex
    quote = post(client, 'game-quote', {'package_id': package_id, 'uid': uid}, customer['csrf'])
    order_id = post(client, 'game-order', {
        'package_id': package_id, 'uid': uid, 'expected_total': quote['total'], 'reference': reference,
    }, customer['csrf'])['id']

    detail = portal_get(client, f'orders/game/{order_id}').json()
    assert detail['order']['kind'] == 'game'
    assert detail['order']['status'] == 'pending'
    assert detail['details']['uid'] == uid
    assert [event['status'] for event in detail['events']] == ['pending']

    create_customer(client)
    assert portal_get(client, f'orders/game/{order_id}', 404).json()['error']
    assert portal_get(client, 'history/orders').json()['items'] == []
    filters = {'kind': 'game', 'reference': str(order_id)}
    stranger_statement = portal_get(client, 'history/orders/statement', **filters)
    assert list(csv.DictReader(StringIO(stranger_statement.content.decode('utf-8-sig')))) == []
    # Restore the owner session for teardown-independent assertions on the order.
    customer = login_customer(client, customer)
    assert portal_get(client, f'orders/game/{order_id}').json() == detail
    owner_statement = portal_get(client, 'history/orders/statement', **filters)
    row, = csv.DictReader(StringIO(owner_statement.content.decode('utf-8-sig')))
    assert row['Reference'] == str(order_id) and row['Type'] == 'game'

    quote = post(client, 'quote', {'service_id': 101, 'quantity': 1}, customer['csrf'])
    social_order = post(client, 'mock-orders', {
        'mode': 'TEST', 'service_id': 101, 'quantity': 1, 'targets': ['https://example.test/customer'],
        'expected_total': quote['total'], 'request_id': uuid4().hex,
    }, customer['csrf'])['orders'][0]
    owner = admin_login(client)
    post(client, 'admin/game-finalize', {'id': order_id, 'status': 'success'}, owner['csrf'])
    for state in ('pending', 'processing'):
        post(client, 'admin/advance', {'order_id': social_order, 'expected_status': state}, owner['csrf'])

    login_customer(client, customer)
    exact = portal_get(client, 'history/orders', status='completed').json()['items']
    assert [(row['kind'], row['reference']) for row in exact] == [('social', str(social_order))]
    grouped_status = 'completed,success'
    grouped = portal_get(client, 'history/orders', status=grouped_status).json()['items']
    assert {(row['kind'], row['reference']) for row in grouped} == {('game', str(order_id)), ('social', str(social_order))}
    statement = portal_get(client, 'history/orders/statement', status=grouped_status)
    assert {row['Status'] for row in csv.DictReader(StringIO(statement.content.decode('utf-8-sig')))} == {'completed', 'success'}
    create_customer(client)
    assert portal_get(client, 'history/orders', status=grouped_status).json()['items'] == []


def test_sessions_public_identifiers_and_password_change(client):
    first = create_customer(client)
    original = client.cookies.get(customer_security.COOKIE_NAME)
    current = portal_get(client, 'sessions').json()['sessions'][0]
    assert current['current'] and set(current) == {'public_id', 'current', 'expires_at'}
    assert original not in str(current)
    client.cookies.clear()
    second = create_customer(client)
    post(client, 'customer/sessions/revoke', {'session_id': current['public_id']}, second['csrf'], 404)
    main = login(client, first)
    assert len(portal_get(client, 'sessions').json()['sessions']) == 2
    assert client.post(PREFIX + 'customer/sessions/revoke', json={'session_id': current['public_id']}).status_code == 403
    post(client, 'customer/sessions/revoke', {'session_id': current['public_id']}, main['csrf'])
    assert len(portal_get(client, 'sessions').json()['sessions']) == 1
    assert post(client, 'customer/sessions/revoke', {'session_id': 'others'}, main['csrf'])['revoked'] == 0
    client.cookies.clear()
    main = login(client, first)
    assert len(portal_get(client, 'sessions').json()['sessions']) == 2
    assert post(client, 'customer/sessions/revoke', {'session_id': 'others'}, main['csrf'])['revoked'] == 1
    post(client, 'password', {'current': 'InvalidCurrentPassword!', 'password': 'NewCustomerTestPassword!'}, main['csrf'], 400)
    post(client, 'password', {'current': PASSWORD, 'password': 'NewCustomerTestPassword!'}, main['csrf'])
    portal_get(client, 'sessions', 401)
    login(client, first, status=401)
    login(client, first, 'NewCustomerTestPassword!')


def test_recovery_is_generic_expires_and_invalidates_sessions(client, monkeypatch):
    monkeypatch.setenv('SOCIALONE_RECOVERY_SMTP_PORT', 'invalid')
    post(client, 'customer/recovery/request', {'email': 'unconfigured@example.test'}, '', 503)
    monkeypatch.setenv('SOCIALONE_RECOVERY_SMTP_PORT', '2525')
    sent = []

    class Capture:
        def __init__(self, host, port, timeout):
            assert (host, port, timeout) == ('127.0.0.1', 2525, 3)

        def __enter__(self):
            return self

        def __exit__(self, *_error):
            return False

        def send_message(self, message):
            sent.append(message)

    monkeypatch.setattr(customer_security.smtplib, 'SMTP', Capture)
    account = create_customer(client)
    no_account = post(client, 'customer/recovery/request', {'email': 'unknown-' + uuid4().hex + '@local.test'}, '', 202)
    for _ in range(2):
        assert post(client, 'customer/recovery/request', {'email': account['email'], 'language': 'en'}, '', 202) == no_account
    assert len(sent) == 1 and sent[0]['To'] == account['email']
    token = re.search(r'/v4/en/recovery#([\w-]{43})', sent[0].get_content())[1]
    with app.state.engine.begin() as db:
        stored = db.execute(text('SELECT digest,expires_at>now() AS valid FROM customer_password_resets WHERE user_id=:id'),
                            {'id': account['id']}).mappings().one()
        assert stored['valid'] and stored['digest'] != token
        db.execute(text("UPDATE customer_password_resets SET expires_at=now()-interval '1 minute' WHERE user_id=:id"),
                   {'id': account['id']})
    reset = {'token': token, 'password': 'RecoveredCustomerTestPassword!'}
    post(client, 'customer/recovery/reset', reset, '', 400)
    with app.state.engine.begin() as db:
        db.execute(text("UPDATE customer_password_resets SET expires_at=now()+interval '1 minute' WHERE user_id=:id"),
                   {'id': account['id']})
    post(client, 'customer/recovery/reset', reset, '')
    post(client, 'customer/recovery/reset', reset, '', 400)
    portal_get(client, 'sessions', 401)
    login(client, account, status=401)
    login(client, account, reset['password'])
