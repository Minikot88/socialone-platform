"""Customer-facing catalog queries must exclude QA-only products."""

from sqlalchemy.dialects import postgresql

from app.api.v1.shop import public_product_id_query, public_product_query


def test_customer_catalog_query_requires_review_even_in_fixture_mode():
    sql = str(public_product_query(customer_visible_only=True).compile(
        dialect=postgresql.dialect(),
        compile_kwargs={"literal_binds": True},
    ))

    assert "shop_products.content_origin = 'admin'" in sql
    assert "shop_products.publication_verified IS true" in sql
    assert "shop_products.sku !~ '(?i)^QA-'" in sql


def test_checkout_lookup_keeps_isolated_qa_test_products_available():
    sql = str(public_product_id_query(42).compile(
        dialect=postgresql.dialect(),
        compile_kwargs={"literal_binds": True},
    ))

    assert "shop_products.content_origin != 'test'" not in sql
