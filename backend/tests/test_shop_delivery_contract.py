"""Keep disclosed synthetic inventory assigned after a Test Wallet refund."""
from uuid import uuid4

from test_commerce_runtime import checkout_quote, post
from test_marketplace_runtime import admin_login, login_customer, product_fixture
from test_postgres_runtime import create_customer


def test_refunded_disclosed_code_remains_private_and_unavailable(client):
    buyer = create_customer(client)
    post(client, 'payment', {'amount': 5000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, buyer['csrf'])
    owner = admin_login(client)
    product_id, _ = product_fixture(client, owner)
    stock_path = f'shop/staff/products/{product_id}/stock'
    code = 'SYNTH-' + uuid4().hex
    post(client, stock_path, {'codes': [code]}, owner['csrf'])

    buyer = login_customer(client, buyer)
    checkout_path = f'shop/products/{product_id}/checkout'
    quote = checkout_quote(client, product_id)
    receipt = post(client, checkout_path, {'request_id': str(uuid4()), 'quote_hash': quote['quote_hash']}, buyer['csrf'])
    order_id = receipt['id']
    delivery_path = f'/api/v1/shop/orders/{order_id}/delivery'
    delivery = client.get(delivery_path)
    assert delivery.status_code == 200
    assert delivery.headers['Cache-Control'] == 'no-store'
    assert delivery.json() == {'code': code}

    other = create_customer(client)
    assert client.get(delivery_path).status_code == 404
    post(client, 'payment', {'amount': 5000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, other['csrf'])

    owner = admin_login(client)
    rows_path = f'/api/v1/shop/staff/inventory/{product_id}'
    assigned, = client.get(rows_path).json()['inventory']
    assert assigned['order_id'] == order_id
    assert set(assigned) == {'id', 'order_id', 'withdrawn', 'created', 'reserved'}
    assert client.get(delivery_path).status_code == 403
    reason = {'reason': 'Synthetic refund after code reveal'}
    post(client, f'shop/staff/orders/{order_id}/refund', reason, owner['csrf'])
    post(client, f"shop/staff/inventory/{assigned['id']}/withdraw", {**reason, 'request_id': str(uuid4())}, owner['csrf'], 409)
    post(client, stock_path, {'codes': [code]}, owner['csrf'], 409)
    assert client.get(rows_path).json()['inventory'] == [assigned]

    login_customer(client, buyer)
    assert client.get(delivery_path).status_code == 404
    other = login_customer(client, other)
    current = checkout_quote(client, product_id)
    assert post(client, checkout_path, {'request_id': str(uuid4()), 'quote_hash': current['quote_hash']}, other['csrf'], 409) == {
        'error': 'สินค้าหมด',
    }
    assert client.get('/api/v1/wallet').json()['balance'] == 5000
