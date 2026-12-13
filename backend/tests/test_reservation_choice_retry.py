from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import fixture as cart_fixture
from test_commerce_runtime import post

from app.main import app


def test_cart_reservation_retry_binds_wallet_choice_and_releases_once(client):
    buyer, _, product_id, _ = cart_fixture(client)
    token = buyer['csrf']
    user_id = buyer['id']
    post(client, f'shop/cart/{product_id}', {'quantity': 1}, token)
    quote = post(client, 'shop/cart-quote', {}, token)
    reserve_request_id = str(uuid4())
    original = {
        'request_id': reserve_request_id,
        'quote_hash': quote['quote_hash'],
        'expected_total': quote['total'],
        'reserve_wallet': True,
    }

    first = post(client, 'shop/cart-reserve', original, token)
    # The first response is treated as lost; the client retries the exact request.
    assert post(client, 'shop/cart-reserve', original, token) == first

    def snapshot():
        with app.state.engine.connect() as db:
            return {
                'balance': db.scalar(text('SELECT balance FROM users WHERE id=:uid'), {'uid': user_id}),
                'wallet': db.execute(text('''SELECT request_id::text,quote_hash,amount,resolution
                    FROM financial_wallet_reservations WHERE user_id=:uid ORDER BY request_id'''),
                    {'uid': user_id}).all(),
                'ledger': db.execute(text('''SELECT kind,amount,reference FROM ledger
                    WHERE user_id=:uid AND kind IN ('test_reserve','test_reserve_release')
                    ORDER BY id'''), {'uid': user_id}).all(),
                'journal': db.execute(text('''SELECT kind,reference,amount FROM financial_journal
                    WHERE user_id=:uid AND kind IN ('test_reserve','test_reserve_release')
                    ORDER BY source_id'''), {'uid': user_id}).all(),
                'holds': db.execute(text('''SELECT inventory_id,quote_hash FROM shop_reservations
                    WHERE user_id=:uid ORDER BY inventory_id'''), {'uid': user_id}).all(),
                'stock_events': db.execute(text('''SELECT inventory_id,event,quote_hash
                    FROM financial_stock_events WHERE user_id=:uid AND quote_hash=:quote
                    ORDER BY id'''), {'uid': user_id, 'quote': quote['quote_hash']}).all(),
            }

    held = snapshot()
    assert held['balance'] == 10000 - quote['total']
    assert held['wallet'] == [(reserve_request_id, quote['quote_hash'], quote['total'], None)]
    assert held['ledger'] == [('test_reserve', -quote['total'], reserve_request_id)]
    assert len(held['journal']) == 1
    assert held['journal'][0].kind == 'test_reserve'
    assert len(held['holds']) == 1
    assert held['stock_events'] == [(held['holds'][0].inventory_id, 'reserve', quote['quote_hash'])]

    # An explicit choice to release credit uses a new request ID and is idempotent
    # at the financial-effect boundary even if its response is also retried.
    release_request_id = str(uuid4())
    release = {**original, 'request_id': release_request_id, 'reserve_wallet': False}
    post(client, 'shop/cart-reserve', release, token)
    released = snapshot()
    assert post(client, 'shop/cart-reserve', release, token)['reserved'] == 1
    assert snapshot() == released

    assert released['balance'] == 10000
    assert released['wallet'] == [(reserve_request_id, quote['quote_hash'], quote['total'], 'release')]
    assert released['ledger'] == [
        ('test_reserve', -quote['total'], reserve_request_id),
        ('test_reserve_release', quote['total'], reserve_request_id),
    ]
    assert [row.kind for row in released['journal']] == ['test_reserve', 'test_reserve_release']
    assert released['holds'] == held['holds']
    assert released['stock_events'] == held['stock_events']
