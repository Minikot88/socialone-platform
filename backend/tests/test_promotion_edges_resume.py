"""One in-memory coupon catalog shared by cart, game and mock service quotes."""

import sqlite3
from contextlib import closing, nullcontext
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi import HTTPException
from test_promotion_pricing import CartFixture

import game_topup
import server
import socialone
from app.api.v1 import commerce

CUSTOMER = {'id': 1, 'role': 'customer', 'membership': 'fixture'}
CODE = 'fixture-20'
GAME = {'package_id': 1, 'coupon': CODE}
SERVICE = {'service_id': 1, 'quantity': 1, 'coupon': CODE}


class QuoteCart(CartFixture):
    """Stub inventory and locks only. Execute actual eligibility SQL against the catalog."""

    def __init__(self, catalog):
        super().__init__([(1000, 100, 1)])
        self.catalog = catalog

    def scalar(self, statement, params):
        if 'SELECT balance FROM users' in statement.text:
            return 5000
        row = self.catalog.execute(statement.text.removesuffix(' FOR NO KEY UPDATE'), params).fetchone()
        return row[0] if row else None

    def execute(self, statement, params=None):
        if 'SELECT * FROM shop_checkouts' in statement.text:
            return self
        if 'FROM coupons' in statement.text:
            compiled = statement.params(**params).compile(compile_kwargs={'render_postcompile': True})
            row = self.catalog.execute(str(compiled), compiled.params).fetchone()
            return SimpleNamespace(mappings=lambda: SimpleNamespace(first=lambda: row))
        return super().execute(statement, params)

    def first(self):
        return None


class RecordingCheckoutCart(QuoteCart):
    def __init__(self, catalog, products):
        super().__init__(catalog)
        self.rows = CartFixture(products).rows
        self.business_settings['checkout_fee_bps'] = 125
        self.orders = []
        self.ledger = []
        self.debit = None

    def scalar(self, statement, params):
        if 'INSERT INTO shop_checkouts' in statement.text:
            return 9
        if 'SELECT i.id FROM shop_inventory' in statement.text:
            return 100 + len(self.orders)
        if 'INSERT INTO shop_orders' in statement.text:
            self.orders.append((params['pid'], params['total']))
            return 200 + len(self.orders)
        return super().scalar(statement, params)

    def execute(self, statement, params=None):
        query = statement.text.strip()
        if 'financial_resolve_wallet' in query:
            return SimpleNamespace(scalar_one=lambda: 0)
        if 'pgp_sym_decrypt' in query:
            return SimpleNamespace(scalar_one=lambda: 5)
        if query.startswith(('UPDATE shop_inventory', 'DELETE FROM shop_cart', 'DELETE FROM shop_reservations')):
            return None
        if query.startswith('INSERT INTO ledger'):
            self.ledger.append(params['amount'])
            return None
        if query.startswith('UPDATE users SET balance'):
            self.debit = params['total']
            return SimpleNamespace(scalar=lambda: params['uid'])
        return super().execute(statement, params)


def configure(catalog, *, code=CODE, active=1, discount=20):
    socialone.portal_post(catalog, {'id': 2}, 'admin/coupon', {
        'code': code, 'discount': discount, 'active': active,
    }, server)


@pytest.fixture
def catalog(monkeypatch):
    monkeypatch.setenv('SOCIALONE_SHOP_KEY', 'SYNTHETIC-cart-pricing-contract-key')
    monkeypatch.setenv('SOCIALONE_DEMO', '1')
    with closing(sqlite3.connect(':memory:')) as db:
        db.row_factory = sqlite3.Row
        db.create_function('statement_timestamp', 0, lambda: '2026-12-12T12:00:00Z')
        db.executescript("""
            CREATE TABLE audit_log(actor_id, action, subject);
            CREATE TABLE memberships AS SELECT 'fixture' AS id, 10 AS discount;
            CREATE TABLE users AS SELECT 1 AS id, 'fixture' AS membership;
            CREATE TABLE coupons(code TEXT PRIMARY KEY, discount INTEGER, active INTEGER,
                starts_at TEXT, expires_at TEXT, usage_limit INTEGER, per_customer_limit INTEGER,
                minimum_subtotal INTEGER, eligible_membership TEXT, eligible_product_id INTEGER, eligible_game_id INTEGER);
            CREATE TABLE shop_checkouts(user_id, coupon);
            CREATE TABLE batches(user_id, coupon);
            CREATE TABLE orders(user_id, coupon);
            CREATE TABLE game_products AS SELECT 1 AS id, 'Game' AS name, 'G' AS code,
                'mock' AS source, 1 AS available;
            CREATE TABLE game_packages AS SELECT 1 AS id, 1 AS game_id, 1 AS available,
                1 AS published, 1000 AS retail, NULL AS promotion, '1.00' AS cost, 0 AS minimum_profit;
            CREATE TABLE game_orders(user_id, mode, reference, coupon);
            CREATE TABLE provider_drafts(external_id, available, review_status);
            CREATE TABLE services AS SELECT 1 AS id, 1 AS active, NULL AS external_id,
                1 AS minimum, 10 AS maximum, 1000 AS price, 100 AS cost, 0 AS minimum_price;
        """)
        configure(db)
        yield db


@pytest.mark.parametrize('invalid', [
    {'discount': 0}, {'discount': 51}, {'discount': True}, {'active': 2},
    pytest.param({'code': 'ß' * 21}, id='uppercase-expands-past-market-limits'),
    pytest.param({'code': 'fıxture-20', 'active': 0}, id='dotless-i-collides-with-existing-code'),
])
def test_invalid_admin_changes_preserve_coupon_and_audit(catalog, invalid):
    with pytest.raises(server.ApiError) as rejected:
        configure(catalog, **invalid)
    assert rejected.value.code == 400
    assert [tuple(row) for row in catalog.execute('SELECT code,discount,active FROM coupons')] == [(CODE.upper(), 20, 1)]
    assert catalog.execute('SELECT count(*) FROM audit_log').fetchone()[0] == 1


@pytest.mark.parametrize('code', ['ab', 'a_1-' + 'z' * 26])
def test_admin_lowercase_ascii_coupon_is_stored_and_audited_in_uppercase(catalog, code):
    configure(catalog, code=code)
    stored = catalog.execute('SELECT code FROM coupons WHERE code=?', (code.upper(),)).fetchone()
    assert stored[0] == code.upper()
    assert catalog.execute(
        "SELECT count(*) FROM audit_log WHERE action='coupon_update' AND subject=?", (code.upper(),),
    ).fetchone()[0] == 1
    assert commerce.cart_quote(QuoteCart(catalog), CUSTOMER, code)[0]['total'] == 800


@pytest.mark.parametrize(('member', 'discount', 'expected'), [
    (0, 1, 990), (10, 20, 800), (20, 20, 800), (25, 20, 750), (25, 50, 500),
])
def test_best_benefit_only_and_revocation_even_when_member_wins(catalog, member, discount, expected):
    catalog.execute('UPDATE memberships SET discount=?', (member,))
    configure(catalog, discount=discount)
    cart = QuoteCart(catalog)
    receipt, _ = commerce.cart_quote(cart, CUSTOMER, CODE)
    assert receipt['coupon'] == CODE.upper()
    assert receipt['total'] == expected
    assert game_topup.quote(catalog, CUSTOMER, GAME, server) == {'coupon': CODE.upper(), 'total': expected}
    assert socialone.quote(catalog, CUSTOMER, SERVICE, server)[2]['total'] == expected

    configure(catalog, discount=discount, active=0)
    assert catalog.execute(
        "SELECT count(*) FROM audit_log WHERE actor_id=2 AND action='coupon_update' AND subject=?",
        (CODE.upper(),),
    ).fetchone()[0] == 3
    with pytest.raises(HTTPException) as rejected:
        commerce.cart_quote(cart, CUSTOMER, CODE, lock=True)
    assert rejected.value.status_code == 409
    for quote, body in [(game_topup.quote, GAME), (socialone.quote, SERVICE)]:
        with pytest.raises(server.ApiError) as refused:
            quote(catalog, CUSTOMER, body, server)
        assert refused.value.code == 400

    member_total = 1000 - 10 * member
    assert commerce.cart_quote(cart, CUSTOMER, '')[0]['total'] == member_total
    assert game_topup.quote(catalog, CUSTOMER, {**GAME, 'coupon': ''}, server)['total'] == member_total
    assert socialone.quote(catalog, CUSTOMER, {**SERVICE, 'coupon': ''}, server)[2]['total'] == member_total


def test_mixed_cart_applies_product_coupon_only_to_eligible_units(catalog):
    cart = QuoteCart(catalog)
    cart.rows = CartFixture([(400, 100, 1), (501, 410, 2)]).rows
    # The whole cart meets the minimum. Only product 2 gets the coupon rate.
    catalog.execute('UPDATE coupons SET eligible_product_id=2,minimum_subtotal=1402')
    quote, rows = commerce.cart_quote(cart, CUSTOMER, CODE)
    assert (quote['subtotal'], quote['discount'], quote['total']) == (1402, 222, 1180)
    assert [(row['id'], charge) for row, charge in commerce._cart_charges(rows)] == [(1, 360), (2, 410), (2, 410)]
    assert commerce.cart_quote(cart, CUSTOMER, CODE, lock=True)[0] == quote

    for changes in (
        'eligible_product_id=3',
        'eligible_product_id=2,minimum_subtotal=1403',
        'eligible_product_id=2,eligible_membership=\'other\',minimum_subtotal=1402',
    ):
        catalog.execute(f'UPDATE coupons SET {changes}')
        with pytest.raises(HTTPException) as rejected:
            commerce.cart_quote(cart, CUSTOMER, CODE)
        assert rejected.value.status_code == 409


def test_mixed_cart_coupon_scope_change_invalidates_same_total_quote(catalog):
    cart = QuoteCart(catalog)
    cart.rows = CartFixture([(500, 100, 1), (500, 100, 1)]).rows
    catalog.execute('UPDATE coupons SET eligible_product_id=1')
    before, _ = commerce.cart_quote(cart, CUSTOMER, CODE)
    catalog.execute('UPDATE coupons SET eligible_product_id=2')
    after, _ = commerce.cart_quote(cart, CUSTOMER, CODE, lock=True)
    assert before['total'] == after['total'] == 850
    assert before['quote_hash'] != after['quote_hash']


def test_mixed_cart_confirmation_and_ledger_match_quoted_discount_and_fee(catalog, monkeypatch):
    cart = RecordingCheckoutCart(catalog, [(400, 100, 1), (501, 410, 2)])
    catalog.execute('UPDATE coupons SET eligible_product_id=2')
    catalog.execute('PRAGMA query_only=ON')
    monkeypatch.setattr(commerce, 'marketplace', lambda request: nullcontext((cart, CUSTOMER)))
    monkeypatch.setattr(commerce, '_audit', lambda *_args: None)
    quote, _ = commerce.cart_quote(cart, CUSTOMER, CODE)
    body = commerce.Confirm(request_id=uuid4(), coupon=CODE, quote_hash=quote['quote_hash'], expected_total=quote['total'])
    assert commerce.checkout(None, body) == {'id': 9, 'total': 1195}
    assert quote['fee'] == 15
    assert cart.orders == [(1, 365), (2, 415), (2, 415)]
    assert cart.ledger == [-365, -415, -415]
    assert cart.debit == quote['total'] == -sum(cart.ledger)


@pytest.mark.parametrize('action', ['reserve', 'checkout'])
@pytest.mark.parametrize('change', [{'active': 0}, {'discount': 15}], ids=['disabled', 'repriced'])
def test_cart_rechecks_coupon_before_wallet_or_inventory_writes(catalog, monkeypatch, action, change):
    cart = QuoteCart(catalog)
    monkeypatch.setattr(commerce, 'marketplace', lambda request: nullcontext((cart, CUSTOMER)))
    receipt, _ = commerce.cart_quote(cart, CUSTOMER, CODE)
    confirm = dict(request_id=uuid4(), coupon=CODE, quote_hash=receipt['quote_hash'], expected_total=receipt['total'])
    configure(catalog, **change)
    catalog.execute('PRAGMA query_only=ON')
    with pytest.raises(HTTPException) as rejected:
        if action == 'reserve':
            commerce.reserve(None, commerce.Reserve(**confirm, reserve_wallet=True))
        else:
            commerce.checkout(None, commerce.Confirm(**confirm))
    assert rejected.value.status_code == 409


@pytest.mark.parametrize(('change', 'status'), [({'active': 0}, 400), ({'discount': 15}, 409)])
def test_game_rechecks_coupon_before_mock_debit(catalog, change, status):
    quoted = game_topup.quote(catalog, CUSTOMER, GAME, server)
    order = {**GAME, 'expected_total': quoted['total'], 'uid': 'fixture', 'reference': uuid4().hex}
    configure(catalog, **change)
    catalog.execute('PRAGMA query_only=ON')
    with pytest.raises(server.ApiError) as rejected:
        game_topup.mock_buy(catalog, CUSTOMER, order, server)
    assert rejected.value.code == status
