"""Financial invariants on the isolated PostgreSQL rehearsal."""
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, date, datetime, timedelta, timezone
from decimal import Decimal
from uuid import uuid4

import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError, IntegrityError
from test_commerce_runtime import checkout_quote, fixture, post
from test_financial_closure import fund, wallet
from test_game_financial_closure import game
from test_marketplace_runtime import admin_login, login_customer, product_fixture
from test_postgres_runtime import create_customer

import game_topup
import server
from app.database.legacy_contract import DomainConnection
from app.main import app
from app.workers.celery_app import expire_reservations


def test_finance_report_is_read_only_and_uses_bangkok_periods(client):
    customer = create_customer(client)
    assert client.get('/api/v1/finance/report').status_code == 403
    reference = str(uuid4())
    post(client, 'payment', {'amount': 1234, 'channel': 'demo-wallet', 'request_id': reference}, customer['csrf'])
    admin_login(client)
    for period in ('day', 'week', 'month', 'year'):
        response = client.get('/api/v1/finance/report', params={'period': period})
        assert response.status_code == 200, response.text
        report = response.json()
        assert report['timezone'] == 'Asia/Bangkok'
        assert report['ledger_differences'] == 0
        row = next(j for j in report['journal'] if j['reference'] == reference)
        assert (row['book'], row['amount'], row['credit_account']) == ('test_wallet', '12.34', 'wallet_liability')
    reference_row = next(j for j in report['journal'] if j['reference'] == reference)
    selected_day = datetime.fromisoformat(reference_row['occurred_at'].replace('Z', '+00:00')) \
        .astimezone(timezone(timedelta(hours=7))).date().isoformat()
    daily = client.get('/api/v1/finance/report', params={'period': 'day', 'as_of': selected_day})
    assert daily.status_code == 200, daily.text
    custom = client.get('/api/v1/finance/report', params={
        'period': 'custom', 'start_date': selected_day, 'end_date': selected_day,
    })
    assert custom.status_code == 200, custom.text
    assert custom.json()['period'] == 'custom'
    assert (custom.json()['first_day'], custom.json()['next_day']) == (
        selected_day, (date.fromisoformat(selected_day) + timedelta(days=1)).isoformat(),
    )
    for key in ('test_sales', 'test_refunds', 'test_revenue', 'journal_count'):
        assert custom.json()[key] == daily.json()[key]
    assert next(j for j in custom.json()['journal'] if j['reference'] == reference)['amount'] == '12.34'
    end = client.get('/api/v1/finance/report', params={'as_of': '2000-02-14', 'period': 'month'}).json()
    assert (end['first_day'], end['next_day'], end['journal_count'], end['journal']) == (
        '2000-02-01', '2000-03-01', 0, [],
    )
    for period, selected_day, first_day, next_day in (
        ('week', '2026-01-01', '2025-12-29', '2026-01-05'),
        ('year', '2024-02-29', '2024-01-01', '2025-01-01'),
    ):
        response = client.get('/api/v1/finance/report', params={'period': period, 'as_of': selected_day})
        assert response.status_code == 200, response.text
        report = response.json()
        assert (report['first_day'], report['next_day']) == (first_day, next_day)
    assert client.get('/api/v1/finance/report?period=quarter').status_code == 422
    assert client.get('/api/v1/finance/report?offset=-1').status_code == 422
    with app.state.engine.begin() as db:
        for statement in (
            'UPDATE financial_journal SET reference=reference',
            'DELETE FROM ledger WHERE false',
            "SELECT financial_record_payment('blocked','attempt',1,now())",
        ):
            with pytest.raises(DBAPIError, match='permission denied'), db.begin_nested():
                db.execute(text(statement))


def test_checkout_partial_failure_rolls_back_reservation_stock_wallet_and_journal(client):
    user, _, product, _ = fixture(client)
    token = user['csrf']
    uid = user['id']
    post(client, f'shop/cart/{product}', {'quantity': 2}, token)
    quote = post(client, 'shop/cart-quote', {}, token)
    body = {'quote_hash': quote['quote_hash'], 'expected_total': quote['total'], 'request_id': str(uuid4())}
    reservation = {**body, 'reserve_wallet': True}
    assert post(client, 'shop/cart-reserve', reservation, token)['reserved'] == 2
    assert post(client, 'shop/cart-reserve', reservation, token)['reserved'] == 2
    with app.state.engine.begin() as db:
        inv = db.execute(text("""SELECT id,ciphertext FROM shop_inventory WHERE product_id=:pid
            ORDER BY id OFFSET 1 LIMIT 1"""), {'pid': product}).one()
        db.execute(text("UPDATE shop_inventory SET ciphertext=:bad WHERE id=:id"), {'id': inv.id, 'bad': b'invalid'})
    post(client, 'shop/cart-checkout', body, token, 500)
    with app.state.engine.begin() as db:
        assert db.scalar(text('SELECT balance FROM users WHERE id=:uid'), {'uid': uid}) == 10000 - quote['total']
        assert db.scalar(text('SELECT count(*) FROM shop_checkouts WHERE user_id=:uid'), {'uid': uid}) == 0
        assert db.scalar(text('SELECT count(*) FROM shop_orders WHERE user_id=:uid'), {'uid': uid}) == 0
        assert db.scalar(text('SELECT count(*) FROM shop_reservations WHERE user_id=:uid'), {'uid': uid}) == 2
        assert db.scalar(text('SELECT count(*) FROM financial_journal WHERE user_id=:uid'), {'uid': uid}) == 2
        assert db.scalar(text('SELECT resolution FROM financial_wallet_reservations WHERE user_id=:uid'),
                         {'uid': uid}) is None
        assert db.scalar(text("SELECT count(*) FROM market_outbox WHERE kind='ORDER_COMPLETED' AND user_id=:uid"),
                         {'uid': uid}) == 0
        assert db.scalar(text('SELECT count(*) FROM financial_differences')) == 0
        db.execute(text("UPDATE shop_inventory SET ciphertext=:original WHERE id=:id"),
                   {'id': inv.id, 'original': inv.ciphertext})
    receipt = post(client, 'shop/cart-checkout', body, token)
    assert post(client, 'shop/cart-checkout', body, token) == receipt
    order_id = client.get('/api/v1/shop/orders').json()['orders'][0]['id']
    owner = admin_login(client)
    with ThreadPoolExecutor(max_workers=2) as pool:
        refunds = [pool.submit(post, client, f'shop/staff/orders/{order_id}/refund',
                               {'reason': 'Synthetic warranty refund'}, owner['csrf']) for _ in range(2)]
        assert refunds[0].result() == refunds[1].result()
    with app.state.engine.connect() as db:
        assert db.scalar(text("SELECT count(*) FROM financial_stock_events WHERE event='capture' AND user_id=:uid"),
                         {'uid': uid}) == 2
        assert db.scalar(text("SELECT count(*) FROM financial_journal WHERE kind='shop_refund' AND user_id=:uid"),
                         {'uid': uid}) == 1
        assert db.scalar(text('SELECT resolution FROM financial_wallet_reservations WHERE user_id=:uid'),
                         {'uid': uid}) == 'capture'
        assert db.scalar(text("SELECT sum(amount) FROM financial_journal WHERE book='inventory_cost' AND user_id=:uid"),
                         {'uid': uid}) == Decimal('4.00')
        assert db.scalar(text('SELECT count(*) FROM financial_differences')) == 0


def test_actual_payment_idempotency_partial_refunds_and_immutable_history(client, rehearsal_migration_engine):
    engine = rehearsal_migration_engine
    merchant = 'synthetic-' + uuid4().hex
    params = {'merchant': merchant, 'reference': 'payment-1', 'amount': Decimal('10.01'), 'at': datetime.now(UTC)}
    payment = text('SELECT financial_record_payment(:merchant,:reference,:amount,:at)')
    refund = text("SELECT financial_record_refund(:merchant,:reference,'payment-1',:amount,:at)")
    try:
        with engine.begin() as db:
            assert db.scalar(payment, params)
            assert not db.scalar(payment, params)
            with pytest.raises(IntegrityError, match='different facts'), db.begin_nested():
                db.scalar(payment, {**params, 'amount': Decimal('10.02')})
            with pytest.raises(IntegrityError), db.begin_nested():
                db.scalar(payment, {**params, 'reference': 'fractional-cent', 'amount': Decimal('1.001')})

        def attempt(reference):
            try:
                with engine.begin() as db:
                    return db.scalar(refund, {**params, 'reference': reference, 'amount': Decimal('7.50')})
            except IntegrityError as exc:
                assert exc.orig.sqlstate == '23514'
                return False

        with ThreadPoolExecutor(max_workers=2) as pool:
            results = dict(zip(('a', 'b'), pool.map(attempt, ('a', 'b')), strict=True))
        assert sorted(results.values()) == [False, True]
        winner = next(key for key, result in results.items() if result)
        with engine.begin() as db:
            assert not db.scalar(refund, {**params, 'reference': winner, 'amount': Decimal('7.50')})
            assert db.scalar(refund, {**params, 'reference': 'remainder', 'amount': Decimal('2.51')})
            assert db.scalar(text('SELECT amount FROM financial_actual_remaining WHERE merchant=:merchant'), params) == 0
            assert db.scalar(text("SELECT count(*) FROM financial_actual_refunds WHERE merchant=:merchant"), params) == 2
            assert db.scalar(text('SELECT count(*) FROM financial_differences')) == 0
            with pytest.raises(IntegrityError, match='append-only'), db.begin_nested():
                db.execute(text("UPDATE financial_journal SET reference='changed' WHERE book='actual_payment'"))
    finally:
        engine.dispose()


def test_single_checkout_rejects_missing_stock_and_reused_reference(client):
    customer, _, product, _ = fixture(client)
    owner = admin_login(client)
    no_stock, _ = product_fixture(client, owner)
    user = login_customer(client, customer)
    token = user['csrf']
    body = {'request_id': str(uuid4())}
    post(client, 'shop/products/999999999/checkout', body, token, 404)
    no_stock_body = {**body, 'quote_hash': checkout_quote(client, no_stock)['quote_hash']}
    assert post(client, f'shop/products/{no_stock}/checkout', no_stock_body, token, 409) == {'error': 'สินค้าหมด'}
    first = post(client, f'shop/products/{product}/checkout', {
        **body, 'quote_hash': checkout_quote(client, product)['quote_hash'],
    }, token)
    assert post(client, f'shop/products/{product}/checkout', body, token) == first
    assert post(client, f'shop/products/{no_stock}/checkout', no_stock_body, token, 409) == {
        'error': 'หมายเลขคำขอถูกใช้กับรายการอื่นแล้ว',
    }
    with app.state.engine.connect() as db:
        assert db.scalar(text("SELECT count(*) FROM financial_journal WHERE kind='shop_order' AND user_id=:id"),
                         {'id': user['id']}) == 1
        assert db.scalar(text('SELECT balance FROM users WHERE id=:id'), {'id': user['id']}) == 8999


def test_oversized_stored_cart_and_disabled_reservation_never_post(client, monkeypatch):
    customer, _, product, _ = fixture(client)
    owner = admin_login(client)
    other, _ = product_fixture(client, owner)
    user = login_customer(client, customer)
    token = user['csrf']
    post(client, f'shop/cart/{product}', {'quantity': 1}, token)
    quote = post(client, 'shop/cart-quote', {}, token)
    monkeypatch.setenv('SOCIALONE_DEMO', '0')
    body = {'quote_hash': quote['quote_hash'], 'expected_total': quote['total'], 'request_id': str(uuid4())}
    post(client, 'shop/cart-reserve', body, token, 403)
    with app.state.engine.begin() as db:
        db.execute(text('INSERT INTO shop_cart VALUES(:uid,:pid,20)'), {'uid': user['id'], 'pid': other})
    post(client, 'shop/cart-quote', {}, token, 409)
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM financial_stock_events WHERE user_id=:id'), {'id': user['id']}) == 0
        assert db.scalar(text('SELECT balance FROM users WHERE id=:id'), {'id': user['id']}) == 10000


def test_financial_reservation_releases_on_cart_change_and_expiry(client, rehearsal_migration_engine):
    customer, _, product, _ = fixture(client)
    uid, token = customer['id'], customer['csrf']

    def reserve():
        post(client, f'shop/cart/{product}', {'quantity': 1}, token)
        quote = post(client, 'shop/cart-quote', {}, token)
        post(client, 'shop/cart-reserve', {'quote_hash': quote['quote_hash'], 'expected_total': quote['total'],
             'request_id': str(uuid4()), 'reserve_wallet': True}, token)
        assert client.get('/api/v1/wallet').json()['balance'] == 8999

    reserve()
    post(client, f'shop/cart/{product}', {'quantity': 0}, token)
    assert client.get('/api/v1/wallet').json()['balance'] == 10000
    reserve()
    engine = rehearsal_migration_engine
    try:
        with engine.begin() as db:
            db.execute(text("""UPDATE financial_wallet_reservations SET created_at=now()-interval '6 minutes',
                expires_at=now()-interval '1 minute' WHERE user_id=:uid AND resolved_at IS NULL"""), {'uid': uid})
            db.execute(text("""UPDATE shop_reservations SET expires_at=now()-interval '1 minute'
                WHERE user_id=:uid"""), {'uid': uid})
    finally:
        engine.dispose()
    expire_reservations()
    expire_reservations()
    assert client.get('/api/v1/wallet').json()['balance'] == 10000
    with app.state.engine.connect() as db:
        assert db.scalars(text('''SELECT resolution FROM financial_wallet_reservations
            WHERE user_id=:uid ORDER BY resolved_at'''), {'uid': uid}).all() == ['release', 'expire']
        assert db.scalar(text("SELECT count(*) FROM financial_journal WHERE user_id=:uid AND kind='test_reserve_release'"),
                         {'uid': uid}) == 2
        assert db.scalar(text('SELECT count(*) FROM financial_differences')) == 0


def test_provider_cost_and_confirmed_refund_stay_outside_test_wallet(client):
    owner = admin_login(client)
    package = game(client, owner, live=True)
    reference = str(uuid4().int % 10**15 + 1)
    with app.state.engine.begin() as db:
        domain = DomainConnection(db)
        item = game_topup.offer(domain, package, server)
        receipt = {'id': reference, 'status': 'paid', 'provider_status': 'paid',
                   'price': '1.00001', 'refunded': False, 'uid': 'fixture-player',
                   'product_code': item['code'], 'package_id': item['external_id']}
        order = game_topup.record_observation(domain, owner, {}, receipt, server)
        game_topup.record_observation(domain, owner, {}, receipt, server)
        canceled = {**receipt, 'status': 'canceled', 'provider_status': 'canceled'}
        game_topup.record_observation(domain, owner, {}, canceled, server)
        params = {'ref': f'24term:{reference}', 'id': order['id']}
        assert db.scalar(text("""SELECT 1 FROM financial_review_items
            WHERE reference=:ref AND issue='provider_refund_unconfirmed'"""), params) == 1
        assert db.scalar(text("""SELECT 1 FROM financial_review_items
            WHERE reference=:ref AND issue='provider_cost_changed'"""), params) == 1
        for _ in range(2):
            game_topup.record_observation(domain, owner, {}, {**canceled, 'refunded': True}, server)
        rows = db.execute(text("""SELECT book,kind,amount,debit_account,credit_account FROM financial_journal
            WHERE reference=:ref ORDER BY kind"""), params).all()
        assert rows == [
            ('actual_provider_cost', 'debit', Decimal('1.00001'), 'provider_expense', 'provider_funds'),
            ('actual_provider_cost', 'refund', Decimal('1.00001'), 'provider_funds', 'provider_expense'),
        ]
        assert db.scalar(text("""SELECT count(*) FROM financial_review_items
            WHERE reference=:ref AND issue='provider_refund_unconfirmed'"""), params) == 0
        assert db.scalar(text('SELECT count(*) FROM financial_differences')) == 0


def test_successful_mock_game_records_revenue_and_estimated_cost_once(client):
    customer = create_customer(client)
    owner = admin_login(client)
    package = game(client, owner)
    user = login_customer(client, customer)
    fund(client, user)
    order = post(client, 'game-order', {'package_id': package, 'uid': 'fixture-player',
                 'expected_total': 200, 'reference': uuid4().hex}, user['csrf'])
    assert wallet(client)['balance'] == 9800
    owner = admin_login(client)
    body = {'id': order['id'], 'status': 'success'}
    post(client, 'admin/game-finalize', body, owner['csrf'])
    post(client, 'admin/game-finalize', body, owner['csrf'])
    with app.state.engine.connect() as db:
        totals = game_topup.finance_totals(DomainConnection(db))
        assert totals['demo_revenue'] >= 200
        assert db.scalar(text("""SELECT count(*) FROM game_order_events
            WHERE order_id=:id AND status='success'"""), order) == 1
        assert db.scalar(text("""SELECT amount FROM financial_journal
            WHERE reference=:ref AND kind='game_order'"""), {'ref': f"game:{order['id']}"}) == Decimal('2.00')
        assert db.scalar(text('SELECT count(*) FROM financial_differences')) == 0


def test_customer_cancellation_reconciles_one_refund_without_staff_receipt(client):
    user = create_customer(client)
    fund(client, user, amount=200000)
    oid = post(client, 'order', {'service_id': 101, 'quantity': 1,
               'target': 'https://example.test/cancel', 'request_id': uuid4().hex}, user['csrf'])['order']
    before = wallet(client)['balance']
    body = {'order_id': oid, 'action': 'cancel'}
    post(client, 'order-action', body, user['csrf'])
    post(client, 'order-action', body, user['csrf'])
    refunded = [row for row in wallet(client)['ledger'] if row['kind'] == 'refund']
    assert len(refunded) == 1 and wallet(client)['balance'] == before + refunded[0]['amount'] == 200000
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM refunded_orders WHERE order_id=:id'), {'id': oid}) == 0
        assert db.scalar(text('SELECT count(*) FROM financial_differences')) == 0
