"""Offline financial race outcomes. SQL and provider boundaries use synthetic results.

The transaction assertions check exception propagation to the engine. PostgreSQL
rollback and reconciliation are exercised separately in test_financial_journal.
"""
from contextlib import nullcontext
from datetime import UTC, datetime
from types import SimpleNamespace
from unittest.mock import MagicMock, Mock
from uuid import UUID

import pytest
from fastapi import HTTPException
from sqlalchemy.engine import Connection

from app.api.v1 import commerce, deposits, shop
from app.api.v1.compatibility import RouteContext
from app.providers.payment_sandbox import PaymentVerificationError
from app.providers.payment_sandbox import TestPaymentProvider as PaymentProvider
from app.test_deposits import synchronize

REFERENCE = UUID(int=17)
WHEN = datetime(2026, 1, 2, tzinfo=UTC)
EVENT = 'evnt_test_fixture'
MERCHANT = 'account_test_fixture'


@pytest.fixture
def db():
    return Mock(spec=Connection)


def sql_params(db, prefix):
    return [call.args[1] for call in db.execute.call_args_list
            if str(call.args[0]).strip().startswith(prefix)]


def api_request(monkeypatch, db, *, finance=False):
    request = MagicMock(method='POST', headers={}, cookies={})
    request.app.state.engine.begin.return_value.__enter__.return_value = db
    actor = {'id': 12, 'role': 'admin' if finance else 'customer',
             'permissions': ['finance'] if finance else [], 'membership': 1}
    monkeypatch.setattr(RouteContext, 'session', Mock(return_value=actor))
    return request


@pytest.fixture
def deposit():
    return dict(reference=REFERENCE, merchant=MERCHANT, charge_id='chrg_test_fixture',
                method='shopeepay_jumpapp', user_id=12, amount=5000, currency='THB',
                status='pending', credited_at=None, paid_at=None, provider_refunded=0,
                created_at=WHEN, expires_at=None, payment_url=None,
                refund_requested_at=None, refund_confirmed_at=None)


@pytest.fixture
def charge():
    return dict(object='charge', id='chrg_test_fixture', livemode=False, amount=5000,
                currency='THB', status='successful', paid=True, refunded_amount=0,
                paid_at=WHEN.isoformat(), refundable=True,
                metadata={'socialone_reference': str(REFERENCE)},
                source=dict(object='source', id='src_test_fixture', livemode=False,
                            type='shopeepay_jumpapp', amount=5000, currency='THB'))


def offline_provider(monkeypatch, charge):
    config = SimpleNamespace(merchant=MERCHANT)
    gateway = Mock(spec=PaymentProvider)
    gateway.retrieve_charge.return_value = charge
    monkeypatch.setattr(deposits, 'require_settings', lambda: config)
    monkeypatch.setattr(deposits, 'provider', lambda config: nullcontext(gateway))
    return config, gateway


@pytest.mark.parametrize('existing', [REFERENCE, UUID(int=18)], ids=['duplicate', 'conflict'])
def test_event_already_committed_before_locked_read(db, deposit, charge, existing):
    db.execute.return_value.mappings.return_value.first.return_value = deposit
    db.scalar.return_value = existing
    if existing == REFERENCE:
        assert synchronize(db, REFERENCE, charge, MERCHANT, event_id=EVENT) == deposit
    else:
        with pytest.raises(PaymentVerificationError, match='Event reference mismatch'):
            synchronize(db, REFERENCE, charge, MERCHANT, event_id=EVENT)
    assert db.scalar.call_args.args[1] == {'merchant': MERCHANT, 'event': EVENT}
    assert all(str(call.args[0]).strip().startswith('SELECT') for call in db.execute.call_args_list)


def test_delayed_creation_response_cannot_reopen_settled_deposit(db, deposit, charge):
    deposit.update(status='paid', paid_at=WHEN, credited_at=WHEN)
    charge.update(status='pending', paid=False, paid_at=None,
                  authorize_uri='https://pay.omise.co/payments/pay2_test_example/authorize',
                  expires_at=WHEN.isoformat())
    db.execute.return_value.mappings.return_value.first.return_value = deposit
    synchronize(db, REFERENCE, charge, MERCHANT, from_create=True)
    update, = sql_params(db, 'UPDATE test_deposits')
    assert (update['status'], update['credited'], update['paid'], update['url']) == ('paid', WHEN, WHEN, None)
    assert not sql_params(db, 'UPDATE users')
    assert not sql_params(db, 'INSERT INTO ledger')


def test_unsuccessful_wallet_update_never_records_credit_or_receipt(db, deposit, charge):
    db.execute.return_value.mappings.return_value.first.return_value = deposit
    db.execute.return_value.rowcount = 0
    synchronize(db, REFERENCE, charge, MERCHANT)
    assert sql_params(db, 'UPDATE users') == [
        {'uid': 12, 'ref': str(REFERENCE), 'kind': 'test_deposit', 'amount': 5000}]
    assert not sql_params(db, 'INSERT INTO ledger')
    update, = sql_params(db, 'UPDATE test_deposits')
    assert (update['status'], update['paid'], update['credited']) == ('pending', WHEN, None)


def test_webhook_before_charge_binding_uses_verified_amount(monkeypatch, db, deposit, charge):
    config, gateway = offline_provider(monkeypatch, charge)
    request = api_request(monkeypatch, db)
    deposit.update(status='creating', charge_id=None)
    # No event or charge binding yet, but metadata identifies a known merchant deposit.
    db.scalar.side_effect = [None, None, 1, None]
    db.execute.return_value.mappings.return_value.first.return_value = deposit
    db.execute.return_value.rowcount = 1
    payload = {'metadata': charge['metadata'], 'amount': 900000}
    result = deposits.settle_event(request, config, EVENT, charge['id'], payload)
    assert result == {'accepted': True}
    gateway.retrieve_charge.assert_called_once_with(charge['id'])
    assert sql_params(db, 'INSERT INTO ledger') == [
        {'uid': 12, 'ref': str(REFERENCE), 'kind': 'test_deposit', 'amount': 5000}]
    update, = sql_params(db, 'UPDATE test_deposits')
    assert update['charge'] == charge['id'] and update['status'] == 'paid' and update['credited']
    assert sql_params(db, 'INSERT INTO test_deposit_events') == [
        {'merchant': MERCHANT, 'event': EVENT, 'ref': REFERENCE}]


def test_refund_hold_committed_during_provider_read_prevents_second_debit(monkeypatch, db, deposit, charge):
    _, gateway = offline_provider(monkeypatch, charge)
    request = api_request(monkeypatch, db, finance=True)
    deposit.update(status='paid', paid_at=WHEN, credited_at=WHEN)
    held = {**deposit, 'refund_requested_at': WHEN}
    db.execute.return_value.mappings.return_value.first.side_effect = [deposit, held, held]
    result = deposits.refund(request, REFERENCE, deposits.RefundDeposit(reason='Synthetic return'))
    assert result['refund_status'] == 'pending' and result['amount'] == 5000
    gateway.retrieve_charge.assert_called_once_with(charge['id'])
    gateway.refund_charge.assert_not_called()
    assert not sql_params(db, 'UPDATE users')
    assert not sql_params(db, 'INSERT INTO ledger')
    assert not sql_params(db, 'INSERT INTO test_deposit_refunds')


@pytest.fixture
def buyer(monkeypatch, db):
    # Module-local configuration only. Never read a configured shop key or mutate os.environ.
    config = SimpleNamespace(getenv={'SOCIALONE_SHOP_KEY': 'x' * 32}.get)
    default_settings = {
        'minimum_markup_bps': 0, 'checkout_fee_bps': 0, 'checkin_points': 1,
        'referral_points': 1, 'refund_window_hours': 72, 'notify_restock': True,
        'notify_new_products': True, 'notify_price_changes': True,
        'notify_promotions': True, 'notify_game_updates': True, 'affiliate_enabled': True,
    }
    def execute(statement, *_args, **_kwargs):
        sql = str(statement)
        if 'FROM business_settings' in sql:
            result = SimpleNamespace(settings=default_settings, revision=1)
            mappings = SimpleNamespace(one=lambda: {'settings': result.settings, 'revision': result.revision})
            return SimpleNamespace(mappings=lambda: mappings)
        if 'FROM market_merchandising' in sql:
            return SimpleNamespace(scalar_one=lambda: True)
        return db.execute.return_value
    db.execute.side_effect = execute
    monkeypatch.setattr(shop, 'os', config)
    for module in (shop, commerce):
        monkeypatch.setattr(module, 'fixture_mode', lambda: False)
        monkeypatch.setattr(module, 'test_wallet_writes_enabled', lambda: True)
    return api_request(monkeypatch, db)


@pytest.fixture
def product():
    return dict(product_id=7, id=7, name='Synthetic SKU', price=750, warranty='7 days',
                state='published', stock=2, quantity=2, cost=600,
                content_origin='admin', publication_verified=True)


def cart_confirmation(db, product):
    db.execute.return_value.mappings.return_value.all.return_value = [product]
    db.scalar.return_value = 0
    quote, _ = commerce.cart_quote(db, {'id': 12, 'membership': 1}, '')
    assert quote['total'] == 1500
    db.reset_mock()
    return dict(request_id=REFERENCE, quote_hash=quote['quote_hash'], expected_total=1500)


def assert_transaction_rejected(buyer, db, error, detail):
    assert error.value.status_code == 409 and error.value.detail == detail
    exit_call = buyer.app.state.engine.begin.return_value.__exit__.call_args
    assert exit_call.args[:2] == (HTTPException, error.value)
    assert not sql_params(db, 'INSERT INTO audit_log')
    assert not sql_params(db, 'DELETE FROM shop_cart')


@pytest.mark.parametrize('low_balance', [True, False], ids=['insufficient', 'conditional-debit-lost'])
def test_single_checkout_cannot_deliver_without_full_debit(buyer, db, product, low_balance):
    body = shop.Checkout(request_id=REFERENCE, quote_hash=shop._checkout_quote(product)['quote_hash'])
    db.execute.return_value.mappings.return_value.first.side_effect = [None, product]
    db.scalar.side_effect = [749] if low_balance else [750, 91, 101]
    db.execute.return_value.scalar.return_value = None
    with pytest.raises(HTTPException) as error:
        shop.checkout(buyer, 7, body)
    assert_transaction_rejected(buyer, db, error, 'เครดิตทดลองไม่เพียงพอ')
    assert not sql_params(db, 'INSERT INTO ledger')
    assert sql_params(db, 'UPDATE users') == ([] if low_balance else [{'total': 750, 'user': 12}])
    assert sql_params(db, 'UPDATE shop_inventory') == ([] if low_balance else [{'id': 91, 'order': 101}])


@pytest.mark.parametrize('lost_stock', [True, False], ids=['second-unit-gone', 'conditional-debit-lost'])
def test_cart_partial_fulfillment_or_lost_debit_aborts_transaction(buyer, db, product, lost_stock):
    body = commerce.Confirm(**cart_confirmation(db, product))
    db.execute.return_value.mappings.return_value.first.return_value = None
    # Balance, discount, checkout id, then inventory and order ids for each unit.
    db.scalar.side_effect = [1500, 0, 81, 91, 101] + ([None] if lost_stock else [92, 102])
    db.execute.return_value.scalar_one.return_value = 0
    db.execute.return_value.scalar.return_value = None
    with pytest.raises(HTTPException) as error:
        commerce.checkout(buyer, body)
    detail = 'สต็อกเปลี่ยน กรุณาตรวจรายการใหม่' if lost_stock else 'เครดิตทดลองไม่เพียงพอ'
    assert_transaction_rejected(buyer, db, error, detail)
    expected = [101] if lost_stock else [101, 102]
    assert sql_params(db, 'INSERT INTO ledger') == [
        {'uid': 12, 'amount': -750, 'ref': f'shop:{order}'} for order in expected]
    assert sql_params(db, 'UPDATE users') == ([] if lost_stock else [{'total': 1500, 'uid': 12}])


@pytest.mark.parametrize('short_stock', [True, False], ids=['short-stock', 'wallet-hold-rejected'])
def test_reservation_rejects_partial_stock_or_denied_wallet_hold(buyer, db, product, short_stock):
    body = commerce.Reserve(**cart_confirmation(db, product), reserve_wallet=True)
    db.scalars.return_value.all.return_value = [91] if short_stock else [91, 92]
    db.scalar.side_effect = [1500, 0] if short_stock else [1500, 0, WHEN, False]
    with pytest.raises(HTTPException) as error:
        commerce.reserve(buyer, body)
    detail = ('สต็อกเปลี่ยน ยังไม่ได้พักสินค้า' if short_stock
              else 'เครดิตทดลองไม่เพียงพอหรือเลขอ้างอิงการพักเครดิตใช้แล้ว')
    assert_transaction_rejected(buyer, db, error, detail)
    assert not sql_params(db, 'INSERT INTO ledger')
    holds = sql_params(db, 'INSERT INTO shop_reservations')
    if short_stock:
        assert not holds
        assert not sql_params(db, 'DELETE FROM shop_reservations')
    else:
        assert [hold['id'] for hold in holds] == [91, 92]
        assert db.scalar.call_args.args[1] == {
            'uid': 12, 'rid': REFERENCE, 'quote': body.quote_hash, 'amount': 1500, 'expiry': WHEN}
