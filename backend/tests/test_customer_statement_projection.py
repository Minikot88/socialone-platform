"""Exercise the customer history SQL and CSV against the rollback-only rehearsal."""

import csv
from datetime import UTC, datetime
from io import StringIO

import pytest
from sqlalchemy import text
from test_customer_portal import login, portal_get
from test_postgres_runtime import create_customer

from app.main import app

ITEM = 'Synthetic statement fixture'
AMOUNT = 2100
CREATED = datetime(2031, 4, 7, 17, tzinfo=UTC)


def seed_cancelled_orders(user_id, count):
    """Add balanced TEST receipts without invoking checkout, fulfillment or a payment gateway."""
    with app.state.engine.begin() as db:
        orders = db.execute(text("""INSERT INTO orders
            (user_id,service_id,service_name,target,quantity,total,cost,status,request_id,created)
            SELECT :user_id,101,:name,'https://example.invalid/statement',1,:amount,0,
                'cancelled',n::text,
                CASE WHEN n=0 THEN CAST(:created AS timestamptz)-interval '1 second' ELSE :created END
            FROM generate_series(0,:count) AS sample(n)
            RETURNING id,request_id,created"""), {
            'user_id': user_id, 'name': ITEM, 'amount': AMOUNT, 'created': CREATED, 'count': count,
        }).all()
        # The order projection distinguishes explicit refund receipts from cancellations.
        refunded = [row for row in orders if int(row.request_id) % 2]
        db.execute(text('INSERT INTO refunded_orders(order_id,created) VALUES(:id,:created)'),
                   [{'id': row.id, 'created': row.created} for row in refunded])
        db.execute(text("""INSERT INTO ledger(user_id,kind,amount,reference,created)
            VALUES(:user_id,:kind,:amount,:reference,:created)"""), [
            {'user_id': user_id, 'kind': kind, 'amount': amount,
             'reference': str(row.id), 'created': row.created}
            for row in orders for kind, amount in (('order', -AMOUNT), ('refund', AMOUNT))
        ])
        assert db.execute(text('SELECT issue FROM financial_differences WHERE user_id=:user_id'),
                          {'user_id': user_id}).all() == []
    return {str(row.id): 'refunded' if row in refunded else 'cancelled'
            for row in orders if row.request_id != '0'}


def statement_rows(client, category, **filters):
    response = portal_get(client, f'history/{category}/statement', **filters)
    assert response.headers['content-type'].startswith('text/csv')
    assert response.headers['content-disposition'] == f'attachment; filename="socialone-{category}.csv"'
    return list(csv.DictReader(StringIO(response.content.decode('utf-8-sig'))))


@pytest.mark.parametrize(('category', 'kind', 'status', 'query'), [
    ('orders', 'social', 'cancelled,refunded', ' synthetic STATEMENT '),
    ('payments', 'order', 'paid', ' OrDeR '),
    ('refunds', 'refund', 'refunded', ' ReFuNd '),
    ('wallet', 'refund', 'posted', ' ReFuNd '),
])
def test_history_pages_and_statement_match_owned_records(isolated_catalog_client, category, kind, status, query):
    client = isolated_catalog_client
    buyer = create_customer(client)
    owned = seed_cancelled_orders(buyer['id'], 26)
    other_buyer = create_customer(client)
    (other_reference,) = seed_cancelled_orders(other_buyer['id'], 1)
    path = f'history/{category}'
    # 17:00 UTC and one second earlier fall on opposite dates in Bangkok.
    filters = {'kind': kind, 'status': status, 'q': query, 'start': '2031-04-08', 'end': '2031-04-08'}
    other_page = portal_get(client, path, **filters).json()
    assert [row['reference'] for row in other_page['items']] == [other_reference]
    assert other_page['more'] is False
    assert [row['Reference'] for row in statement_rows(client, category, **filters)] == [other_reference]

    login(client, buyer)
    first = portal_get(client, path, page=1, **filters).json()
    second = portal_get(client, path, page=2, **filters).json()
    assert (len(first['items']), first['more']) == (25, True)
    assert (len(second['items']), second['more']) == (1, False)
    assert portal_get(client, path, page=3, **filters).json() == {'items': [], 'more': False}
    items = first['items'] + second['items']
    assert [row['reference'] for row in items] == sorted(owned)
    # Export ignores the displayed page while retaining the filters and stable tie order.
    exported = statement_rows(client, category, page=2, **filters)
    for item, row in zip(items, exported, strict=True):
        item_status = owned[item['reference']] if category == 'orders' else status
        name = ITEM if category == 'orders' else ''
        assert (item['kind'], item['name'], item['status'], item['amount']) == (kind, name, item_status, AMOUNT)
        assert {**row, 'Created (UTC)': datetime.fromisoformat(row['Created (UTC)'])} == {
            'Reference': item['reference'], 'Type': kind, 'Item': name, 'Status': item_status,
            'Amount (satang)': str(AMOUNT), 'Created (UTC)': CREATED,
        }
        assert datetime.fromisoformat(item['created']) == CREATED

    reference = items[0]['reference']
    assert portal_get(client, path, reference=reference, **filters).json() == {'items': items[:1], 'more': False}
    assert statement_rows(client, category, reference=reference, **filters) == exported[:1]
    assert portal_get(client, path, reference=other_reference, **filters).json() == {'items': [], 'more': False}
    assert statement_rows(client, category, reference=other_reference, **filters) == []
