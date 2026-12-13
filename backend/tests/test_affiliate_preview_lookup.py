"""Offline regression coverage for affiliate preview detail lookup and sample IDs."""
from contextlib import contextmanager

import pytest
from fastapi import HTTPException
from starlette.requests import Request

from app.api.v1 import affiliate


def _request():
    return Request({"type": "http", "headers": [], "method": "GET", "path": "/api/v1/affiliate/offers/123",
                    "query_string": b"", "server": ("testserver", 80), "scheme": "http"})


def _row(offer_id=321):
    return {
        "id": offer_id, "type": "gear", "provider_name": "Verified partner",
        "provider_product_id": "SKU-321", "title": "Wireless mouse", "category": "gear_mouse",
        "brand": "Brand", "merchant": "Merchant", "description": "Product description",
        "price_minor": 129000, "original_price_minor": None, "discount_percent": None,
        "currency": "THB", "availability": "available", "region": "TH", "platforms": ["PC"],
        "specifications": {}, "features": [], "subscription_period": None, "renewal_terms": None,
        "cancellation_info": None, "source_name": "Partner catalog", "source_url": "https://source.test/p/321",
        "last_updated": "2026-12-12T00:00:00Z", "destination_url": "https://out.test/p/321",
        "image_url": None, "image_rights_note": None, "image_rights_source_url": None,
        "image_rights_checked_at": None, "image_rights_expires_at": None,
        "merchandising_order": 0, "merchandising_category": None, "merchandising_featured": None,
    }


class _Result:
    def __init__(self, row):
        self.row = row

    def mappings(self):
        return self

    def first(self):
        if isinstance(self.row, list):
            return self.row[0] if self.row else None
        return self.row

    def __iter__(self):
        if isinstance(self.row, list):
            return iter(self.row)
        return iter(() if self.row is None else (self.row,))


class _Database:
    def __init__(self, row, sample_rows=(), overlays=()):
        self.row = row
        self.sample_rows = list(sample_rows)
        self.overlays = list(overlays)
        self.statements = []

    def execute(self, statement, params):
        sql = str(statement)
        self.statements.append((sql, params))
        if "FROM data_samples" in sql:
            if 'WHERE id=:id' in sql:
                return _Result(next((row for row in self.sample_rows
                                     if row['id'] == params['id'] and row['state'] == 'active'), None))
            return _Result([row for row in self.sample_rows if row['entity_type'] == params['kind']])
        if "FROM market_merchandising" in sql:
            ids = set(params.get('ids', []))
            return _Result([row for row in self.overlays
                            if row['entity_type'] == params.get('kind') and row['entity_id'] in ids])
        return _Result(self.row)


def _preview(monkeypatch, db):
    @contextmanager
    def marketplace(*args, **kwargs):
        yield db, None

    monkeypatch.setattr(affiliate, "marketplace", marketplace)
    monkeypatch.setattr(affiliate, "native_preview", lambda request: True)
    monkeypatch.setattr(affiliate, "allowed_destination", lambda url: True)
    monkeypatch.setattr(affiliate, "allowed_source", lambda url: True)
    monkeypatch.setattr(affiliate, "synthetic", lambda *values: False)
    monkeypatch.setattr(affiliate, 'market_enabled', lambda _db, _market: True)


def test_preview_detail_queries_real_id_directly_past_mixed_list_cap(monkeypatch):
    db = _Database(_row(321))
    _preview(monkeypatch, db)

    result = affiliate.public_offer(_request(), 321)

    assert result["offer"]["id"] == 321
    (sql, params), = db.statements
    assert "WHERE o.id=:id AND o.state='published'" in sql
    assert "LEFT JOIN market_merchandising" in sql
    assert params == {"id": 321}


@pytest.mark.parametrize("sample_id", [810000000, 810000023, 820000000, 820000023])
def test_preview_sample_ids_resolve_only_when_market_has_no_real_offer(monkeypatch, sample_id):
    # Listing query is empty, so the market may use its sample inventory.
    db = _Database(None)
    _preview(monkeypatch, db)

    result = affiliate.public_offer(_request(), sample_id)

    assert result["offer"]["id"] == sample_id
    assert result["offer"]["is_sample"] is True
    assert len(db.statements) == 3
    (sql, params), = db.statements[:1]
    assert "o.type=COALESCE(:type,o.type)" in sql
    assert params == {"type": "gear" if sample_id < 820000000 else "membership"}
    assert "FROM data_samples" in db.statements[1][0]
    assert "FROM market_merchandising" in db.statements[2][0]


def test_preview_sample_id_is_hidden_when_market_has_eligible_real_offer(monkeypatch):
    db = _Database(_row(321))
    _preview(monkeypatch, db)

    with pytest.raises(HTTPException) as error:
        affiliate.public_offer(_request(), 810000000)

    assert error.value.status_code == 404


@pytest.mark.parametrize(('sample_id', 'kind', 'market'), [
    (8_800_000_000_000_101, 'affiliate_gear', 'gear'),
    (8_800_000_000_000_102, 'affiliate_membership', 'membership'),
])
def test_preview_dynamic_managed_sample_resolves_by_exact_kind_and_visibility(monkeypatch, sample_id, kind, market):
    from datetime import datetime, timezone

    sample = {'id': sample_id, 'entity_type': kind, 'title': 'Managed sample',
              'description': 'Display only', 'price_minor': 12000, 'game_id': None,
              'state': 'active', 'converted_id': None, 'version': 1,
              'updated_at': datetime.now(timezone.utc)}
    db = _Database(None, sample_rows=[sample])
    _preview(monkeypatch, db)

    result = affiliate.public_offer(_request(), sample_id)

    assert result['offer']['id'] == sample_id
    assert result['offer']['entity_type'] == kind
    sample_queries = [(sql, params) for sql, params in db.statements
                      if 'FROM data_samples' in sql and 'kind' in params]
    assert sample_queries and all(params['kind'] == kind for _, params in sample_queries)


def test_dynamic_managed_sample_hidden_by_merchandising_and_market_gate(monkeypatch):
    from datetime import datetime, timezone

    sample_id = 8_800_000_000_000_103
    sample = {'id': sample_id, 'entity_type': 'affiliate_gear', 'title': 'Hidden managed sample',
              'description': 'Display only', 'price_minor': 12000, 'game_id': None,
              'state': 'active', 'converted_id': None, 'version': 1,
              'updated_at': datetime.now(timezone.utc)}
    overlay = {'entity_type': 'affiliate_gear', 'entity_id': str(sample_id), 'visible': False,
               'category': None, 'sort_order': 0, 'featured': False, 'visible_from': None}
    db = _Database(None, sample_rows=[sample], overlays=[overlay])
    _preview(monkeypatch, db)

    with pytest.raises(HTTPException) as error:
        affiliate.public_offer(_request(), sample_id)
    assert error.value.status_code == 404

    db.statements.clear()
    monkeypatch.setattr(affiliate, 'market_enabled', lambda _db, market: market != 'gear')
    with pytest.raises(HTTPException) as error:
        affiliate.public_offer(_request(), sample_id)
    assert error.value.status_code == 404
    assert not any('FROM data_samples' in sql and params.get('kind') == 'affiliate_gear'
                   for sql, params in db.statements)


def test_managed_sample_ids_cannot_be_used_as_offer_cursors(monkeypatch):
    db = _Database(None)
    _preview(monkeypatch, db)
    with pytest.raises(HTTPException) as error:
        list(affiliate.public_offers_from_connection(db, _request(), 'gear',
                                                     after=8_800_000_000_000_101))
    assert error.value.status_code == 404


def test_both_markets_with_over_two_hundred_rows_and_withdrawn_domains(monkeypatch):
    from sqlalchemy import create_engine, text

    engine = create_engine("sqlite://")
    with engine.begin() as db:
        _preview(monkeypatch, db)
        monkeypatch.setattr(affiliate, "allowed_destination", lambda url: url.startswith("https://out.test/"))
        public_text_fields = ",".join(f"{field} TEXT" for field in affiliate.PUBLIC_FIELDS
                                      if field not in {"id", "last_updated"})
        db.execute(text(f"""CREATE TABLE affiliate_offers (
            id INTEGER PRIMARY KEY,state TEXT,last_updated INTEGER,{public_text_fields})"""))
        db.execute(text("""CREATE TABLE market_merchandising (
            entity_type TEXT,entity_id TEXT,visible BOOLEAN,visible_from TEXT,sort_order INTEGER,featured BOOLEAN,category TEXT)"""))
        db.execute(text("""INSERT INTO affiliate_offers
            (id,type,title,merchant,source_name,provider_name,provider_product_id,source_url,destination_url,state,last_updated)
            VALUES (:id,:type,'Product','Store','Source','Partner',:id,'https://source.test',:url,'published',:id)"""),
            [{"id": n, "type": "gear" if n == 1 or n > 202 else "membership",
              "url": "https://out.test/verified" if n <= 202 else "https://retired.test/old"}
             for n in range(1, 404)])
        db.execute(text("""INSERT INTO market_merchandising
            (entity_type,entity_id,visible,sort_order,featured,category)
            VALUES ('affiliate_gear','1',true,2,true,'gear_mouse')"""))
        gear = affiliate.public_offers_for_request(_request(), "gear")
        assert [row["id"] for row in gear] == [1]
        assert gear[0]["category"] == "gear_mouse"
        assert gear[0]["featured"] is True
        assert affiliate.public_offer(_request(), 1)["offer"] == gear[0]
        assert len(affiliate.public_offers_for_request(_request(), "membership")) == 200
        with pytest.raises(HTTPException) as error:
            affiliate.public_offer(_request(), 810000000)
        assert error.value.status_code == 404
        with pytest.raises(HTTPException) as error:
            affiliate.public_offer(_request(), 403)
        assert error.value.status_code == 404
    engine.dispose()
