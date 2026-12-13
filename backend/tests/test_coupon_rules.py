"""Coupon rules against synthetic data only. PostgreSQL writes require rehearsal 18015."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from threading import Barrier
from unittest.mock import Mock
from uuid import uuid4

import pytest
from pydantic import ValidationError
from sqlalchemy import text
from test_commerce_runtime import fixture, post
from test_financial_closure import fund, service, wallet
from test_game_financial_closure import game
from test_marketplace_runtime import admin_login, login_customer, product_fixture
from test_postgres_runtime import create_customer
from test_promotion_edges_resume import CODE, QuoteCart
from test_promotion_edges_resume import catalog as catalog

from app.api.v1 import commerce
from app.api.v1.admin_center import Promotion
from app.api.v1.compatibility import COOKIE_NAME
from app.coupons import cart_coupon, coupon_discount
from app.main import app


@pytest.mark.parametrize('invalid', [
    {'code': 'ß_1'}, {'discount': True}, {'active': '1'}, {'usage_limit': 0},
    {'per_customer_limit': -1}, {'minimum_subtotal': '500'}, {'eligible_product_id': True},
    {'eligible_product_id': 1, 'eligible_game_id': 1}, {'expires_at': '2026-12-12T00:00:00'},
    {'expires_at': 1_000_000}, {'expires_at': '1e6'}, {'unrecognized': True},
    {'starts_at': '2026-12-12T07:00:00+07:00', 'expires_at': '2026-12-12T00:00:00Z'},
])
def test_typed_admin_configuration_rejects_invalid_rules(invalid):
    with pytest.raises(ValidationError):
        Promotion.model_validate({'code': 'ABC', 'discount': 10, 'active': 1, **invalid})


def test_coupon_timestamp_boundaries(catalog):
    db = QuoteCart(catalog)
    code = CODE.upper()
    now = '2026-12-12T12:00:00Z'
    catalog.execute('UPDATE coupons SET starts_at=?,expires_at=?', (now, '2026-12-12T12:00:01Z'))
    assert coupon_discount(db, code, 1, 1000) == 20
    catalog.execute('UPDATE coupons SET starts_at=?,expires_at=?', ('2026-12-12T11:59:59Z', now))
    assert coupon_discount(db, code, 1, 1000) is None
    catalog.execute('UPDATE coupons SET starts_at=?,expires_at=NULL', ('2026-12-12T12:00:01Z',))
    assert coupon_discount(db, code, 1, 1000) is None


def test_confirmation_requires_lock_even_if_coupon_could_be_created_next():
    db = Mock()
    db.scalar.side_effect = [None, 20]
    assert coupon_discount(db, 'CREATED-DURING-CHECKOUT', 1, 1000, lock=True) is None
    assert db.scalar.call_count == 1


def test_coupon_requires_all_configured_eligibility(catalog):
    db = QuoteCart(catalog)
    code = CODE.upper()
    catalog.execute("UPDATE coupons SET eligible_membership='fixture',eligible_product_id=8,minimum_subtotal=1000")
    assert coupon_discount(db, code, 1, 1000, product_id=8) == 20
    assert coupon_discount(db, code, 2, 1000, product_id=8) is None
    assert coupon_discount(db, code, 1, 999, product_id=8) is None
    assert coupon_discount(db, code, 1, 1000, product_id=9) is None
    assert coupon_discount(db, code, 1, 1000, game_id=8) is None
    assert coupon_discount(db, code, 1, 1000) is None
    catalog.execute('UPDATE coupons SET eligible_product_id=NULL,eligible_game_id=8')
    assert coupon_discount(db, code, 1, 1000, game_id=8) == 20
    assert coupon_discount(db, code, 1, 1000, product_id=8) is None


@pytest.mark.parametrize('table', ['shop_checkouts', 'game_orders', 'batches', 'orders'])
def test_coupon_caps_count_only_matched_receipts_and_users(catalog, table):
    db = QuoteCart(catalog)
    code = CODE.upper()
    catalog.execute('UPDATE coupons SET usage_limit=2,per_customer_limit=1')
    catalog.execute(f'INSERT INTO {table}(user_id,coupon) VALUES(1,?),(3,?)', (code, 'OTHER'))
    assert coupon_discount(db, code, 1, 1000) is None
    assert coupon_discount(db, code, 2, 1000) == 20
    catalog.execute(f'INSERT INTO {table}(user_id,coupon) VALUES(2,?)', (code,))
    assert coupon_discount(db, code, 3, 1000) is None


def promotion(**rules):
    return {'confirmed': True, 'code': 'qa-' + uuid4().hex[:18], 'discount': 20, 'active': 1, **rules}


def confirm(quote):
    return {'coupon': quote['coupon'], 'quote_hash': quote['quote_hash'],
            'expected_total': quote['total'], 'request_id': str(uuid4())}


def test_admin_coupon_eligibility_and_expiry_recheck(isolated_catalog_client):
    client = isolated_catalog_client
    buyer, _, product_id, product = fixture(client)
    owner = admin_login(client)
    other_product, _ = product_fixture(client, owner)
    post(client, f'shop/staff/products/{other_product}/stock', {'codes': ['SYNTH-' + uuid4().hex]}, owner['csrf'])
    now = datetime.now(timezone.utc)
    starts_at = (now - timedelta(days=1)).isoformat()
    expires_at = (now + timedelta(days=1)).isoformat()
    body = promotion(eligible_product_id=product_id, eligible_membership='standard', starts_at=starts_at,
                     expires_at=expires_at, minimum_subtotal=product['price'], usage_limit=2, per_customer_limit=1)
    saved = post(client, 'admin-center/promotions', body, owner['csrf'])
    code = saved['code']
    assert code == body['code'].upper() and saved['redemptions'] == 0
    post(client, 'admin-center/promotions', {**body, 'eligible_product_id': 2**53 - 1}, owner['csrf'], 422)
    tier = 'qa-' + uuid4().hex[:15]
    post(client, 'admin-center/membership', {'confirmed': True, 'id': tier, 'label': 'Synthetic tier', 'discount': 0}, owner['csrf'])
    restricted = post(client, 'admin-center/promotions', promotion(eligible_membership=tier), owner['csrf'])
    post(client, f'admin-center/membership/{tier}/delete', {'confirmed': True}, owner['csrf'], 409)

    buyer = login_customer(client, buyer)
    csrf = buyer['csrf']
    post(client, 'admin-center/promotions', body, csrf, 403)
    assert client.get('/api/v1/admin-center/lists/promotions').status_code == 403
    benefits = client.get('/api/v1/market/account/benefits').json()['coupons']
    assert code in {row['code'] for row in benefits}
    assert restricted['code'] not in {row['code'] for row in benefits}
    post(client, f'shop/cart/{other_product}', {'quantity': 1}, csrf)
    post(client, 'shop/cart-quote', {'coupon': code}, csrf, 409)
    post(client, f'shop/cart/{product_id}', {'quantity': 1}, csrf)
    quote = post(client, 'shop/cart-quote', {'coupon': code}, csrf)
    assert len(quote['items']) == 2 and quote['discount'] > 0
    before = wallet(client)

    owner = admin_login(client)
    post(client, 'admin-center/promotions', {**body, 'starts_at': None, 'expires_at': starts_at}, owner['csrf'])
    row = client.get('/api/v1/admin-center/lists/promotions', params={'q': code}).json()['rows'][0]
    assert (row['id'], row['status'], row['active'], row['redemptions']) == (code, 'expired', 1, 0)
    with app.state.engine.connect() as db:
        assert db.scalar(text("SELECT count(*) FROM audit_log WHERE action='coupon_update' AND subject=:code"),
                         {'code': code}) == 2

    buyer = login_customer(client, buyer)
    post(client, 'shop/cart-reserve', confirm(quote), buyer['csrf'], 409)
    post(client, 'shop/cart-checkout', confirm(quote), buyer['csrf'], 409)
    assert wallet(client) == before
    assert code not in {row['code'] for row in client.get('/api/v1/market/account/benefits').json()['coupons']}


def test_simulated_service_and_game_share_one_coupon_limit(isolated_catalog_client):
    client = isolated_catalog_client
    owner = admin_login(client)
    sid, _ = service(client, owner)
    pid = game(client, owner)
    with app.state.engine.connect() as db:
        gid = db.scalar(text('SELECT game_id FROM game_packages WHERE id=:id'), {'id': pid})
    game_only = post(client, 'admin-center/promotions', promotion(eligible_game_id=gid), owner['csrf'])['code']
    code = post(client, 'admin-center/promotions', promotion(usage_limit=3, per_customer_limit=3), owner['csrf'])['code']
    buyer = create_customer(client)
    csrf = buyer['csrf']
    fund(client, buyer)
    game_body = {'package_id': pid, 'uid': 'synthetic-player'}
    base = {'service_id': sid, 'quantity': 1}
    post(client, 'quote', {**base, 'coupon': game_only}, csrf, 400)
    post(client, 'game-quote', {**game_body, 'coupon': game_only}, csrf)
    game_price = post(client, 'game-quote', {**game_body, 'coupon': code}, csrf)['total']
    game_order = {**game_body, 'coupon': code, 'reference': uuid4().hex, 'expected_total': game_price}
    post(client, 'game-order', game_order, csrf)
    assert post(client, 'game-order', game_order, csrf)['duplicate']

    social = {**base, 'coupon': code}
    service_price = post(client, 'quote', social, csrf)['total']
    targets = ['https://example.invalid/qa/one', 'https://example.invalid/qa/two']
    batch = {**social, 'request_id': uuid4().hex, 'targets': targets, 'expected_total': service_price * len(targets)}
    mock_orders = post(client, 'mock-orders', batch, csrf)
    assert post(client, 'mock-orders', batch, csrf) == mock_orders

    single = {**social, 'request_id': uuid4().hex, 'target': targets[0], 'expected_total': service_price}
    # The original request's price and coupon are part of the idempotency contract.
    plain = {**base, 'request_id': uuid4().hex, 'target': targets[0]}
    original = post(client, 'order', plain, csrf)
    checkpoint = wallet(client)
    assert post(client, 'order', plain, csrf)['order'] == original['order']
    post(client, 'order', {**single, 'request_id': plain['request_id']}, csrf, 409)
    post(client, 'order', {k: v for k, v in single.items() if k != 'expected_total'}, csrf, 400)
    post(client, 'order', {**single, 'expected_total': service_price + 1}, csrf, 409)
    assert wallet(client) == checkpoint
    order = post(client, 'order', single, csrf)
    before = wallet(client)
    assert before['balance'] == checkpoint['balance'] - service_price
    assert post(client, 'order', single, csrf)['order'] == order['order']
    headers = {'X-CSRF-Token': csrf}
    retry = client.post('/api/order', json=single, headers=headers)
    assert retry.status_code == 200
    assert retry.json() == {**order, 'duplicate': True}
    assert wallet(client) == before

    conflict = client.post('/api/order', json={**single, 'coupon': game_only}, headers=headers)
    assert conflict.status_code == 409
    assert wallet(client) == before
    post(client, 'order', {**single, 'expected_total': service_price + 1}, csrf, 409)
    post(client, 'order', {**single, 'coupon': ''}, csrf, 409)
    post(client, 'order', {**single, 'coupon': game_only}, csrf, 409)
    post(client, 'order', {**single, 'request_id': uuid4().hex}, csrf, 400)
    post(client, 'game-order', {**game_order, 'reference': uuid4().hex}, csrf, 400)
    assert wallet(client) == before
    admin_login(client)
    row = client.get('/api/v1/admin-center/lists/promotions', params={'q': code}).json()['rows'][0]
    assert row['redemptions'] == 3


def test_direct_order_before_coupon_tracking_replays_without_a_second_charge(isolated_catalog_client):
    client = isolated_catalog_client
    owner = admin_login(client)
    sid, _ = service(client, owner)
    code = post(client, 'admin-center/promotions', promotion(), owner['csrf'])['code']
    buyer = create_customer(client)
    csrf = buyer['csrf']
    fund(client, buyer)
    payload = {'service_id': sid, 'quantity': 1, 'request_id': uuid4().hex,
               'coupon': code, 'target': 'https://example.test/legacy'}
    total = post(client, 'quote', payload, csrf)['total']
    order = post(client, 'order', {**payload, 'expected_total': total}, csrf)
    params = {'id': order['order'], 'ref': payload['request_id']}
    before = wallet(client)
    # Emulate only the isolated order's pre-0022 data shape. Monetary fields stay intact.
    with app.state.engine.begin() as db:
        assert db.scalar(text("""UPDATE orders SET coupon_recorded=false
            WHERE id=:id AND request_id=:ref AND coupon_recorded RETURNING coupon"""), params) == code
    # An interim 0022/23 receipt that did record a code must still use strict replay.
    post(client, 'order', {**payload, 'coupon': '', 'expected_total': total}, csrf, 409)
    with app.state.engine.begin() as db:
        db.execute(text("UPDATE orders SET coupon=NULL WHERE id=:id AND request_id=:ref"), params)
    assert post(client, 'order', payload, csrf) == {**order, 'duplicate': True}
    post(client, 'order', {**payload, 'quantity': 2}, csrf, 409)
    assert wallet(client) == before


def test_concurrent_cart_buyers_share_final_coupon_and_refund_keeps_use(client, monkeypatch):
    owner = admin_login(client)
    code = post(client, 'admin-center/promotions', promotion(usage_limit=1), owner['csrf'])['code']
    # Separate products ensure the two purchases do not serialize on the same stock row.
    product_ids = []
    for _ in range(2):
        product_id, _ = product_fixture(client, owner)
        post(client, f'shop/staff/products/{product_id}/stock', {'codes': ['SYNTH-' + uuid4().hex]}, owner['csrf'])
        product_ids.append(product_id)

    attempts = []
    for product_id in product_ids:
        client.cookies.clear()
        buyer = create_customer(client)
        fund(client, buyer)
        post(client, f'shop/cart/{product_id}', {'quantity': 1}, buyer['csrf'])
        quote = post(client, 'shop/cart-quote', {'coupon': code}, buyer['csrf'])
        headers = {'X-CSRF-Token': buyer['csrf'], 'Cookie': f'{COOKIE_NAME}={client.cookies.get(COOKIE_NAME)}'}
        attempts.append((headers, confirm(quote)))

    barrier = Barrier(2)

    def concurrent_cart_coupon(*args, **kwargs):
        assert kwargs['lock']
        barrier.wait(timeout=10)
        return cart_coupon(*args, **kwargs)

    def checkout(attempt):
        headers, body = attempt
        return client.post('/api/v1/shop/cart-checkout', json=body, headers=headers)

    with monkeypatch.context() as patch:
        patch.setattr(commerce, 'cart_coupon', concurrent_cart_coupon)
        with ThreadPoolExecutor(max_workers=2) as pool:
            responses = list(pool.map(checkout, attempts))
    assert sorted(response.status_code for response in responses) == [200, 409]
    winner = next(index for index, response in enumerate(responses) if response.status_code == 200)
    headers, body = attempts[winner]
    receipt = responses[winner].json()
    assert client.post('/api/v1/shop/cart-checkout', json=body, headers=headers).json() == receipt
    orders = client.get('/api/v1/shop/orders', headers=headers).json()['orders']
    assert len(orders) == 1
    client.cookies.clear()
    owner = admin_login(client)
    post(client, f"shop/staff/orders/{orders[0]['id']}/refund", {'reason': 'Synthetic refund case'}, owner['csrf'])
    assert client.post('/api/v1/shop/cart-checkout', json=body, headers=headers).json() == receipt
    assert client.get('/api/v1/wallet', headers=headers).json()['balance'] == 10000
    headers, body = attempts[1 - winner]
    assert client.post('/api/v1/shop/cart-checkout', json=body, headers=headers).status_code == 409
    assert client.get('/api/v1/wallet', headers=headers).json()['balance'] == 10000
    row = client.get('/api/v1/admin-center/lists/promotions', params={'q': code}).json()['rows'][0]
    assert row['redemptions'] == 1
