"""Payment contract and settlement tests. All Omise traffic is intercepted."""
import base64
import hashlib
import hmac
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from time import time
from urllib.parse import parse_qs
from uuid import uuid4

import httpx
import pytest
from test_commerce_runtime import post
from test_postgres_runtime import create_customer

from app.api.v1 import deposits
from app.providers.payment_sandbox import OmiseSandbox
from app.workers.celery_app import market_notifications

SECRET = b'omise-mock-signing-key-for-local-tests'
WEBHOOK = '/api/v1/payments/test/omise/webhook'
MERCHANT = 'account_test_fixture'


@pytest.fixture
def mock_omise(monkeypatch, tmp_path):
    key = tmp_path / 'test-key'
    key.write_text('skey_test_fixture')
    signing = tmp_path / 'test-webhook-key'
    signing.write_text(base64.b64encode(SECRET).decode())
    monkeypatch.setenv('SOCIALONE_OMISE_TEST_KEY_FILE', str(key))
    monkeypatch.setenv('SOCIALONE_OMISE_TEST_WEBHOOK_SECRET_FILE', str(signing))
    monkeypatch.setenv('SOCIALONE_OMISE_TEST_ACCOUNT_ID', MERCHANT)
    monkeypatch.setenv('SOCIALONE_OMISE_TEST_METHODS', 'promptpay,mobile_banking_scb,shopeepay_jumpapp')
    charges = {}
    calls = []
    scenario = {'merchant': MERCHANT, 'refund_timeout': False, 'create_timeout': False, 'expired': False}

    def handler(request):
        assert request.url.host == 'api.omise.co'
        assert request.headers['authorization'] == 'Basic ' + base64.b64encode(b'skey_test_fixture:').decode()
        path = request.url.path
        calls.append((request.method, path))
        if path == '/account':
            return httpx.Response(200, json={'object': 'account', 'id': scenario['merchant'], 'livemode': False})
        if path == '/charges' and request.method == 'POST':
            form = parse_qs(request.content.decode())
            charge_id = 'chrg_test_' + uuid4().hex
            method = form['source[type]'][0]
            amount = int(form['amount'][0])
            currency = form['currency'][0]
            charge = {
                'object': 'charge', 'id': charge_id, 'livemode': False, 'amount': amount,
                'currency': currency, 'status': 'pending', 'paid': False, 'refunded_amount': 0,
                'metadata': {'socialone_reference': form['metadata[socialone_reference]'][0]},
                'source': {'object': 'source', 'id': 'src_test_' + uuid4().hex, 'livemode': False,
                           'type': method, 'amount': amount, 'currency': currency},
                'expires_at': (
                    datetime.now(UTC) + timedelta(minutes=-1 if scenario['expired'] else 15)
                ).isoformat(),
                'authorize_uri': 'https://pay.omise.co/payments/pay2_test_example/authorize',
                'refundable': method == 'shopeepay_jumpapp',
            }
            if method == 'promptpay':
                assert 'expires_at' in form
                assert 'return_uri' not in form
                charge['source']['scannable_code'] = {
                    'type': 'qr', 'image': {'livemode': False, 'download_uri':
                        f'https://api.omise.co/charges/{charge_id}/documents/docu_test_fixture/downloads/mock'},
                }
            else:
                assert form['return_uri'][0].startswith('http://127.0.0.1:')
            charges[charge_id] = charge
            if scenario['create_timeout']:
                raise httpx.ReadTimeout('Simulate ambiguous provider create')
            return httpx.Response(200, json=charge)
        if path.endswith('/refunds'):
            charge = charges[path.split('/')[-2]]
            amount = int(parse_qs(request.content.decode())['amount'][0])
            charge['refunded_amount'] = amount
            if scenario['refund_timeout']:
                raise httpx.ReadTimeout('Simulate ambiguous refund')
            return httpx.Response(200, json={
                'object': 'refund', 'charge': charge['id'], 'id': 'rfnd_test_fixture',
                'amount': amount, 'currency': 'thb', 'livemode': False,
            })
        return httpx.Response(200, json=charges[path.split('/')[-1]])

    monkeypatch.setattr(deposits, 'OmiseSandbox',
                        lambda path: OmiseSandbox(path, transport=httpx.MockTransport(handler)))
    return charges, calls, scenario


def make_event(charge, *, event_id=None, key='charge.complete'):
    return {'object': 'event', 'id': event_id or 'evnt_test_' + uuid4().hex, 'livemode': False,
            'key': key, 'data': charge}


def send_event(client, event, *, valid=True, origin=True):
    raw = json.dumps(event).encode()
    stamp = str(int(time()))
    signature = hmac.new(SECRET, stamp.encode() + b'.' + raw, hashlib.sha256).hexdigest()
    headers = {'Omise-Signature-Timestamp': stamp, 'Omise-Signature': signature if valid else '0'*64}
    request = client.build_request('POST', WEBHOOK, content=raw, headers=headers)
    if not origin:
        del request.headers['Origin']
    return client.send(request)


def create(client, user, method='promptpay', **updates):
    body = {'amount': 5000, 'method': method, 'request_id': str(uuid4()), **updates}
    return post(client, 'wallet/deposits', body, user['csrf'])


def mark_paid(charge, *, when=None):
    charge.update(status='successful', paid=True, paid_at=(when or datetime.now(UTC)).isoformat())


def charge_for(charges, deposit):
    assert 'charge_id' not in deposit and 'merchant' not in deposit
    return next(charge for charge in charges.values()
                if charge['metadata']['socialone_reference'] == deposit['reference'])


def finance_login(client):
    result = client.post('/api/v1/login', json={'email': 'admin@local.test', 'password': 'LocalAdmin123!'})
    assert result.status_code == 200
    return result.json()['user']['csrf']


def test_signed_webhook_late_credit_duplicate_concurrency_and_ownership(client, mock_omise):
    charges, calls, scenario = mock_omise
    user = create_customer(client)
    request_id = str(uuid4())
    item = create(client, user, request_id=request_id)
    assert create(client, user, request_id=request_id) == item
    post(client, 'wallet/deposits', {'amount': 5001, 'method': 'promptpay', 'request_id': request_id}, user['csrf'], 409)
    assert calls.count(('POST', '/charges')) == 1
    assert item['mode'] == 'TEST' and item['qr_url'].startswith('https://api.omise.co/')
    scenario['expired'] = True
    item = create(client, user)
    assert item['status'] == 'expired' and not item['qr_url']
    reference = item['reference']
    assert client.get('/api/v1/wallet').json()['balance'] == 0
    charge = charge_for(charges, item)
    mark_paid(charge)
    event = make_event(charge)
    assert send_event(client, event, valid=False, origin=False).status_code == 403
    assert client.get('/api/v1/wallet').json()['balance'] == 0
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(lambda notification: send_event(client, notification, origin=False),
                                [event, event, make_event(charge), event]))
    assert all(result.status_code == 200 for result in results)
    assert client.get('/api/v1/wallet').json()['balance'] == 5000
    item = client.get(f'/api/v1/wallet/deposits/{reference}').json()
    assert item['status'] == 'paid' and item['qr_url'] is None
    assert item['receipt']['late'] and item['receipt']['number'] == 'TEST-' + reference
    other = create_customer(client)
    assert client.get(f'/api/v1/wallet/deposits/{reference}').status_code == 404
    post(client, f'wallet/deposits/{reference}/verify', {}, other['csrf'], 404)
    assert client.get('/api/v1/admin/test-deposits').status_code == 403


@pytest.mark.parametrize('bad_fields', [
    {'amount': 5001}, {'amount': '5000'}, {'currency': 'USD'}, {'livemode': True},
    {'metadata': {'socialone_reference': 'different'}}, {'merchant_uid': 'another'}, {'paid': False},
    {'source': {'type': 'shopeepay_jumpapp'}}, {'source': {'amount': 5001}},
    {'source': {'currency': 'USD'}}, {'source': {'livemode': True}}, {'reversed': True},
])
def test_mismatch_does_not_credit(client, mock_omise, bad_fields):
    charges, _, _ = mock_omise
    user = create_customer(client)
    item = create(client, user)
    charge = charge_for(charges, item)
    mark_paid(charge)
    charge.update({**bad_fields, 'source': {**charge['source'], **bad_fields.get('source', {})}})
    post(client, f"wallet/deposits/{item['reference']}/verify", {}, user['csrf'], 502)
    assert client.get('/api/v1/wallet').json()['balance'] == 0


def test_frontend_claim_cannot_settle_and_live_input_rejected(client, mock_omise):
    charges, _, _ = mock_omise
    user = create_customer(client)
    item = create(client, user, 'mobile_banking_scb')
    assert item['authorize_url'] and not item['qr_url']
    reference = item['reference']
    claimed = {**charge_for(charges, item), 'status': 'successful', 'paid': True}
    assert send_event(client, make_event(claimed)).status_code == 200
    assert post(client, f'wallet/deposits/{reference}/verify', {'paid': True}, user['csrf'])['status'] == 'pending'
    assert client.get('/api/v1/wallet').json()['balance'] == 0
    for bad in ({'mode': 'LIVE'}, {'amount': 5000.0}, {'amount': True}, {'amount': 1999}):
        post(client, 'wallet/deposits', {'amount': 5000, 'method': 'promptpay',
             'request_id': str(uuid4()), **bad}, user['csrf'], 422)
    assert send_event(client, {**make_event(claimed), 'livemode': True}).status_code == 400


def test_unrelated_and_malformed_signed_events_never_retrieve_or_credit(client, mock_omise):
    _, calls, _ = mock_omise
    create_customer(client)
    event_data = {'id': 'chrg_test_unknown', 'livemode': False}
    assert send_event(client, make_event(event_data, key='customer.create')).status_code == 200
    assert send_event(client, make_event({'padding': 'z' * 65536})).status_code == 413
    assert send_event(client, make_event({'id': 'chrg_test_unknown', 'livemode': True})).status_code == 400
    assert send_event(client, make_event({**event_data, 'id': 'chrg_live_unknown'})).status_code == 400
    assert send_event(client, make_event(event_data)).status_code == 200
    unknown = {**event_data, 'metadata': {'socialone_reference': str(uuid4())}}
    assert send_event(client, make_event(unknown)).status_code == 200
    assert calls == []
    assert client.get('/api/v1/wallet').json()['ledger'] == []


def test_ambiguous_deposit_stops_at_rate_limits_and_requires_a_known_reference(client, mock_omise):
    _, calls, scenario = mock_omise
    user = create_customer(client)
    request = {'amount': 5000, 'method': 'promptpay', 'request_id': str(uuid4())}
    post(client, 'wallet/deposits', {**request, 'method': 'mobile_banking_kbank'}, user['csrf'], 422)
    assert calls == []
    scenario['create_timeout'] = True
    post(client, 'wallet/deposits', request, user['csrf'], 502)
    pending = post(client, 'wallet/deposits', request, user['csrf'])
    for _ in range(8):
        assert post(client, 'wallet/deposits', request, user['csrf']) == pending
    post(client, 'wallet/deposits', request, user['csrf'], 429)
    assert calls.count(('POST', '/charges')) == 1
    for _ in range(30):
        item = post(client, f"wallet/deposits/{pending['reference']}/verify", {}, user['csrf'])
        assert item == pending
    seen = list(calls)
    post(client, f"wallet/deposits/{pending['reference']}/verify", {}, user['csrf'], 429)
    assert calls == seen
    assert client.get('/api/v1/wallet').json()['balance'] == 0
    token = finance_login(client)
    post(client, f"admin/test-deposits/{pending['reference']}/reconcile", {}, token, 409)


def test_refund_rejects_other_merchant_provider_refusal_and_spent_credit(client, mock_omise, monkeypatch):
    charges, calls, _ = mock_omise
    customer = create_customer(client)
    item = create(client, customer, 'shopeepay_jumpapp')
    charge = charge_for(charges, item)
    mark_paid(charge)
    verify = f"wallet/deposits/{item['reference']}/verify"
    post(client, verify, {}, customer['csrf'])
    token = finance_login(client)
    finance = f"admin/test-deposits/{item['reference']}"
    refund_body = {'reason': 'Denied refund must preserve history'}
    with monkeypatch.context() as alternate:
        alternate.setenv('SOCIALONE_OMISE_TEST_ACCOUNT_ID', 'account_test_another')
        before = list(calls)
        post(client, finance + '/reconcile', {}, token, 409)
        post(client, finance + '/refund', refund_body, token, 409)
        assert calls == before
    charge['refundable'] = False
    post(client, finance + '/refund', refund_body, token, 409)
    charge['refundable'] = True
    post(client, 'admin/wallet-adjust', {'customer_id': customer['id'], 'amount': -5000,
         'reason': 'Synthetic credit usage before refund', 'request_id': str(uuid4())}, token)
    post(client, finance + '/refund', refund_body, token, 409)
    charge['refunded_amount'] = 4999
    post(client, finance + '/reconcile', {}, token)
    row = next(row for row in client.get('/api/v1/admin/test-deposits').json()['items']
               if row['reference'] == item['reference'])
    assert (row['status'], row['ledger_credit'], row['ledger_refund_debit']) == ('review', 5000, 0)
    assert calls.count(('POST', f"/charges/{charge['id']}/refunds")) == 0


def test_expired_deposit_stays_expired_on_stale_pending_with_invalid_provider_dates(client, mock_omise):
    charges, _, scenario = mock_omise
    customer = create_customer(client)
    scenario['expired'] = True
    item = create(client, customer)
    charge = charge_for(charges, item)
    path = f"wallet/deposits/{item['reference']}/verify"
    charge['status'] = 'expired'
    assert post(client, path, {}, customer['csrf'])['status'] == 'expired'
    charge['status'] = 'pending'
    assert post(client, path, {}, customer['csrf'])['status'] == 'expired'
    mark_paid(charge)
    charge['paid_at'] = '2026-12-10T10:00:00'
    assert post(client, path, {}, customer['csrf'])['status'] == 'paid'
    assert client.get('/api/v1/wallet').json()['balance'] == 5000


def test_ambiguous_create_recovered_by_finance_without_second_charge(client, mock_omise):
    charges, calls, scenario = mock_omise
    user = create_customer(client)
    scenario['merchant'] = 'account_test_wrong'
    body = {'amount': 5000, 'method': 'promptpay', 'request_id': str(uuid4())}
    post(client, 'wallet/deposits', body, user['csrf'], 502)
    assert client.get('/api/v1/wallet/deposits').json()['items'] == []
    assert calls.count(('POST', '/charges')) == 0
    scenario['merchant'] = MERCHANT
    scenario['create_timeout'] = True
    post(client, 'wallet/deposits', body, user['csrf'], 502)
    item = post(client, 'wallet/deposits', body, user['csrf'])
    assert item['status'] == 'review' and not item['can_verify'] and 'charge_id' not in item
    assert calls.count(('POST', '/charges')) == 1
    charge = next(iter(charges.values()))
    mark_paid(charge)
    token = finance_login(client)
    route = f"admin/test-deposits/{item['reference']}/reconcile"
    post(client, route, {'charge_id': 'chrg_live_fixture'}, token, 422)
    reconciled = post(client, route, {'charge_id': charge['id']}, token)
    assert reconciled['ledger_credit'] == 5000 and reconciled['status'] == 'paid'
    assert post(client, route, {}, token)['receipt'] == reconciled['receipt']


def test_refund_holds_credits_and_reconciles_after_provider_timeout(client, mock_omise):
    charges, calls, scenario = mock_omise
    user = create_customer(client)
    item = create(client, user, 'shopeepay_jumpapp')
    promptpay = create(client, user)
    for entry in (item, promptpay):
        mark_paid(charge_for(charges, entry))
        post(client, f"wallet/deposits/{entry['reference']}/verify", {}, user['csrf'])
    assert client.get('/api/v1/wallet').json()['balance'] == 10000
    token = finance_login(client)
    route = f"admin/test-deposits/{item['reference']}"
    reason = {'reason': 'TEST refund check'}
    post(client, f"admin/test-deposits/{promptpay['reference']}/refund", reason, token, 409)
    scenario['refund_timeout'] = True
    post(client, f'{route}/refund', reason, token, 502)
    assert post(client, f'{route}/refund', reason, token)['refund_status'] == 'pending'
    result = post(client, f'{route}/reconcile', {}, token)
    assert result['status'] == 'refunded' and result['refund_status'] == 'confirmed'
    assert (result['ledger_credit'], result['ledger_refund_debit'], result['provider_refunded']) == (5000, -5000, 5000)
    assert calls.count(('POST', f"/charges/{charge_for(charges, item)['id']}/refunds")) == 1


def test_missing_settings_keep_payment_disabled(client, monkeypatch):
    monkeypatch.delenv('SOCIALONE_OMISE_TEST_KEY_FILE', raising=False)
    user = create_customer(client)
    assert client.get('/api/v1/wallet/deposits').json()['methods'] == []
    post(client, 'wallet/deposits', {'amount': 5000, 'method': 'promptpay', 'request_id': str(uuid4())}, user['csrf'], 503)


def test_refundable_channel_confirms_full_refund_and_finance_report(client, mock_omise):
    charges, calls, _ = mock_omise
    user = create_customer(client)
    item = create(client, user, 'shopeepay_jumpapp')
    charge = charge_for(charges, item)
    mark_paid(charge)
    assert send_event(client, make_event(charge)).status_code == 200
    token = finance_login(client)
    reference = item['reference']
    route = f'admin/test-deposits/{reference}/refund'
    reason = {'reason': 'Full TEST refund'}
    result = post(client, route, reason, token)
    assert result['status'] == 'refunded' and result['refund_status'] == 'confirmed'
    assert post(client, route, reason, token) == result
    assert calls.count(('POST', f"/charges/{charge['id']}/refunds")) == 1
    assert send_event(client, make_event({'charge': charge['id'], 'livemode': False}, key='refund.create')).status_code == 200
    rows = client.get('/api/v1/admin/test-deposits').json()['items']
    record = next(row for row in rows if row['reference'] == reference)
    assert record['charge_id'] == charge['id']
    assert record['ledger_credit'] == -record['ledger_refund_debit'] == record['provider_refunded'] == 5000
    market_notifications()
    market_notifications()
    assert client.post('/api/v1/login', json={'email': user['email'], 'password': 'OnlyForLocalTest123!'}).status_code == 200
    notices = client.get('/api/v1/market/notifications').json()['items']
    assert sorted(notice['kind'] for notice in notices) == ['PAYMENT', 'REFUND', 'WALLET', 'WALLET']
