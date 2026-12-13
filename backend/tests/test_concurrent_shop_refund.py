"""Verify concurrent Test Wallet refunds on the isolated PostgreSQL rehearsal."""
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from threading import Barrier
from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import checkout_quote, fixture, post
from test_marketplace_runtime import admin_login

from app.api.v1 import commerce
from app.main import app


def test_concurrent_shop_refund_posts_one_credit_and_audit(client, monkeypatch):
    buyer, _, product_id, _ = fixture(client)
    quote = checkout_quote(client, product_id)
    order = post(client, f'shop/products/{product_id}/checkout', {
        'request_id': str(uuid4()), 'quote_hash': quote['quote_hash'],
    }, buyer['csrf'])
    owner = admin_login(client)
    params = {'uid': buyer['id'], 'oid': order['id'], 'subject': str(order['id']),
              'reference': f"shop-refund:{order['id']}"}
    wallet_balance = text('SELECT balance FROM users WHERE id=:uid')
    order_state = text('SELECT state FROM shop_orders WHERE id=:oid AND user_id=:uid')
    with app.state.engine.connect() as db:
        balance_before = db.scalar(wallet_balance, params)
        assert balance_before == 10000 - order['total']
        assert db.scalar(order_state, params) == 'delivered'

    before_wallet_lock = Barrier(2)
    lock_user = commerce.lock_user

    def synchronized_lock(db, uid):
        # Both transactions reach the wallet lock before either transaction acquires it.
        assert uid == buyer['id']
        before_wallet_lock.wait(timeout=10)
        return lock_user(db, uid)

    path = f"shop/staff/orders/{order['id']}/refund"
    reasons = ('Synthetic refund from the first request', 'Synthetic refund from the second request')

    def attempt(reason):
        return post(client, path, {'reason': reason}, owner['csrf'])

    with monkeypatch.context() as patch, ThreadPoolExecutor(max_workers=2) as pool:
        patch.setattr(commerce, 'lock_user', synchronized_lock)
        refunds = list(pool.map(attempt, reasons))

    assert refunds == [{'refunded': True, 'amount': order['total']}] * 2

    with app.state.engine.connect() as db:
        assert db.scalar(wallet_balance, params) == balance_before + order['total']
        assert db.scalar(order_state, params) == 'refunded'
        refund = db.execute(text('SELECT actor_id, amount, reason FROM shop_refunds WHERE order_id=:oid'), params).one()
        assert (refund.actor_id, refund.amount) == (owner['id'], order['total'])
        assert refund.reason in reasons
        ledger = db.execute(text("""SELECT id, reference, amount FROM ledger
            WHERE user_id=:uid AND kind='shop_refund'"""), params).one()
        assert (ledger.reference, ledger.amount) == (params['reference'], order['total'])
        posting = db.execute(text("""SELECT book, source_table, source_id, currency, amount, debit_account, credit_account
            FROM financial_journal WHERE user_id=:uid AND reference=:reference AND kind='shop_refund'"""), params).one()
        assert posting == ('test_wallet', 'ledger', str(ledger.id), 'THB', Decimal(order['total']) / 100,
                           'test_sales_returns', 'wallet_liability')
        audit = db.execute(text("""SELECT actor_id FROM audit_log
            WHERE action='shop_refunded' AND subject=:subject"""), params).scalar_one()
        assert audit == owner['id']
        assert db.execute(text('SELECT issue FROM financial_differences WHERE user_id=:uid'), params).all() == []
