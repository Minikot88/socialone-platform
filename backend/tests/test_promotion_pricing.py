"""Cart promotion pricing without a database server or wallet writes."""

from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.api.v1 import commerce


@pytest.fixture(autouse=True)
def private_quote_key(monkeypatch):
    monkeypatch.setenv('SOCIALONE_SHOP_KEY', 'SYNTHETIC-cart-pricing-contract-key')


class CartFixture:
    def __init__(self, products, *, member=0, coupon=20, fee_bps=0):
        self.rows = [
            {'id': pid, 'name': f'Fixture {pid}', 'price': price, 'cost': cost, 'quantity': quantity,
             'warranty': '', 'state': 'published', 'stock': quantity, 'content_origin': 'admin',
             'publication_verified': True}
            for pid, (price, cost, quantity) in enumerate(products, 1)
        ]
        self.member = member
        self.coupon = coupon
        self.business_settings = {
            'minimum_markup_bps': 0, 'checkout_fee_bps': fee_bps,
            'checkin_points': 1, 'referral_points': 1, 'refund_window_hours': 72,
            'notify_restock': True, 'notify_new_products': True,
            'notify_price_changes': True, 'notify_promotions': True,
            'notify_game_updates': True, 'affiliate_enabled': True,
        }

    def execute(self, statement, _params=None):
        if 'FROM market_merchandising' in statement.text:
            return SimpleNamespace(scalar_one=lambda: True)
        if 'FROM business_settings' in statement.text:
            return self
        if 'FROM coupons' in statement.text:
            return SimpleNamespace(mappings=lambda: SimpleNamespace(
                first=lambda: {'discount': self.coupon, 'eligible_product_id': None},
            ))
        assert 'FROM shop_cart' in statement.text
        return self

    def mappings(self):
        return self

    def all(self):
        return self.rows

    def one(self):
        return {'settings': self.business_settings, 'revision': 1}

    def scalar(self, statement, _params):
        if 'FROM memberships' in statement.text:
            return self.member
        assert 'FROM coupons' in statement.text
        return self.coupon


@pytest.mark.parametrize(('member', 'percent', 'total'), [(0, 20, 305), (25, 25, 297)])
def test_cart_discount_honors_each_units_cost_without_stacking(member, percent, total):
    db = CartFixture([(101, 93, 2), (149, 20, 1)], member=member)
    quote, _ = commerce.cart_quote(db, {'id': 1, 'membership': 'fixture'}, 'synthetic')
    assert (quote['subtotal'], quote['total'], quote['discount'], quote['discount_percent']) == (
        351, total, 351 - total, percent,
    )
    assert quote['coupon'] == 'SYNTHETIC'
    assert all('cost' not in item for item in quote['items'])


def test_cart_rejects_pricing_below_cost():
    db = CartFixture([(70, 90, 1)])
    with pytest.raises(HTTPException) as rejected:
        commerce.cart_quote(db, {'id': 1, 'membership': 'fixture'}, 'SYNTHETIC')
    assert rejected.value.status_code == 409


def test_cart_cost_change_invalidates_consent_even_when_total_is_unchanged():
    db = CartFixture([(101, 20, 1), (149, 20, 1)])
    account = {'id': 1, 'membership': 'fixture'}
    first, _ = commerce.cart_quote(db, account, 'SYNTHETIC')
    db.rows[0]['cost'] = 21
    second, _ = commerce.cart_quote(db, account, 'SYNTHETIC', lock=True)
    assert first['total'] == second['total'] == 200
    assert first['quote_hash'] != second['quote_hash']


def test_checkout_fee_is_rounded_up_and_conserved_across_order_lines():
    db = CartFixture([(100, 10, 1), (100, 10, 1)], fee_bps=125)
    receipt, rows = commerce.cart_quote(db, {'id': 1, 'membership': 'fixture'}, '')
    base = commerce._cart_unit_charges(rows, receipt['subtotal'], receipt['discount_percent'])
    charged = commerce.apply_checkout_fee(base, receipt['fee'])
    assert receipt['fee'] == commerce.checkout_fee(200, 125) == 3
    assert [amount for _, amount in charged] == [102, 101]
    assert sum(amount for _, amount in charged) == receipt['total'] == 203
    assert commerce.checkout_fee(1, 1) == 1


@pytest.mark.parametrize(
    ('products', 'percent', 'expected'),
    [
        ([(1001, 200, 1), (1500, 500, 1)], 20, [802, 1199]),
        ([(101, 93, 2), (149, 20, 1)], 20, [93, 93, 119]),
        ([(1, 1, 1), (100, 90, 1)], 10, [1, 90]),
        ([(1, 1, 19), (100, 1, 1)], 10, [1] * 19 + [88]),
        ([(1, 1, 1), (100, 1, 1)], 0, [1, 100]),
    ],
    ids=['preserve-rounding', 'clamped-units', 'no-unit-over-retail', 'several-overflow-cents', 'full-retail'],
)
def test_unit_charges_preserve_rounding_and_stay_within_paid_bounds(products, percent, expected):
    db = CartFixture(products, coupon=percent)
    receipt, rows = commerce.cart_quote(db, {'id': 1, 'membership': 'fixture'}, 'SYNTHETIC' if percent else '')
    charges = commerce._cart_unit_charges(rows, receipt['subtotal'], percent)
    assert [charge for _, charge in charges] == expected
    assert receipt['total'] == sum(expected)
    assert all(max(1, row['cost']) <= charge <= row['price'] for row, charge in charges)
