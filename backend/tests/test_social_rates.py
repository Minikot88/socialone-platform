"""Exact decimal rate properties and reviewed-offer lifecycle on rehearsal DB."""
import json
from fractions import Fraction
from math import ceil
from uuid import uuid4

from hypothesis import given, settings
from hypothesis import strategies as st
from sqlalchemy import text
from test_commerce_runtime import post
from test_postgres_runtime import create_customer

import socialone
from app.main import app


@settings(max_examples=200)
@given(rate=st.decimals(min_value=0, max_value=10000, places=8, allow_nan=False),
       quantity=st.integers(1, 1000000), unit=st.integers(1, 1000000))
def test_cost_matches_exact_rational_arithmetic(rate, quantity, unit):
    service = {'rate_unit': unit, 'rate_cost_thb': str(rate)}
    expected = ceil(Fraction(str(rate)) * 100 * quantity / unit)
    assert socialone.service_cost(service, quantity) == expected
    assert socialone.service_cost(service, quantity + 1) >= expected


def test_legacy_per_item_cost_preserved():
    assert socialone.service_cost({'cost': 17}, 3) == 51


def test_review_rate_quote_snapshot_and_changed_source(isolated_catalog_client):
    client = isolated_catalog_client
    account = create_customer(client)
    post(client, 'payment', {'amount': 1000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, account['csrf'])
    admin = client.post('/api/v1/login', json={'email': 'admin@local.test', 'password': 'LocalAdmin123!'}).json()['user']
    external = str(uuid4().int % 10**16 + 1)
    fields = {'service': external, 'name': 'Synthetic exact rate', 'category': 'Synthetic',
              'rate': '0.123456789', 'type': 'Default', 'min': '7', 'max': '2147483647'}
    with app.state.engine.begin() as db:
        db.execute(text("""INSERT INTO provider_drafts(external_id,name,category,payload)
            VALUES(:id,:name,'Synthetic',:payload)"""), {'id': external, 'name': fields['name'], 'payload': json.dumps(fields)})
        db.execute(text("""INSERT INTO provider_balance_snapshots(provider_id,balance,currency)
            VALUES('24social','1','THB') ON CONFLICT(provider_id) DO UPDATE SET currency='THB'"""))
    review = {'external_id': external, 'platform': 'Synthetic platform', 'rate_unit': 1000,
              'markup_bps': 2000, 'mode': 'MOCK_ONLY', 'note': 'Synthetic review evidence only'}
    post(client, 'market/staff/social-provider/review', {**review, 'mode': 'LIVE'}, admin['csrf'], 422)
    published = post(client, 'market/staff/social-provider/review', review, admin['csrf'])
    assert published['retail_rate'] == 15
    sid = published['id']
    # An explicit re-review updates the mapping rather than duplicating the service.
    assert post(client, 'market/staff/social-provider/review', review, admin['csrf'])['id'] == sid
    coupon = 'RATE' + uuid4().hex[:8].upper()
    post(client, 'admin/coupon', {'code': coupon, 'discount': 20, 'active': 1}, admin['csrf'])
    account = client.post('/api/v1/login', json={'email': account['email'], 'password': 'OnlyForLocalTest123!'}).json()['user']
    post(client, 'market/staff/social-provider/review', review, account['csrf'], 403)
    quote_body = {'service_id': sid, 'quantity': 1000, 'coupon': coupon}
    quote = post(client, 'quote', quote_body, account['csrf'])
    assert quote['subtotal'] == 15 and quote['total'] == 13 and quote['minimum_applied']
    body = {**quote_body, 'targets': ['https://example.test/synthetic-only'],
            'expected_total': quote['total'], 'request_id': uuid4().hex}
    result = post(client, 'mock-orders', body, account['csrf'])
    with app.state.engine.begin() as db:
        row = db.execute(text('SELECT total,cost FROM orders WHERE user_id=:uid AND service_id=:sid'),
                         {'uid': account['id'], 'sid': sid}).one()
        assert tuple(row) == (13, 13)
        fields['rate'] = '0.500000001'
        db.execute(text("UPDATE provider_drafts SET payload=:payload,review_status='pending' WHERE external_id=:id"),
                   {'payload': json.dumps(fields), 'id': external})
    post(client, 'quote', quote_body, account['csrf'], 400)
    assert post(client, 'mock-orders', body, account['csrf']) == result
    with app.state.engine.connect() as db:
        assert tuple(db.execute(text('SELECT total,cost FROM orders WHERE user_id=:uid AND service_id=:sid'),
                                {'uid': account['id'], 'sid': sid}).one()) == (13, 13)


def test_review_rejects_unavailable_unsupported_currency_and_price(isolated_catalog_client):
    client = isolated_catalog_client
    admin = client.post('/api/v1/login', json={'email': 'admin@local.test', 'password': 'LocalAdmin123!'}).json()['user']
    external = str(uuid4().int % 10**16 + 1)
    body = {'external_id': external, 'platform': 'Synthetic', 'rate_unit': 1000,
            'markup_bps': 1, 'mode': 'MOCK_ONLY', 'note': 'Synthetic review test'}
    post(client, 'market/staff/social-provider/review', body, admin['csrf'], 404)
    fields = {'service': external, 'type': 'Subscriptions', 'rate': '1', 'min': '1', 'max': '100'}
    with app.state.engine.begin() as db:
        db.execute(text("INSERT INTO provider_drafts(external_id,name,category,payload) VALUES(:id,'Synthetic','Synthetic',:payload)"),
                   {'id': external, 'payload': json.dumps(fields)})
    post(client, 'market/staff/social-provider/review', body, admin['csrf'], 409)
    for change in [{'type': 'Default', 'currency': 'USD'}, {'type': 'Default', 'currency': 'THB', 'rate': '100000000'}]:
        fields.update(change)
        with app.state.engine.begin() as db:
            db.execute(text('UPDATE provider_drafts SET payload=:payload WHERE external_id=:id'),
                       {'payload': json.dumps(fields), 'id': external})
        post(client, 'market/staff/social-provider/review', body, admin['csrf'], 409)
