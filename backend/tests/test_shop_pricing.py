"""Fail closed on unprofitable offers without changing historical receipts."""
from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import checkout_quote, fixture, post

from app.main import app


def test_cost_above_retail_hides_offer_but_preserves_purchase_replay(client):
    buyer, _, product_id, _ = fixture(client)
    path = f'shop/products/{product_id}/checkout'
    attempt = {'request_id': str(uuid4()), 'quote_hash': checkout_quote(client, product_id)['quote_hash']}
    receipt = post(client, path, attempt, buyer['csrf'])
    balance = client.get('/api/v1/wallet').json()['balance']
    with app.state.engine.begin() as db:
        db.execute(text('UPDATE shop_products SET cost=price+1 WHERE id=:id'), {'id': product_id})
        original = dict(db.execute(text('SELECT total,cost FROM shop_orders WHERE id=:id'),
                                   {'id': receipt['id']}).mappings().one())
    assert not any(row['id'] == product_id for row in client.get('/api/v1/shop/products').json()['products'])
    assert client.get(f'/api/v1/shop/products/{product_id}/checkout-quote').status_code == 404
    post(client, path, {**attempt, 'request_id': str(uuid4())}, buyer['csrf'], 404)
    assert post(client, path, attempt, buyer['csrf']) == receipt
    assert client.get('/api/v1/wallet').json()['balance'] == balance
    with app.state.engine.connect() as db:
        assert dict(db.execute(text('SELECT total,cost FROM shop_orders WHERE id=:id'),
                               {'id': receipt['id']}).mappings().one()) == original
