"""Private cart terms need a server-keyed token and compatible stored receipts."""
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import text
from test_commerce_runtime import fixture, post
from test_promotion_pricing import CartFixture

from app.api.v1 import commerce
from app.checkout_quotes import private_quote_digest, quote_digest
from app.main import app


def test_private_cart_quote_depends_on_server_key_and_stays_stable(monkeypatch):
    db = CartFixture([(101, 20, 1), (149, 20, 1)])
    user = {'id': 1, 'membership': 'fixture'}
    monkeypatch.setenv('SOCIALONE_SHOP_KEY', 'SYNTHETIC-quote-contract-secret-A')
    first = commerce.cart_quote(db, user, 'SYNTHETIC')[0]
    assert commerce.cart_quote(db, user, 'SYNTHETIC')[0] == first
    monkeypatch.setenv('SOCIALONE_SHOP_KEY', 'SYNTHETIC-quote-contract-secret-B')
    other = commerce.cart_quote(db, user, 'SYNTHETIC')[0]
    assert other['quote_hash'] != first['quote_hash']
    assert {k:v for k,v in other.items() if k!='quote_hash'} == {k:v for k,v in first.items() if k!='quote_hash'}
    monkeypatch.setenv('SOCIALONE_SHOP_KEY', 'SYNTHETIC-quote-contract-secret-A')
    assert commerce.cart_quote(db, user, 'SYNTHETIC')[0] == first
    db.rows[0]['cost'] += 1
    changed = commerce.cart_quote(db, user, 'SYNTHETIC')[0]
    assert changed['total'] == first['total'] and changed['quote_hash'] != first['quote_hash']
    assert all('cost' not in item for item in changed['items'])


def test_new_private_cart_quote_requires_key(monkeypatch):
    monkeypatch.delenv('SOCIALONE_SHOP_KEY', raising=False)
    with pytest.raises(HTTPException) as error:
        commerce.cart_quote(CartFixture([(100, 20, 1)]), {'id':1,'membership':'fixture'}, '')
    assert error.value.status_code == 503


def test_private_digest_refuses_empty_key():
    with pytest.raises(ValueError, match='Private quote key is required'):
        private_quote_digest({'costs':[20]}, secret='')


def state(user_id):
    with app.state.engine.connect() as db:
        return dict(db.execute(text('''SELECT balance,
            (SELECT count(*) FROM ledger WHERE user_id=:uid) AS ledger,
            (SELECT count(*) FROM financial_journal WHERE user_id=:uid) AS journal,
            (SELECT count(*) FROM audit_log WHERE actor_id=:uid) AS audit,
            (SELECT count(*) FROM shop_orders WHERE user_id=:uid) AS orders,
            (SELECT count(*) FROM shop_reservations WHERE user_id=:uid) AS stock_holds,
            (SELECT count(*) FROM financial_wallet_reservations WHERE user_id=:uid AND resolved_at IS NULL) AS wallet_holds
            FROM users WHERE id=:uid'''), {'uid':user_id}).mappings().one())


def test_legacy_checkout_replay_precedes_missing_current_key(client, monkeypatch):
    buyer, _, pid, _ = fixture(client)
    token = buyer['csrf']
    post(client, f'shop/cart/{pid}', {'quantity':1}, token)
    # Simulate the previous deployed quote algorithm to create a real stored receipt.
    with monkeypatch.context() as old:
        old.setattr(commerce, 'private_quote_digest', lambda identity, *, secret: quote_digest(identity))
        quote = post(client, 'shop/cart-quote', {}, token)
        body = {'quote_hash':quote['quote_hash'],'expected_total':quote['total'],'request_id':str(uuid4())}
        receipt = post(client, 'shop/cart-checkout', body, token)
    post(client, f'shop/cart/{pid}', {'quantity':1}, token)
    before = state(buyer['id'])
    monkeypatch.delenv('SOCIALONE_SHOP_KEY')
    assert post(client, 'shop/cart-checkout', body, token) == receipt
    for path, payload in [('shop/cart-quote', {}), ('shop/cart-reserve', body),
                          ('shop/cart-checkout', {**body,'request_id':str(uuid4())})]:
        post(client, path, payload, token, 503)
    assert state(buyer['id']) == before


def test_previous_quote_wallet_hold_is_released_by_fresh_confirmation(client):
    buyer, _, pid, product = fixture(client)
    token = buyer['csrf']
    post(client, f'shop/cart/{pid}', {'quantity':1}, token)
    quote = post(client, 'shop/cart-quote', {}, token)
    legacy_hash = quote_digest({**{k:v for k,v in quote.items() if k!='quote_hash'}, 'costs':[product['cost']]})
    assert legacy_hash != quote['quote_hash']
    with app.state.engine.begin() as db:
        assert db.scalar(text("SELECT financial_reserve_wallet(:uid,:rid,:hash,:amount,now()+interval '5 minutes')"),
                         {'uid':buyer['id'],'rid':str(uuid4()),'hash':legacy_hash,'amount':quote['total']})
    assert client.get('/api/v1/shop/cart').json()['wallet_hold'] == {'amount':quote['total']}
    legacy = {'quote_hash':legacy_hash,'expected_total':quote['total'],'request_id':str(uuid4())}
    before = state(buyer['id'])
    post(client, 'shop/cart-checkout', legacy, token, 409)
    post(client, 'shop/cart-reserve', {**legacy,'reserve_wallet':True}, token, 409)
    assert state(buyer['id']) == before
    current = {**legacy,'quote_hash':quote['quote_hash'],'request_id':str(uuid4())}
    post(client, 'shop/cart-reserve', {**current,'reserve_wallet':True}, token)
    receipt = post(client, 'shop/cart-checkout', current, token)
    assert receipt['total'] == quote['total']
    assert post(client, 'shop/cart-checkout', current, token) == receipt
    after = state(buyer['id'])
    assert after['balance'] == 10000 - quote['total']
    assert after['wallet_holds'] == 0 and after['orders'] == 1
