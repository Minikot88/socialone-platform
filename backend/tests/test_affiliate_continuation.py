"""Exercise Affiliate keyset pagination on the guarded, rolled-back PostgreSQL fixture."""
from uuid import uuid4

from sqlalchemy import text
from test_marketplace_runtime import admin_login

from app.api.v1 import affiliate
from app.main import app


def test_affiliate_continuation_and_search_cover_both_markets_in_postgres(isolated_catalog_client, monkeypatch):
    client = isolated_catalog_client
    token = uuid4().hex
    source_host, destination_host = f"{token}.catalog.example", f"{token}.merchant.example"
    monkeypatch.setenv("SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS", source_host)
    monkeypatch.setenv("SOCIALONE_AFFILIATE_ALLOWED_HOSTS", destination_host)
    monkeypatch.setattr(affiliate, "native_preview", lambda _request: False)
    staff_id = admin_login(client)["id"]
    with app.state.engine.begin() as db:
        rows = list(db.execute(text("""INSERT INTO affiliate_offers
            (type,provider_name,provider_product_id,title,category,merchant,description,region,source_name,source_url,
             destination_url,last_updated,state,created_by,updated_by,subscription_period,renewal_terms,cancellation_info)
            SELECT market,'Synthetic pagination fixture',:token || '-' || n,'Continuation ' || :token || ' ' || n,
                   'catalog','Synthetic merchant','Continuation fixture','TH','Synthetic source',:source,:destination,
                   TIMESTAMPTZ '2026-01-01 00:00:00+00' + (n % 3) * INTERVAL '1 second',
                   'published',:staff,:staff,
                   CASE WHEN market='membership' THEN '1 month' END,
                   CASE WHEN market='membership' THEN 'No automatic renewal' END,
                   CASE WHEN market='membership' THEN 'Cancel before renewal' END
            FROM (VALUES ('gear'),('membership')) AS markets(market) CROSS JOIN generate_series(1,205) AS series(n)
            RETURNING id,type,last_updated"""), {"token": token, "source": f"https://{source_host}/catalog",
                                                   "destination": f"https://{destination_host}/catalog",
                                                   "staff": staff_id}).mappings())

    listing = "/api/v1/affiliate/offers"
    gear_cursor = None
    for market in ("gear", "membership"):
        expected = sorted((row for row in rows if row["type"] == market),
                          key=lambda row: (row["last_updated"], row["id"]), reverse=True)
        start = client.get(listing, params={"type": market})
        assert start.status_code == 200
        first_page = start.json()["offers"]
        assert len(first_page) == 200
        cursor = first_page[-1]["id"]
        rest = client.get(listing, params={"type": market, "after": cursor})
        assert rest.status_code == 200
        remaining = rest.json()["offers"]
        assert [row["id"] for row in first_page + remaining] == [row["id"] for row in expected]
        assert client.get(listing, params={"type": market, "after": remaining[-1]["id"]}).json() == {"offers": []}
        if market == "gear":
            gear_cursor = cursor

    found = client.get("/api/v1/market/search", params={"q": token, "size": 100, "page": 5})
    assert found.status_code == 200
    assert found.json()["total"] == 410
    assert len(found.json()["items"]) == 10

    assert gear_cursor is not None
    assert client.get(listing, params={"type": "membership", "after": gear_cursor}).status_code == 404
    with app.state.engine.begin() as db:
        db.execute(text("UPDATE affiliate_offers SET state='archived' WHERE id=:id"), {"id": gear_cursor})
    assert client.get(listing, params={"type": "gear", "after": gear_cursor}).status_code == 404
