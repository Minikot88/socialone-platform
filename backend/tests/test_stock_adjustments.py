from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import checkout_quote, fixture, post
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

from app.main import app


def test_inventory_withdrawal_audit_projection_and_legacy_rows(client):
    _, _, pid, _ = fixture(client)
    admin = admin_login(client)
    path = f'/api/v1/shop/staff/inventory/{pid}'
    legacy_contract = client.get(path)
    assert legacy_contract.status_code == 200
    assert set(legacy_contract.json()['inventory'][0]) == {'id', 'order_id', 'withdrawn', 'created', 'reserved'}
    audit_path = path + '?include_withdrawal_audit=true'
    rows = client.get(audit_path).json()['inventory']
    legacy_id, audited_id = rows[0]['id'], rows[1]['id']
    with app.state.engine.begin() as db:
        db.execute(text('UPDATE shop_inventory SET withdrawn=true WHERE id=:id'), {'id': legacy_id})

    before = client.get(audit_path)
    assert before.status_code == 200
    legacy = next(row for row in before.json()['inventory'] if row['id'] == legacy_id)
    assert legacy['withdrawn'] is True
    assert (legacy['withdrawal_reason'], legacy['withdrawal_actor_id'], legacy['withdrawn_at']) == (None, None, None)

    reason = 'Synthetic QA withdrawal audit reason'
    post(client, f"shop/staff/inventory/{audited_id}/withdraw",
         {'request_id': str(uuid4()), 'reason': reason}, admin['csrf'])
    response = client.get(audit_path)
    assert response.status_code == 200
    audit = next(row for row in response.json()['inventory'] if row['id'] == audited_id)
    assert audit['withdrawn'] is True
    assert audit['withdrawal_reason'] == reason
    assert audit['withdrawal_actor_id'] == admin['id']
    assert audit['withdrawn_at']
    assert set(audit) == {
        'id', 'order_id', 'withdrawn', 'created', 'reserved',
        'withdrawal_reason', 'withdrawal_actor_id', 'withdrawn_at',
    }

    customer = create_customer(client)
    login_customer(client, customer)
    assert client.get(audit_path).status_code == 403
    client.cookies.clear()
    assert client.get(audit_path).status_code == 401


def test_withdrawn_inventory_cannot_be_sold_and_retry_is_idempotent(client):
    customer, _, pid, _ = fixture(client)
    admin = admin_login(client)
    inventory = client.get(f'/api/v1/shop/staff/inventory/{pid}').json()['inventory']
    body = {'request_id': str(uuid4()), 'reason': 'Invalid inventory removed during audit'}
    path = f"shop/staff/inventory/{inventory[0]['id']}/withdraw"
    first = post(client, path, body, admin['csrf'])
    assert post(client, path, body, admin['csrf']) == first
    post(client, f"shop/staff/inventory/{inventory[1]['id']}/withdraw", body, admin['csrf'], 409)
    staff_product = next(p for p in client.get('/api/v1/shop/staff/products').json()['products'] if p['id'] == pid)
    assert staff_product['stock'] == 2
    assert pid not in [p['id'] for p in client.get('/api/v1/shop/products').json()['products']]
    user = login_customer(client, customer)
    post(client, path, body, user['csrf'], 403)


def test_held_code_cannot_be_withdrawn(client):
    customer, _, pid, _ = fixture(client)
    user = login_customer(client, customer)
    post(client, f'shop/cart/{pid}', {'quantity': 3}, user['csrf'])
    quote = post(client, 'shop/cart-quote', {}, user['csrf'])
    post(client, 'shop/cart-reserve', {'request_id': str(uuid4()), 'expected_total': quote['total'], 'quote_hash': quote['quote_hash']}, user['csrf'])
    admin = admin_login(client)
    rows = client.get(f'/api/v1/shop/staff/inventory/{pid}').json()['inventory']
    post(client, f"shop/staff/inventory/{rows[0]['id']}/withdraw", {'request_id': str(uuid4()), 'reason': 'Cannot withdraw a customer reservation'}, admin['csrf'], 409)


def test_refund_keeps_delivered_cost_in_contribution_margin(client):
    customer, _, pid, _ = fixture(client)
    user = login_customer(client, customer)
    result = post(client, f'shop/products/{pid}/checkout', {
        'request_id': str(uuid4()), 'quote_hash': checkout_quote(client, pid)['quote_hash'],
    }, user['csrf'])
    admin = admin_login(client)
    before = client.get('/api/v1/shop/staff/sales').json()['totals']
    post(client, f"shop/staff/orders/{result['id']}/refund", {'reason': 'Warranty refund after code was delivered'}, admin['csrf'])
    after = client.get('/api/v1/shop/staff/sales').json()['totals']
    assert after['delivered_code_cost'] == before['delivered_code_cost']
    assert after['net_test_sales'] == before['net_test_sales'] - 1001
    assert after['estimated_test_margin'] == before['estimated_test_margin'] - 1001
