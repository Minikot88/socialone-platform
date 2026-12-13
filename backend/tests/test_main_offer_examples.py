"""Main storefront examples are display-only and require the explicit local gate."""
from contextlib import contextmanager

import pytest
from fastapi import HTTPException
from starlette.requests import Request

from app.api.v1 import affiliate


def _request(path="/api/v1/affiliate/offers"):
    return Request({"type": "http", "headers": [], "method": "GET", "path": path,
                    "query_string": b"", "server": ("testserver", 80), "scheme": "http"})


class _Result:
    def mappings(self):
        return self

    def first(self):
        return None

    def __iter__(self):
        return iter(())


class _Database:
    def __init__(self):
        self.statements = []

    def scalar(self, statement):
        sql = str(statement)
        if sql == "SELECT (settings->>'affiliate_enabled')::boolean FROM business_settings WHERE id=1":
            return True
        assert sql == 'SELECT value FROM website_revisions ORDER BY version DESC LIMIT 1'
        return {'markets': {'gear': True, 'membership': True}}

    def execute(self, statement, params):
        sql = str(statement)
        self.statements.append((sql, params))
        return _Result()


@pytest.fixture
def main_storefront(monkeypatch):
    db = _Database()

    @contextmanager
    def marketplace(*args, **kwargs):
        yield db, None

    monkeypatch.setattr(affiliate, "marketplace", marketplace)
    monkeypatch.setattr(affiliate, "native_preview", lambda request: False)
    monkeypatch.setattr(affiliate, "local_storefront", lambda: True)
    monkeypatch.setattr(affiliate, "allowed_destination", lambda url: False)
    monkeypatch.setattr(affiliate, "allowed_source", lambda url: False)
    monkeypatch.setattr(affiliate, "synthetic", lambda *values: False)
    return db


@pytest.mark.parametrize("market", ["gear", "membership"])
def test_main_storefront_lists_labeled_destination_free_examples(main_storefront, market):
    result = affiliate.public_offers(_request(), market)

    assert len(result["offers"]) == 24
    assert all(offer["type"] == market and offer["is_sample"] for offer in result["offers"])
    assert all(offer["destination_url"] is None and offer["source_url"] is None
               for offer in result["offers"])
    [(sql, params), *_sample_queries] = main_storefront.statements
    assert params == {"type": market}
    assert "o.type=COALESCE(:type,o.type)" in sql
    assert len(_sample_queries) == 2
    assert "FROM data_samples" in _sample_queries[0][0]
    assert "FROM market_merchandising" in _sample_queries[1][0]


@pytest.mark.parametrize("sample_id", [810000000, 820000000])
def test_main_storefront_detail_resolves_only_sample_listing(main_storefront, sample_id):
    result = affiliate.public_offer(_request(f"/api/v1/affiliate/offers/{sample_id}"), sample_id)

    assert result["offer"]["id"] == sample_id
    assert result["offer"]["is_sample"] is True
    assert result["offer"]["destination_url"] is None
    assert len(main_storefront.statements) == 3


def test_samples_are_not_exposed_without_preview_or_main_storefront_gate(monkeypatch):
    db = _Database()

    @contextmanager
    def marketplace(*args, **kwargs):
        yield db, None

    monkeypatch.setattr(affiliate, "marketplace", marketplace)
    monkeypatch.setattr(affiliate, "native_preview", lambda request: False)
    monkeypatch.setattr(affiliate, "local_storefront", lambda: False)

    assert affiliate.public_offers(_request(), "gear")["offers"] == []
    with pytest.raises(HTTPException) as error:
        affiliate.public_offer(_request(), 810000000)
    assert error.value.status_code == 404

