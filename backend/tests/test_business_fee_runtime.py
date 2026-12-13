"""PostgreSQL checkout-fee round trip through receipt, wallet, ledger and refund."""
from decimal import Decimal
from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import fixture, post
from test_marketplace_runtime import admin_login, login_customer

from app.main import app


def test_confirmed_checkout_fee_is_conserved_through_refunds(isolated_catalog_client):
    client = isolated_catalog_client
    buyer, _, product_id, _ = fixture(client)

    owner = admin_login(client)
    path = '/api/v1/admin-center/business-settings'
    initial_response = client.get(path)
    assert initial_response.status_code == 200, initial_response.text
    initial = initial_response.json()
    fee_bps = 137 if initial['settings']['checkout_fee_bps'] != 137 else 251
    settings = {**initial['settings'], 'checkout_fee_bps': fee_bps}
    preview = post(client, 'admin-center/business-settings/preview', {
        'expected_revision': initial['revision'], 'settings': settings,
    }, owner['csrf'])
    applied = post(client, 'admin-center/business-settings', {
        'preview_id': preview['preview_id'], 'confirm': True,
    }, owner['csrf'])
    assert applied['revision'] == initial['revision'] + 1
    assert applied['settings']['checkout_fee_bps'] == fee_bps
    with app.state.engine.connect() as db:
        audit = db.execute(text("""SELECT actor_id,action,previous_settings->>'checkout_fee_bps' AS old_fee,
            next_settings->>'checkout_fee_bps' AS new_fee FROM business_settings_audit WHERE revision=:revision"""),
                           {'revision': applied['revision']}).one()
        assert (audit.actor_id, audit.action, int(audit.old_fee), int(audit.new_fee)) == (
            owner['id'], 'update', initial['settings']['checkout_fee_bps'], fee_bps)

    buyer = login_customer(client, buyer)
    token = buyer['csrf']
    post(client, f'shop/cart/{product_id}', {'quantity': 2}, token)
    quote = post(client, 'shop/cart-quote', {}, token)
    expected_fee = ((quote['subtotal'] - quote['discount']) * fee_bps + 9999) // 10000
    assert quote['fee'] == expected_fee > 0
    assert quote['subtotal'] - quote['discount'] + quote['fee'] == quote['total']

    checkout_body = {'quote_hash': quote['quote_hash'], 'expected_total': quote['total'], 'request_id': str(uuid4())}
    receipt = post(client, 'shop/cart-checkout', checkout_body, token)
    assert receipt['total'] == quote['total']
    assert post(client, 'shop/cart-checkout', checkout_body, token) == receipt
    orders = client.get('/api/v1/shop/orders').json()['orders']
    assert len(orders) == 2 and sum(row['total'] for row in orders) == quote['total']

    params = {'uid': buyer['id'], 'checkout': receipt['id']}
    with app.state.engine.connect() as db:
        stored = db.execute(text("""SELECT subtotal,discount,fee,total FROM shop_checkouts
            WHERE id=:checkout AND user_id=:uid"""), params).one()
        assert tuple(stored) == (quote['subtotal'], quote['discount'], expected_fee, quote['total'])
        assert db.scalar(text("""SELECT sum(amount) FROM ledger
            WHERE user_id=:uid AND kind='shop_order' AND reference IN (
                SELECT 'shop:'||id FROM shop_orders WHERE checkout_id=:checkout)"""), params) == -quote['total']
        assert db.scalar(text('SELECT balance FROM users WHERE id=:uid'), {'uid': buyer['id']}) == 10000 - quote['total']
        sales = db.execute(text("""SELECT count(*) AS entries,sum(amount) AS total_amount,
            min(debit_account) AS debit_account,min(credit_account) AS credit_account
            FROM financial_journal WHERE user_id=:uid AND source_table='ledger' AND kind='shop_order'
              AND reference IN (SELECT 'shop:'||id FROM shop_orders WHERE checkout_id=:checkout)"""), params).one()
        assert (sales.entries, sales.total_amount, sales.debit_account, sales.credit_account) == (
            2, Decimal(quote['total']) / 100, 'wallet_liability', 'test_sales')
        costs = db.scalar(text("""SELECT sum(amount) FROM financial_journal
            WHERE user_id=:uid AND source_table='shop_orders' AND kind='delivered_cost'
              AND reference IN (SELECT 'shop:'||id FROM shop_orders WHERE checkout_id=:checkout)"""), params)
        assert costs == 4  # two synthetic code costs at 200 satang each

    owner = admin_login(client)
    for order in orders:
        result = post(client, f"shop/staff/orders/{order['id']}/refund",
                      {'reason': 'Synthetic fee round-trip refund'}, owner['csrf'])
        assert result == {'refunded': True, 'amount': order['total']}

    with app.state.engine.connect() as db:
        assert db.scalar(text("""SELECT sum(amount) FROM ledger
            WHERE user_id=:uid AND kind='shop_refund' AND reference LIKE 'shop-refund:%'"""), {'uid': buyer['id']}) == quote['total']
        assert db.scalar(text("""SELECT sum(amount) FROM shop_refunds WHERE order_id IN
            (SELECT id FROM shop_orders WHERE checkout_id=:checkout)"""), params) == quote['total']
        refunds = db.execute(text("""SELECT count(*) AS entries,sum(amount) AS total_amount,
            min(debit_account) AS debit_account,min(credit_account) AS credit_account
            FROM financial_journal WHERE user_id=:uid AND source_table='ledger' AND kind='shop_refund'
              AND reference LIKE 'shop-refund:%'"""), {'uid': buyer['id']}).one()
        assert (refunds.entries, refunds.total_amount, refunds.debit_account, refunds.credit_account) == (
            2, Decimal(quote['total']) / 100, 'test_sales_returns', 'wallet_liability')
        assert db.scalar(text('SELECT count(*) FROM shop_orders WHERE checkout_id=:checkout AND state=\'refunded\''), params) == 2
        assert db.scalar(text('SELECT balance FROM users WHERE id=:uid'), {'uid': buyer['id']}) == 10000
        assert db.execute(text('SELECT issue FROM financial_differences WHERE user_id=:uid'), params).all() == []
