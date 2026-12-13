"""Classifieds and outbound offers must never use the first-party purchase flow."""
from uuid import uuid4

import pytest
from sqlalchemy import text
from test_commerce_runtime import checkout_quote, fixture, post
from test_financial_closure import wallet

from app.api.v1 import affiliate, game_accounts
from app.main import app


@pytest.mark.parametrize('router', [game_accounts.router, affiliate.router], ids=['classifieds', 'affiliate'])
def test_public_market_routes_are_read_only(router):
    public = [route for route in router.routes if '/staff/' not in route.path]
    assert public
    for route in public:
        assert route.methods <= {'GET', 'HEAD'}, route.path


def _commerce_state(client, user_id):
    with app.state.engine.connect() as db:
        counts = db.execute(text("""
            SELECT (SELECT count(*) FROM orders WHERE user_id=:uid) AS social_orders,
                   (SELECT count(*) FROM game_orders WHERE user_id=:uid) AS game_orders,
                   (SELECT count(*) FROM shop_orders WHERE user_id=:uid) AS shop_orders,
                   (SELECT count(*) FROM shop_checkouts WHERE user_id=:uid) AS checkouts,
                   (SELECT count(*) FROM shop_reservations WHERE user_id=:uid) AS stock_holds,
                   (SELECT count(*) FROM financial_wallet_reservations WHERE user_id=:uid) AS wallet_holds
        """), {'uid': user_id}).mappings().one()
    return wallet(client), client.get('/api/v1/shop/cart').json(), dict(counts)


@pytest.mark.parametrize('catalog,query,collection,id_field', [
    ('market/game-accounts/listings', '', 'items', 'listing_id'),
    ('affiliate/offers', '?type=gear', 'offers', 'offer_id'),
    ('affiliate/offers', '?type=membership', 'offers', 'offer_id'),
], ids=['game-accounts', 'gear', 'membership'])
def test_contact_only_markets_cannot_charge_customer(client, catalog, query, collection, id_field):
    # A funded customer, stocked product and valid quotes make accidental dispatch observable.
    customer, _, pid, _ = fixture(client)
    token = customer['csrf']
    post(client, f'shop/cart/{pid}', {'quantity': 1}, token)
    cart = post(client, 'shop/cart-quote', {}, token)
    single = checkout_quote(client, pid)
    before = _commerce_state(client, customer['id'])
    assert before[0]['balance'] >= max(cart['total'], single['price'])

    response = client.get(f'/api/v1/{catalog}{query}')
    assert response.status_code == 200
    assert isinstance(response.json()[collection], list)

    # Simulate an external listing or offer ID colliding with a real shop product ID.
    external = {id_field: pid}
    post(client, f'{catalog}/{pid}/checkout{query}', {**external, 'request_id': str(uuid4())}, token, 404)
    post(client, 'order', {**external, 'quantity': 1, 'target': 'https://example.invalid/test',
                           'request_id': str(uuid4())}, token, 400)
    post(client, 'game-order', {**external, 'uid': 'synthetic', 'reference': uuid4().hex,
                                'expected_total': cart['total']}, token, 400)

    # Each shop request would otherwise be valid. Reject the foreign ID instead of ignoring it.
    post(client, f'shop/cart/{pid}', {**external, 'quantity': 2}, token, 422)
    post(client, f'shop/products/{pid}/checkout', {
        **external, 'request_id': str(uuid4()), 'quote_hash': single['quote_hash'],
    }, token, 422)
    confirm = {**external, 'quote_hash': cart['quote_hash'], 'expected_total': cart['total']}
    post(client, 'shop/cart-reserve', {**confirm, 'request_id': str(uuid4()), 'reserve_wallet': True}, token, 422)
    post(client, 'shop/cart-checkout', {**confirm, 'request_id': str(uuid4())}, token, 422)

    # The legacy order alias must reject foreign IDs even on a funded, quoted TEST order.
    service_order = {'service_id': 101, 'quantity': 1}
    service_quote = post(client, 'quote', service_order, token)
    assert before[0]['balance'] >= service_quote['total']
    headers = {'X-CSRF-Token': token}
    for order in ({'quantity': 1}, {**service_order, 'expected_total': service_quote['total']}):
        response = client.post('/api/order', json={
            **order, **external, 'target': 'https://example.invalid/test', 'request_id': str(uuid4()),
        }, headers=headers)
        assert response.status_code == 400, response.status_code

    # Native market and shop checkouts have no legacy-prefix entry points.
    legacy_checkouts = (
        (f'/api/{catalog}/{pid}/checkout{query}', {}),
        (f'/api/shop/products/{pid}/checkout', {'quote_hash': single['quote_hash']}),
    )
    for path, checkout in legacy_checkouts:
        response = client.post(path, json={**checkout, **external, 'request_id': str(uuid4())}, headers=headers)
        assert response.status_code == 404, (path, response.status_code)

    assert _commerce_state(client, customer['id']) == before
