"""Exercise commerce boundaries on the isolated PostgreSQL rehearsal."""
from uuid import uuid4

import pytest
from test_postgres_runtime import create_customer

from app.main import app


def test_single_item_checkout_quote_openapi_declares_only_public_terms():
    openapi = app.openapi()
    route = openapi['paths']['/api/v1/shop/products/{product_id}/checkout-quote']['get']
    response_schema = route['responses']['200']['content']['application/json']['schema']
    schema = openapi['components']['schemas'][response_schema['$ref'].rsplit('/', 1)[1]]

    expected_types = {'product_id': 'integer', 'name': 'string', 'price': 'integer',
                      'warranty': 'string', 'quote_hash': 'string'}
    assert schema['additionalProperties'] is False
    assert set(schema['required']) == expected_types.keys()
    assert {field: details['type'] for field, details in schema['properties'].items()} == expected_types
    assert schema['properties']['quote_hash']['pattern'] == r'^[a-f0-9]{64}$'


def post(client, path, body, token, expected=200):
    result = client.post('/api/v1/' + path, json=body, headers={'X-CSRF-Token': token})
    assert result.status_code == expected, (path, result.status_code, result.text)
    return result.json()


def checkout_quote(client, pid):
    response = client.get(f'/api/v1/shop/products/{pid}/checkout-quote')
    assert response.status_code == 200, response.text
    assert response.headers['Cache-Control'] == 'no-store'
    return response.json()


def _commerce_write_fingerprints():
    """Return row-only digests for commerce and financial tables without exposing their contents."""
    from sqlalchemy import text

    tables = (
        'shop_cart', 'shop_checkouts', 'shop_orders', 'shop_inventory',
        'shop_reservations', 'shop_refund_requests', 'ledger',
        'financial_wallet_reservations', 'financial_journal', 'audit_log',
    )
    with app.state.engine.connect() as connection:
        return {
            table: tuple(connection.execute(text(
                f"SELECT count(*), md5(COALESCE(string_agg(row_data, ',' ORDER BY row_data), '')) "
                f"FROM (SELECT to_jsonb(entry)::text AS row_data FROM {table} AS entry) AS rows"
            )).one())
            for table in tables
        }


def fixture(client):
    customer = create_customer(client)
    post(client, 'payment', {'amount': 10000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, customer['csrf'])
    login = client.post('/api/v1/login', json={'email': 'admin@local.test', 'password': 'LocalAdmin123!'})
    assert login.status_code == 200
    admin = login.json()['user']
    sku = 'PYTEST-' + uuid4().hex[:12].upper()
    product = {'sku': sku, 'name': 'Synthetic rehearsal product', 'game': 'Test', 'category': 'license',
               'description': 'Rehearsal fixture', 'platform': 'Local', 'region': 'Test', 'warranty': 'Original warranty',
               'resale_record': 'SYNTHETIC', 'price': 1001, 'cost': 200, 'state': 'published', 'featured': False}
    pid = post(client, 'shop/staff/products', product, admin['csrf'])['id']
    post(client, f'shop/staff/products/{pid}/stock', {'codes': ['SYNTH-' + uuid4().hex for _ in range(3)]}, admin['csrf'])
    # Restore customer identity without reading or exporting session secrets.
    login = client.post('/api/v1/login', json={'email': customer['email'], 'password': 'OnlyForLocalTest123!'})
    assert login.status_code == 200
    return login.json()['user'], admin, pid, product


def test_empty_unavailable_and_insufficient_cart(client):
    customer, _, pid, _ = fixture(client)
    token = customer['csrf']
    post(client, 'shop/cart-quote', {}, token, 409)
    post(client, 'shop/cart/99999999', {'quantity': 1}, token, 404)
    post(client, f'shop/cart/{pid}', {'quantity': 4}, token)
    post(client, 'shop/cart-quote', {}, token, 409)
    post(client, f'shop/cart/{pid}', {'quantity': 1}, token)
    post(client, 'shop/cart-quote', {'coupon': 'DOES_NOT_EXIST'}, token, 409)
    quote = post(client, 'shop/cart-quote', {}, token)
    post(client, 'shop/cart-checkout', {'quote_hash': quote['quote_hash'], 'expected_total': quote['total']+1,
                                      'request_id': str(uuid4())}, token, 409)
    post(client, f'shop/cart/{pid}', {'quantity': 0}, token)
    assert client.get('/api/v1/shop/cart').json()['items'] == []


def test_cart_receipt_refund_and_care_ownership(client):
    user, _, pid, _ = fixture(client)
    token = user['csrf']
    post(client, f'shop/cart/{pid}', {'quantity': 2}, token)
    quote = post(client, 'shop/cart-quote', {}, token)
    body = {'quote_hash': quote['quote_hash'], 'expected_total': quote['total'], 'request_id': str(uuid4())}
    result = post(client, 'shop/cart-checkout', body, token)
    assert post(client, 'shop/cart-checkout', body, token) == result
    orders = client.get('/api/v1/shop/orders').json()['orders']
    assert len(orders) == 2 and sum(o['total'] for o in orders) == result['total']
    oid = orders[0]['id']
    reason = {'reason': 'Synthetic warranty case'}
    post(client, f'shop/orders/{oid}/refund-request', reason, token)
    post(client, f'shop/orders/{oid}/refund-request', reason, token)
    tid = post(client, 'market/support/tickets', {'subject': 'Warranty issue', 'message': 'Synthetic claim',
               'order_kind': 'shop', 'order_id': oid}, token)['id']
    post(client, f'market/support/tickets/{tid}/messages', {'message': 'Customer follow-up'}, token)
    post(client, 'market/preferences', {'game_updates': False, 'restock': True}, token)
    assert client.get('/api/v1/market/preferences').json()['game_updates'] is False
    other = create_customer(client)
    assert client.get(f'/api/v1/market/support/tickets/{tid}').status_code == 404
    post(client, f'shop/orders/{oid}/refund-request', reason, other['csrf'], 404)
    login = client.post('/api/v1/login', json={'email': 'admin@local.test', 'password': 'LocalAdmin123!'})
    admin = login.json()['user']
    refund = post(client, f'shop/staff/orders/{oid}/refund', reason, admin['csrf'])
    assert post(client, f'shop/staff/orders/{oid}/refund', reason, admin['csrf']) == refund
    post(client, 'shop/staff/orders/99999999/refund', reason, admin['csrf'], 404)
    post(client, f'market/support/tickets/{tid}/assignment', {'priority': 'high', 'status': 'closed', 'assigned_to': admin['id']}, admin['csrf'])
    post(client, f'market/support/tickets/{tid}/assignment', {'priority': 'high', 'status': 'closed', 'assigned_to': other['id']}, admin['csrf'], 409)
    post(client, f'market/support/tickets/{tid}/messages', {'message': 'Staff warranty response'}, admin['csrf'])
    thread = client.get(f'/api/v1/market/support/tickets/{tid}').json()
    assert len(thread['messages']) == 2 and thread['ticket']['status'] == 'open'
    assert client.get('/api/v1/shop/staff/sales').json()['mode'] == 'TEST_WALLET'


def test_cart_budget_gate_encryption_gate_and_total_quantity_rollback(client, monkeypatch):
    from test_marketplace_runtime import admin_login, login_customer, product_fixture

    customer, _, pid, _ = fixture(client)
    owner = admin_login(client)
    expensive, _ = product_fixture(client, owner, price=15000)
    post(client, f'shop/staff/products/{expensive}/stock', {'codes': ['SYNTH-' + uuid4().hex]}, owner['csrf'])
    user = login_customer(client, customer)
    token = user['csrf']
    post(client, f'shop/cart/{expensive}', {'quantity': 1}, token)
    quote = post(client, 'shop/cart-quote', {}, token)
    body = {'expected_total': quote['total'], 'quote_hash': quote['quote_hash'], 'request_id': str(uuid4())}
    post(client, 'shop/cart-checkout', body, token, 409)
    assert client.get('/api/v1/wallet').json()['balance'] == 10000
    post(client, f'shop/cart/{expensive}', {'quantity': 0}, token)
    post(client, f'shop/cart/{pid}', {'quantity': 1}, token)
    quote = post(client, 'shop/cart-quote', {}, token)
    body = {'expected_total': quote['total'], 'quote_hash': quote['quote_hash'], 'request_id': str(uuid4())}
    with monkeypatch.context() as patch:
        patch.setenv('SOCIALONE_DEMO', '0')
        post(client, 'shop/cart-checkout', body, token, 403)
    with monkeypatch.context() as patch:
        patch.delenv('SOCIALONE_SHOP_KEY')
        post(client, 'shop/cart-checkout', body, token, 503)
    post(client, f'shop/cart/{pid}', {'quantity': 20}, token)
    post(client, f'shop/cart/{expensive}', {'quantity': 1}, token, 409)
    cart = client.get('/api/v1/shop/cart').json()['items']
    assert len(cart) == 1 and cart[0]['quantity'] == 20
    assert client.get('/api/v1/wallet').json()['balance'] == 10000


def test_discounted_mixed_price_receipt_conserves_minor_units(client):
    from test_marketplace_runtime import admin_login, login_customer, product_fixture

    customer, _, first_id, _ = fixture(client)
    owner = admin_login(client)
    second_id, _ = product_fixture(client, owner, price=1500)
    post(client, f'shop/staff/products/{second_id}/stock', {'codes': ['SYNTH-' + uuid4().hex]}, owner['csrf'])
    coupon = 'ROUND' + uuid4().hex[:8].upper()
    post(client, 'admin/coupon', {'code': coupon, 'discount': 20, 'active': 1}, owner['csrf'])
    user = login_customer(client, customer)
    for pid in [first_id, second_id]:
        post(client, f'shop/cart/{pid}', {'quantity': 1}, user['csrf'])
    quote = post(client, 'shop/cart-quote', {'coupon': coupon}, user['csrf'])
    assert (quote['subtotal'], quote['total']) == (2501, 2001)
    receipt = post(client, 'shop/cart-checkout', {'request_id': str(uuid4()), 'quote_hash': quote['quote_hash'],
                    'expected_total': quote['total'], 'coupon': coupon}, user['csrf'])
    orders = client.get('/api/v1/shop/orders').json()['orders']
    assert len(orders) == 2 and all(o['total'] > 0 for o in orders)
    assert sum(o['total'] for o in orders) == receipt['total'] == quote['total']
    assert client.get('/api/v1/wallet').json()['balance'] == 10000 - quote['total']


@pytest.mark.parametrize(
    ('membership_discount', 'expected_total', 'expected_charges'),
    [(0, 305, [93, 93, 119]), (25, 297, [93, 93, 111])],
    ids=['coupon-dominates-standard', 'vip-dominates-coupon'],
)
def test_capped_cart_coupon_preserves_checkout_and_refund_amounts(
    client, membership_discount, expected_total, expected_charges,
):
    from sqlalchemy import text
    from test_marketplace_runtime import admin_login, login_customer, product_fixture

    account = create_customer(client)
    post(client, 'payment', {'amount': 10000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, account['csrf'])
    owner = admin_login(client)
    first, _ = product_fixture(client, owner, price=101, cost=93)
    second, _ = product_fixture(client, owner, price=149, cost=20)
    for pid, quantity in ((first, 2), (second, 1)):
        codes = ['SYNTH-' + uuid4().hex for _ in range(quantity)]
        post(client, f'shop/staff/products/{pid}/stock', {'codes': codes}, owner['csrf'])
    coupon = 'CAPPED' + uuid4().hex[:8].upper()
    post(client, 'admin/coupon', {'code': coupon, 'discount': 20, 'active': 1}, owner['csrf'])
    if membership_discount:
        membership = 'vip' + uuid4().hex[:8]
        with app.state.engine.begin() as db:
            db.execute(text('INSERT INTO memberships(id,label,discount) VALUES(:id,:label,:discount)'),
                       {'id': membership, 'label': 'Synthetic VIP fixture', 'discount': membership_discount})
            db.execute(text('UPDATE users SET membership=:membership WHERE id=:user'),
                       {'membership': membership, 'user': account['id']})
    user = login_customer(client, account)
    for pid, quantity in ((first, 2), (second, 1)):
        post(client, f'shop/cart/{pid}', {'quantity': quantity}, user['csrf'])
    quote = post(client, 'shop/cart-quote', {'coupon': coupon}, user['csrf'])
    assert (quote['subtotal'], quote['total'], quote['discount']) == (
        351, expected_total, 351 - expected_total,
    )
    assert quote['discount_percent'] == max(membership_discount, 20)
    confirm = {'request_id': str(uuid4()), 'quote_hash': quote['quote_hash'],
               'expected_total': quote['total'], 'coupon': coupon}

    # Model a previously published offer whose cost now exceeds its retail price.
    with app.state.engine.begin() as db:
        db.execute(text('UPDATE shop_products SET cost=102 WHERE id=:id'), {'id': first})
    post(client, 'shop/cart-checkout', confirm, user['csrf'], 409)
    assert client.get('/api/v1/shop/orders').json()['orders'] == []
    assert client.get('/api/v1/wallet').json()['balance'] == 10000
    with app.state.engine.begin() as db:
        db.execute(text('UPDATE shop_products SET cost=93 WHERE id=:id'), {'id': first})

    result = post(client, 'shop/cart-checkout', confirm, user['csrf'])
    with app.state.engine.connect() as db:
        orders = db.execute(text('SELECT id,total,cost FROM shop_orders WHERE checkout_id=:id ORDER BY id'),
                            {'id': result['id']}).all()
    assert [(row.total, row.cost) for row in orders] == list(zip(expected_charges, [93, 93, 20], strict=True))
    owner = admin_login(client)
    post(client, 'admin/coupon', {'code': coupon, 'discount': 20, 'active': 0}, owner['csrf'])
    with app.state.engine.begin() as db:
        db.execute(text('UPDATE shop_products SET cost=94 WHERE id=:id'), {'id': first})
    user = login_customer(client, account)
    assert post(client, 'shop/cart-checkout', confirm, user['csrf']) == result
    assert client.get('/api/v1/wallet').json()['balance'] == 10000 - expected_total

    owner = admin_login(client)
    reason = {'reason': 'Synthetic capped coupon refund'}
    refund = f'shop/staff/orders/{orders[0].id}/refund'
    for _ in range(2):
        assert post(client, refund, reason, owner['csrf']) == {'refunded': True, 'amount': 93}
    login_customer(client, account)
    assert client.get('/api/v1/wallet').json()['balance'] == 10000 - expected_total + expected_charges[0]


def test_single_item_checkout_uses_server_price_not_client_amount(client):
    customer, _, pid, product = fixture(client)
    path = f'shop/products/{pid}/checkout'
    quote = checkout_quote(client, pid)
    assert quote == {'product_id': pid, 'name': product['name'], 'price': 1001, 'warranty': product['warranty'],
                     'quote_hash': quote['quote_hash']}
    catalog = client.get('/api/v1/shop/products').json()
    assert pid not in [item['id'] for item in catalog['products']]
    assert all('cost' not in item for item in (*catalog['products'], *catalog['recommended']))
    request = {'request_id': str(uuid4())}
    confirm = {**request, 'quote_hash': quote['quote_hash']}
    before = client.get('/api/v1/wallet').json()['balance']
    for key in ('price', 'expected_total'):
        post(client, path, {**confirm, key: 1}, customer['csrf'], 422)
    for malformed in (None, '', 'A' * 64, 'a' * 63):
        post(client, path, {**request, 'quote_hash': malformed}, customer['csrf'], 422)
    assert post(client, path, request, customer['csrf'], 409) == {'error': 'SHOP_QUOTE_CHANGED'}
    assert client.get('/api/v1/wallet').json()['balance'] == before
    result = post(client, path, confirm, customer['csrf'])
    assert result['total'] == 1001
    assert client.get('/api/v1/wallet').json()['balance'] == before - 1001


def test_stale_single_checkout_is_read_only_and_replay_keeps_original_order(client, monkeypatch):
    from decimal import Decimal

    from sqlalchemy import text
    from test_marketplace_runtime import admin_login, login_customer, product_fixture

    from app.main import app

    customer, _, pid, product = fixture(client)
    owner = admin_login(client)
    other_id, _ = product_fixture(client, owner)
    post(client, f'shop/staff/products/{other_id}/stock',
         {'codes': ['SYNTH-' + uuid4().hex for _ in range(2)]}, owner['csrf'])
    customer = login_customer(client, customer)
    token = customer['csrf']
    old = checkout_quote(client, pid)
    path = f'shop/products/{pid}/checkout'
    request = {'request_id': str(uuid4())}
    for cart_id in (pid, other_id):
        post(client, f'shop/cart/{cart_id}', {'quantity': 2}, token)
    cart_quote = post(client, 'shop/cart-quote', {}, token)
    post(client, 'shop/cart-reserve', {'request_id': str(uuid4()), 'quote_hash': cart_quote['quote_hash'],
                                      'expected_total': cart_quote['total']}, token)

    def state():
        params = {'uid': customer['id'], 'pid': pid}
        with app.state.engine.connect() as db:
            return {
                'balance': db.scalar(text('SELECT balance FROM users WHERE id=:uid'), params),
                'ledger': db.execute(text('SELECT * FROM ledger WHERE user_id=:uid ORDER BY id'), params).all(),
                'journal': db.execute(text('SELECT * FROM financial_journal WHERE user_id=:uid ORDER BY source_table,source_id'), params).all(),
                'stock': db.execute(text('SELECT id,order_id,withdrawn FROM shop_inventory WHERE product_id=:pid ORDER BY id'), params).all(),
                'holds': db.execute(text('SELECT * FROM shop_reservations WHERE user_id=:uid ORDER BY inventory_id'), params).all(),
                'cart': db.execute(text('SELECT product_id,quantity FROM shop_cart WHERE user_id=:uid ORDER BY product_id'), params).all(),
                'orders': db.execute(text('SELECT id,request_id::text,total,cost,product_name,warranty FROM shop_orders WHERE user_id=:uid ORDER BY id'), params).all(),
                'audit': db.execute(text("SELECT * FROM audit_log WHERE actor_id=:uid AND action='shop_order_delivered' ORDER BY id"), params).all(),
            }

    owner = admin_login(client)
    changed = {**product, 'price': 2345, 'cost': 987, 'warranty': 'Terms at purchase', 'name': 'Name at purchase'}
    assert post(client, 'shop/staff/products', changed, owner['csrf'])['id'] == pid
    customer = login_customer(client, customer)
    before = state()
    assert before['cart'] == [(pid, 2), (other_id, 2)] and len(before['holds']) == 4
    assert len(before['stock']) == 3 and all(row.order_id is None for row in before['stock'])
    assert not before['orders']
    assert post(client, path, {**request, 'quote_hash': old['quote_hash']}, customer['csrf'], 409) == {
        'error': 'SHOP_QUOTE_CHANGED',
    }
    assert state() == before

    current = checkout_quote(client, pid)
    assert (current['name'], current['price'], current['warranty']) == ('Name at purchase', 2345, 'Terms at purchase')
    confirm = {**request, 'quote_hash': current['quote_hash']}
    receipt = post(client, path, confirm, customer['csrf'])
    after = state()
    assert receipt['total'] == 2345
    assert after['orders'] == [(receipt['id'], request['request_id'], 2345, 987, 'Name at purchase', 'Terms at purchase')]
    assert after['balance'] == before['balance'] - receipt['total']
    assert len(after['ledger']) == len(before['ledger']) + 1
    debit = after['ledger'][-1]
    reference = f"shop:{receipt['id']}"
    assert (debit.kind, debit.amount, debit.reference) == ('shop_order', -2345, reference)
    assert len(after['journal']) == len(before['journal']) + 2
    assert {(row.book, row.kind, row.amount) for row in after['journal'] if row.reference == reference} == {
        ('test_wallet', 'shop_order', Decimal('23.45')),
        ('inventory_cost', 'delivered_cost', Decimal('9.87')),
    }
    assert len(after['audit']) == len(before['audit']) + 1
    assert [row.order_id for row in after['stock']].count(receipt['id']) == 1
    assert len(after['holds']) == len(before['holds']) - 1 and after['cart'] == before['cart']

    owner = admin_login(client)
    post(client, 'shop/staff/products', {**changed, 'price': 20000}, owner['csrf'])
    customer = login_customer(client, customer)
    with monkeypatch.context() as patch:
        patch.delenv('SOCIALONE_SHOP_KEY')
        assert post(client, path, confirm, customer['csrf']) == receipt
        assert post(client, path, request, customer['csrf']) == receipt
        assert post(client, f'shop/products/{other_id}/checkout', request, customer['csrf'], 409) == {
            'error': 'หมายเลขคำขอถูกใช้กับรายการอื่นแล้ว',
        }
    assert state() == after

    other = create_customer(client)
    assert post(client, path, request, other['csrf'], 409) == {'error': 'SHOP_QUOTE_CHANGED'}
    assert client.get(f"/api/v1/shop/orders/{receipt['id']}/delivery").status_code == 404
    assert not client.get('/api/v1/shop/orders').json()['orders']
    assert state() == after


def test_same_price_warranty_change_requires_single_checkout_reconfirmation(client):
    from test_marketplace_runtime import admin_login, login_customer

    customer, _, pid, product = fixture(client)
    original = checkout_quote(client, pid)
    owner = admin_login(client)
    post(client, 'shop/staff/products', {**product, 'cost': product['cost'] + 1}, owner['csrf'])
    customer = login_customer(client, customer)
    assert checkout_quote(client, pid) == original
    owner = admin_login(client)
    post(client, 'shop/staff/products', {**product, 'warranty': 'New warranty at the same price'}, owner['csrf'])
    customer = login_customer(client, customer)
    path = f'shop/products/{pid}/checkout'
    request = {'request_id': str(uuid4()), 'quote_hash': original['quote_hash']}
    assert post(client, path, request, customer['csrf'], 409) == {'error': 'SHOP_QUOTE_CHANGED'}
    updated = checkout_quote(client, pid)
    assert updated['price'] == original['price'] and updated['quote_hash'] != original['quote_hash']
    assert post(client, path, {**request, 'quote_hash': updated['quote_hash']}, customer['csrf'])['total'] == original['price']


def test_repricing_invalidates_confirmation_and_preserves_refund_history(client):
    from sqlalchemy import text
    from test_marketplace_runtime import admin_login, login_customer

    from app.main import app

    customer, _, pid, product = fixture(client)
    token = customer['csrf']
    post(client, f'shop/cart/{pid}', {'quantity': 1}, token)
    old = post(client, 'shop/cart-quote', {}, token)
    request_id = str(uuid4())
    stale = {'quote_hash': old['quote_hash'], 'expected_total': old['total'], 'request_id': request_id}
    owner = admin_login(client)
    changed = {**product, 'price': 2345, 'cost': 987, 'warranty': 'Terms at purchase'}
    post(client, 'shop/staff/products', changed, owner['csrf'])
    customer = login_customer(client, customer)
    post(client, 'shop/cart-checkout', stale, customer['csrf'], 409)
    assert client.get('/api/v1/wallet').json()['balance'] == 10000
    fresh = post(client, 'shop/cart-quote', {}, customer['csrf'])
    body = {'quote_hash': fresh['quote_hash'], 'expected_total': fresh['total'], 'request_id': request_id}
    receipt = post(client, 'shop/cart-checkout', body, customer['csrf'])
    post(client, 'shop/cart-checkout', {**body, 'expected_total': fresh['total']+1}, customer['csrf'], 409)
    order = client.get('/api/v1/shop/orders').json()['orders'][0]
    owner = admin_login(client)
    post(client, 'shop/staff/products', {**changed, 'price': 5555, 'cost': 4321, 'warranty': 'Later terms'}, owner['csrf'])
    with app.state.engine.connect() as db:
        snapshot = db.execute(text('SELECT total,cost,warranty FROM shop_orders WHERE id=:id'), {'id': order['id']}).one()
        assert tuple(snapshot) == (2345, 987, 'Terms at purchase')
    reason = {'reason': 'Synthetic claim after repricing'}
    post(client, f"shop/staff/orders/{order['id']}/refund", reason, owner['csrf'])
    post(client, f"shop/staff/orders/{order['id']}/refund", reason, owner['csrf'])
    customer = login_customer(client, customer)
    assert client.get('/api/v1/wallet').json()['balance'] == 10000
    assert receipt['total'] == 2345


@pytest.mark.parametrize(
    ('method', 'path', 'body'),
    [
        ('GET', '/api/v1/shop/cart', None),
        ('POST', '/api/v1/shop/cart-quote', {'coupon': ''}),
        ('POST', '/api/v1/shop/cart/2147000001', {'quantity': 1}),
        ('POST', '/api/v1/shop/cart-reserve', {
            'request_id': str(uuid4()), 'quote_hash': '0' * 64, 'expected_total': 1,
            'coupon': '', 'reserve_wallet': False,
        }),
        ('POST', '/api/v1/shop/cart-checkout', {
            'request_id': str(uuid4()), 'quote_hash': '0' * 64, 'expected_total': 1, 'coupon': '',
        }),
        ('GET', '/api/v1/shop/orders', None),
        ('POST', '/api/v1/shop/orders/2147000001/refund-request', {
            'reason': 'Guest must not create a refund request',
        }),
        ('GET', '/api/v1/shop/orders/2147000001/delivery', None),
    ],
    ids=['cart-read', 'quote', 'cart-mutation', 'reserve', 'checkout', 'orders-read',
         'refund-request', 'delivery'],
)
def test_guest_cannot_access_commerce_and_does_not_change_financial_rows(client, method, path, body):
    """Every customer commerce operation rejects guests without a persistent data delta."""
    before = _commerce_write_fingerprints()
    if method == 'GET':
        response = client.get(path)
    else:
        response = client.post(path, json=body)
    after = _commerce_write_fingerprints()

    assert response.status_code == 401, (method, path, response.status_code, response.text)
    assert after == before, f'{method} {path} changed a commerce/financial table'
