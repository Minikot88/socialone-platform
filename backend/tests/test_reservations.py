"""Real PostgreSQL holds: exclusion, expiry, release and checkout ownership."""
from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import checkout_quote, post
from test_marketplace_runtime import admin_login, login_customer, product_fixture
from test_postgres_runtime import create_customer

from app.main import app
from app.workers.celery_app import expire_reservations


def cart(client, user, pid):
    post(client, f'shop/cart/{pid}', {'quantity': 1}, user['csrf'])
    quote = post(client, 'shop/cart-quote', {}, user['csrf'])
    return {'request_id': str(uuid4()), 'expected_total': quote['total'], 'quote_hash': quote['quote_hash']}


def test_hold_excludes_other_buyers_and_owner_can_checkout(client):
    one = create_customer(client)
    two = create_customer(client)
    owner = admin_login(client)
    pid, _ = product_fixture(client, owner, price=1000, reviewed=False)
    post(client, f'shop/staff/products/{pid}/stock', {'codes': ['SYNTH-' + uuid4().hex]}, owner['csrf'])
    first = login_customer(client, one)
    post(client, 'payment', {'amount': 2000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, first['csrf'])
    first_body = cart(client, first, pid)
    hold = post(client, 'shop/cart-reserve', first_body, first['csrf'])
    assert hold['reserved'] == 1
    assert post(client, 'shop/cart-reserve', first_body, first['csrf'])['expires_at'] == hold['expires_at']
    assert client.get('/api/v1/wallet').json()['balance'] == 2000
    assert pid not in [p['id'] for p in client.get('/api/v1/shop/products').json()['products']]
    with app.state.engine.connect() as db:
        available = db.scalar(text("""SELECT count(*) FROM shop_inventory i
            WHERE i.product_id=:pid AND i.order_id IS NULL AND NOT i.withdrawn
              AND NOT EXISTS (SELECT 1 FROM shop_reservations r
                              WHERE r.inventory_id=i.id AND r.expires_at>now())"""), {'pid': pid})
    assert available == 0
    second = login_customer(client, two)
    post(client, 'payment', {'amount': 2000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, second['csrf'])
    post(client, f'shop/cart/{pid}', {'quantity': 1}, second['csrf'])
    post(client, 'shop/cart-quote', {}, second['csrf'], 409)
    assert post(client, f'shop/products/{pid}/checkout', {
        'request_id': str(uuid4()), 'quote_hash': checkout_quote(client, pid)['quote_hash'],
    }, second['csrf'], 409) == {'error': 'สินค้าหมด'}
    assert client.get('/api/v1/wallet').json()['balance'] == 2000
    first = login_customer(client, one)
    bought = post(client, 'shop/cart-checkout', first_body, first['csrf'])
    assert post(client, 'shop/cart-checkout', first_body, first['csrf']) == bought
    assert client.get('/api/v1/wallet').json()['balance'] == 1000
    assert client.get('/api/v1/shop/cart').json()['reservation_expires'] is None


def test_expired_hold_is_released_by_worker_and_cart_change_releases_hold(client):
    one = create_customer(client)
    two = create_customer(client)
    owner = admin_login(client)
    pid, _ = product_fixture(client, owner, price=1000)
    post(client, f'shop/staff/products/{pid}/stock', {'codes': ['SYNTH-' + uuid4().hex]}, owner['csrf'])
    first = login_customer(client, one)
    body = cart(client, first, pid)
    post(client, 'shop/cart-reserve', {**body, 'expected_total': 1001}, first['csrf'], 409)
    post(client, 'shop/cart-reserve', body, first['csrf'])
    post(client, f'shop/cart/{pid}', {'quantity': 0}, first['csrf'])
    assert client.get('/api/v1/shop/cart').json()['reservation_expires'] is None
    body = cart(client, first, pid)
    post(client, 'shop/cart-reserve', body, first['csrf'])
    # Simulate the expiry boundary only in this isolated rehearsal, never alter purchase/ledger records.
    with app.state.engine.begin() as db:
        db.execute(text("UPDATE shop_reservations SET expires_at=now()-interval '1 second' WHERE user_id=:uid"), {'uid': one['id']})
    expire_reservations()
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM shop_reservations WHERE user_id=:uid'), {'uid': one['id']}) == 0
    second = login_customer(client, two)
    new_body = cart(client, second, pid)
    assert post(client, 'shop/cart-reserve', new_body, second['csrf'])['reserved'] == 1


def test_stale_quote_cannot_buy_inventory_reserved_after_expiry(client):
    original = create_customer(client)
    next_buyer = create_customer(client)
    owner = admin_login(client)
    pid, _ = product_fixture(client, owner, price=1000)
    post(client, f'shop/staff/products/{pid}/stock', {'codes': ['SYNTH-' + uuid4().hex]}, owner['csrf'])

    first = login_customer(client, original)
    post(client, 'payment', {'amount': 2000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, first['csrf'])
    stale = cart(client, first, pid)
    assert post(client, 'shop/cart-reserve', stale, first['csrf'])['reserved'] == 1

    with app.state.engine.begin() as db:
        db.execute(text("UPDATE shop_reservations SET expires_at=now()-interval '1 second' WHERE user_id=:uid"),
                   {'uid': original['id']})

    second = login_customer(client, next_buyer)
    post(client, 'payment', {'amount': 2000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, second['csrf'])
    current = cart(client, second, pid)
    assert post(client, 'shop/cart-reserve', current, second['csrf'])['reserved'] == 1

    first = login_customer(client, original)
    before = client.get('/api/v1/wallet').json()
    post(client, 'shop/cart-checkout', stale, first['csrf'], 409)
    assert client.get('/api/v1/wallet').json() == before
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM shop_orders WHERE user_id=:uid AND product_id=:pid'),
                         {'uid': original['id'], 'pid': pid}) == 0

    second = login_customer(client, next_buyer)
    confirmed = post(client, 'shop/cart-checkout', current, second['csrf'])
    assert confirmed['total'] == 1000
    assert post(client, 'shop/cart-checkout', current, second['csrf']) == confirmed
    assert client.get('/api/v1/wallet').json()['balance'] == 1000
