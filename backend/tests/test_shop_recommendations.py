"""Keep public recommendations independent of the shop listing window."""
from contextlib import nullcontext
from uuid import uuid4

from fastapi import Request
from sqlalchemy import text

from app.api.v1 import shop
from app.main import app


def test_curated_recommendations_include_in_stock_items_beyond_listing_window(client, monkeypatch):
    assert client.get('/api/v1/market/render-snapshot', params={'path': 'shop', 'shop_sku': 'INVALID/SKU'}).status_code == 422
    prefix = f'REC-{uuid4().hex[:10].upper()}'
    with app.state.engine.connect() as db:
        transaction = db.begin()
        try:
            entries = db.execute(text("""INSERT INTO shop_products
                (sku,name,game,category,description,platform,region,warranty,resale_record,price,cost,state,featured,content_origin,publication_verified)
                SELECT :prefix || '-' || i, 'Curated Recommendation ' || i, 'Catalog game', 'license',
                       'Reviewed local catalog entry', 'Local', 'Test', 'Fixture only', 'QA transaction fixture',
                       100, CASE WHEN i=10 THEN 101 ELSE 100 END,
                       CASE WHEN i=9 THEN 'archived' ELSE 'published' END, i<=10, 'admin', true
                FROM generate_series(1,210) AS i ORDER BY i RETURNING id,sku"""), {'prefix': prefix}).tuples().all()
            for product_id, sku in entries:
                index = int(sku.rsplit('-', 1)[1])
                if index <= 10 and index != 8:
                    db.execute(text("""INSERT INTO shop_inventory(product_id,fingerprint,ciphertext)
                        VALUES (:id,decode(md5(:sku),'hex'),decode('00','hex'))"""),
                        {'id': product_id, 'sku': sku})
            monkeypatch.setattr(shop, 'marketplace', lambda *_args, **_kwargs: nullcontext((db, None)))
            request = Request({'type': 'http'})
            catalog = shop.products(request)
            assert len(catalog['products']) == 200
            expected = [f'{prefix}-{index}' for index in range(7, 1, -1)]
            assert not set(expected).intersection(row['sku'] for row in catalog['products'])
            assert [row['sku'] for row in catalog['recommended']] == expected
            assert all(row['stock'] == 1 and 'cost' not in row for row in catalog['recommended'])
            focused = shop.exact_product_catalog(request, expected[0])
            assert focused == {'products': [catalog['recommended'][0]], 'recommended': []}
            sold_out = shop.exact_product_catalog(request, f'{prefix}-8')['products']
            assert len(sold_out) == 1 and sold_out[0]['stock'] == 0
            for index in (9, 10):
                assert shop.exact_product_catalog(request, f'{prefix}-{index}')['products'] == []
        finally:
            transaction.rollback()
