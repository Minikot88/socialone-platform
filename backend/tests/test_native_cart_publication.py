"""Exercise native QA cart publication checks without a database or provider."""

from contextlib import contextmanager
from unittest.mock import Mock

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.dialects import postgresql

from app.api.v1 import commerce

PRODUCT = 37
CUSTOMER = {'id': 12, 'membership': 'fixture'}


@pytest.fixture(autouse=True)
def native_qa(monkeypatch):
    for name, value in {
        'SOCIALONE_QA_INSTANCE': 'a' * 32,
        'SOCIALONE_REHEARSAL': '1',
        'SOCIALONE_FIXTURES': '1',
        'SOCIALONE_HTTP_PORT': '18015',
        'SOCIALONE_DATABASE_URL': 'postgresql+psycopg://socialone_app:placeholder@127.0.0.1:55433/socialone_r2_rehearsal',
    }.items():
        monkeypatch.setenv(name, value)


def assert_publication_predicate(query):
    sql = str(query.compile(dialect=postgresql.dialect(), compile_kwargs={'literal_binds': True}))
    assert "shop_products.content_origin = 'admin'" in sql
    assert 'shop_products.publication_verified IS true' in sql
    assert "shop_products.sku !~ '^LOCAL-[0-9A-F]{10}$'" in sql


def test_native_cart_rejects_hidden_product_before_mutation(monkeypatch):
    db = Mock()

    @contextmanager
    def marketplace(_request):
        yield db, CUSTOMER

    def scalar(query, params=None):
        if 'FROM users' in str(query):
            return 5000
        assert params is None
        assert_publication_predicate(query)
        return None

    db.scalar.side_effect = scalar
    monkeypatch.setattr(commerce, 'marketplace', marketplace)
    app = FastAPI()
    app.include_router(commerce.router)
    with TestClient(app) as client:
        assert client.post(f'/api/v1/shop/cart/{PRODUCT}', json={'quantity': 1}).status_code == 404
    db.execute.assert_not_called()


@pytest.mark.parametrize('lock', [False, True])
def test_native_quote_rechecks_all_cart_items_before_confirmation(lock, monkeypatch):
    db = Mock()
    # Both products are visible in merchandising. Publication eligibility is tested below.
    monkeypatch.setattr(commerce, 'require_visible', Mock(return_value=None))
    product = dict(name='Synthetic', price=100, cost=20, state='published',
                   content_origin='admin', publication_verified=True, quantity=1, stock=1)
    db.execute.return_value.mappings.return_value.all.return_value = [
        dict(product, id=PRODUCT), dict(product, id=PRODUCT + 1),
    ]

    def eligible(query):
        assert_publication_predicate(query)
        return [PRODUCT + 1]

    db.scalars.side_effect = eligible
    with pytest.raises(HTTPException) as error:
        commerce.cart_quote(db, CUSTOMER, '', lock=lock)
    assert error.value.status_code == 409
    assert ('FOR UPDATE OF p' in str(db.execute.call_args.args[0])) is lock
    db.execute.assert_called_once()
    db.scalar.assert_not_called()


def test_native_quote_rejects_reserved_sample_marker(monkeypatch):
    db = Mock()
    row = dict(name='Synthetic', price=100, cost=20, warranty='test', state='published',
               content_origin='admin', publication_verified=True, resale_record='QA_SAMPLE_FIXTURE_V1',
               is_sample=True, quantity=1, stock=1, id=PRODUCT)
    db.execute.return_value.mappings.return_value.all.return_value = [row]
    monkeypatch.setattr(commerce, 'require_visible', Mock(return_value=None))
    with pytest.raises(HTTPException) as error:
        commerce.cart_quote(db, CUSTOMER, '')
    assert error.value.status_code == 409
    assert 'ตัวอย่าง' in error.value.detail
    db.scalar.assert_not_called()
