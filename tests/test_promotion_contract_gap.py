"""Promotion and loyalty contracts against an in-memory compatibility database."""

import sqlite3
from contextlib import closing
from email.message import Message
from pathlib import Path
from types import SimpleNamespace

import pytest

import server
import socialone

CUSTOMER = {'id': 1, 'membership': 'premium'}
OWNER = {'id': 2}


@pytest.fixture
def catalog(monkeypatch):
    monkeypatch.setattr(server, 'DB', Path(':memory:'))
    monkeypatch.setattr(socialone, 'limits', socialone.RateLimits())
    monkeypatch.setenv('SOCIALONE_DEMO', '0')
    monkeypatch.setenv('SOCIALONE_PASSWORD_SCHEME', 'pbkdf2')
    with closing(sqlite3.connect(':memory:')) as db:
        db.row_factory = sqlite3.Row
        db.execute('PRAGMA foreign_keys=ON')
        monkeypatch.setattr(server, 'db', lambda: db)
        server.init()
        with db:
            db.executescript("""
                INSERT INTO users(id,email,name,password,role,membership) VALUES
                    (1,'customer@example.test','Fixture customer','fixture','customer','premium'),
                    (2,'owner@example.test','Fixture owner','fixture','admin','standard');
                INSERT INTO coupons VALUES('FIXTURE20',20,1);
            """)
        yield db


@pytest.mark.parametrize(
    ('cost', 'minimum', 'coupon', 'discount', 'total', 'floor_applied'),
    [
        (90, 0, 'fixture20', 20, 270, True),
        (50, 95, 'FIXTURE20', 20, 285, True),
        (95, 0, '', 10, 285, True),
        (50, 0, 'DEMO5', 10, 273, False),
    ],
    ids=['coupon-cost-floor', 'configured-floor', 'vip-cost-floor', 'higher-benefit-only'],
)
def test_per_item_discount_respects_cost_and_configured_minimum(
    catalog, cost, minimum, coupon, discount, total, floor_applied,
):
    catalog.execute('UPDATE services SET price=101,cost=?,minimum_price=? WHERE id=101', (cost, minimum))
    data = {'service_id': 101, 'quantity': 3, 'coupon': coupon}
    quote = socialone.portal_post(catalog, CUSTOMER, 'quote', data, server)
    assert quote == {'subtotal': 303, 'total': total, 'discount': discount, 'minimum_applied': floor_applied}


def test_rate_discount_scales_configured_minimum_to_requested_quantity(catalog):
    catalog.executescript("""
        ALTER TABLE services ADD COLUMN rate_unit INTEGER;
        ALTER TABLE services ADD COLUMN rate_cost_thb TEXT;
        UPDATE services SET price=101,minimum_price=90,rate_unit=1000,rate_cost_thb='0.70',maximum=1000
            WHERE id=101;
    """)
    data = {'service_id': 101, 'quantity': 251, 'coupon': 'FIXTURE20'}
    quote = socialone.portal_post(catalog, CUSTOMER, 'quote', data, server)
    assert quote == {'subtotal': 26, 'total': 23, 'discount': 20, 'minimum_applied': True}


def test_coupon_disabled_after_quote_is_rejected_on_next_quote(catalog):
    data = {'service_id': 101, 'quantity': 1, 'coupon': 'fixture20'}
    assert socialone.portal_post(catalog, CUSTOMER, 'quote', data, server)['discount'] == 20
    socialone.portal_post(catalog, OWNER, 'admin/coupon', {'code': 'fixture20', 'discount': 20, 'active': 0}, server)
    with pytest.raises(server.ApiError) as rejected:
        socialone.portal_post(catalog, CUSTOMER, 'quote', data, server)
    assert rejected.value.code == 400
    assert socialone.portal_post(catalog, CUSTOMER, 'quote', {**data, 'coupon': ''}, server)['discount'] == 10
    assert catalog.execute('SELECT count(*) FROM ledger').fetchone()[0] == 0


def test_checkin_is_once_per_account_across_bangkok_midnight(catalog):
    with closing(sqlite3.connect(':memory:')) as clock:
        def set_clock(utc):
            catalog.create_function('date', 2, lambda value, modifier: clock.execute(
                'SELECT date(?,?)', (utc if value == 'now' else value, modifier),
            ).fetchone()[0])

        for utc in ('2026-01-01 16:59:59', '2026-01-01 17:00:00'):
            set_clock(utc)
            with catalog:
                assert socialone.portal_post(catalog, CUSTOMER, 'checkin', {}, server) == {'recorded': True}
            with catalog:
                assert socialone.portal_post(catalog, CUSTOMER, 'checkin', {}, server) == {'recorded': False}
        expected = [(1, '2026-01-01'), (1, '2026-01-02')]
        assert [tuple(row) for row in catalog.execute('SELECT user_id,day FROM checkins ORDER BY day')] == expected
    assert catalog.execute('SELECT balance FROM users WHERE id=1').fetchone()[0] == 0
    assert catalog.execute('SELECT count(*) FROM ledger').fetchone()[0] == 0


def test_registration_rejects_own_referral_and_rolls_back(catalog):
    request = server.Handler.__new__(server.Handler)
    request.server = SimpleNamespace(server_address=('127.0.0.1', 18015))
    request.client_address = ('127.0.0.1', 54321)
    request.headers = Message()
    next_account = catalog.execute('SELECT max(id) + 1 FROM users').fetchone()[0]
    body = {'email': 'new@example.test', 'name': 'Fixture new customer',
            'password': 'FixturePassword123!', 'referral': f'DEMO-{next_account}'}
    with pytest.raises(server.ApiError) as rejected, catalog:
        request.route(catalog, 'POST', '/api/register', body)
    assert rejected.value.code == 400
    assert catalog.execute('SELECT 1 FROM users WHERE email=?', (body['email'],)).fetchone() is None
    for table in ('referrals', 'sessions', 'ledger'):
        assert catalog.execute(f'SELECT count(*) FROM {table}').fetchone()[0] == 0
