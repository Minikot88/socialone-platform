"""Customer-facing catalog queries must exclude QA-only products."""

from unittest.mock import Mock

from fastapi import HTTPException
from sqlalchemy.dialects import postgresql

from app.api.v1 import commerce, shop
from app.api.v1.shop import (
    customer_wishlist_product_id_query,
    customer_wishlist_products_query,
    public_product_id_query,
    public_product_query,
)


def _sql(query):
    return str(query.compile(
        dialect=postgresql.dialect(),
        compile_kwargs={"literal_binds": True},
    ))


def _assert_customer_visibility(sql):
    assert "shop_products.content_origin = 'admin'" in sql
    assert "shop_products.publication_verified IS true" in sql
    assert "shop_products.sku !~ '(?i)^QA-'" in sql


def test_customer_catalog_query_requires_review_even_in_fixture_mode():
    sql = _sql(public_product_query(customer_visible_only=True))

    _assert_customer_visibility(sql)


def test_wishlist_read_query_requires_customer_visibility():
    sql = _sql(customer_wishlist_products_query([7, 42]))

    _assert_customer_visibility(sql)
    assert "shop_products.id IN (7, 42)" in sql


def test_wishlist_write_lookup_requires_customer_visibility():
    sql = _sql(customer_wishlist_product_id_query(42))

    _assert_customer_visibility(sql)
    assert "shop_products.id = 42" in sql


def test_checkout_lookup_keeps_isolated_qa_test_products_available():
    sql = str(public_product_id_query(42).compile(
        dialect=postgresql.dialect(),
        compile_kwargs={"literal_binds": True},
    ))

    assert "shop_products.content_origin != 'test'" not in sql


def test_publication_query_excludes_reserved_sample_markers_outside_guarded_qa(monkeypatch):
    monkeypatch.setattr(shop, 'fixture_mode', lambda: False)
    monkeypatch.setattr(shop, 'native_preview', lambda: False)
    sql = _sql(public_product_query())
    assert "shop_products.resale_record IS NULL" in sql
    assert "shop_products.resale_record NOT IN ('SYNTHETIC', 'QA_SAMPLE_FIXTURE_V1')" in sql


def test_native_preview_publication_query_excludes_reserved_sample_markers(monkeypatch):
    monkeypatch.setattr(shop, 'fixture_mode', lambda: True)
    monkeypatch.setattr(shop, 'native_preview', lambda: True)
    sql = _sql(public_product_query())
    assert "shop_products.resale_record IS NULL" in sql
    assert "shop_products.resale_record NOT IN ('SYNTHETIC', 'QA_SAMPLE_FIXTURE_V1')" in sql
    assert "shop_products.content_origin = 'admin'" in sql


def test_cart_quote_rejects_sample_marker_outside_qa_before_pricing(monkeypatch):
    row = {'id': 17, 'name': 'Sample', 'price': 100, 'cost': 10, 'warranty': 'test',
           'state': 'published', 'content_origin': 'admin', 'publication_verified': True,
           'resale_record': 'QA_SAMPLE_FIXTURE_V1', 'is_sample': True, 'quantity': 1, 'stock': 1}
    db = Mock()
    db.execute.return_value.mappings.return_value.all.return_value = [row]
    monkeypatch.setattr(commerce, 'fixture_mode', lambda: False)
    monkeypatch.setattr(commerce, 'native_preview', lambda: False)
    monkeypatch.setattr(commerce, 'require_visible', Mock(return_value=None))

    try:
        commerce.cart_quote(db, {'id': 4}, '')
    except HTTPException as error:
        assert error.status_code == 409
        assert 'ตัวอย่าง' in error.detail
    else:
        raise AssertionError('Main cart quote accepted a reserved QA sample marker')
    db.scalar.assert_not_called()


def test_direct_checkout_product_lookup_excludes_sample_marker_outside_qa(monkeypatch):
    db = Mock()
    db.execute.return_value.mappings.return_value.first.return_value = None
    monkeypatch.setattr(shop, 'fixture_mode', lambda: False)
    monkeypatch.setattr(shop, 'native_preview', lambda: False)
    monkeypatch.setattr(shop, 'require_visible', Mock(return_value=None))
    try:
        shop._checkout_product(db, 17)
    except HTTPException as error:
        assert error.status_code == 404
    else:
        raise AssertionError('Direct checkout lookup accepted a reserved QA sample marker')
    sql = _sql(db.execute.call_args.args[0])
    assert "shop_products.resale_record IS NULL" in sql
    assert "shop_products.resale_record NOT IN ('SYNTHETIC', 'QA_SAMPLE_FIXTURE_V1')" in sql
