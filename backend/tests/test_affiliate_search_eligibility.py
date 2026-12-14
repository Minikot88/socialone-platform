"""Offline checks for shared public Affiliate eligibility and search projection."""
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from app.api.v1 import affiliate, affiliate_collection, storefront_search
from app.api.v1.market_access import RouteContext
from app.sample_offers import SAMPLE_ID_RANGES, sample_offers

SEARCH_PATH = "/api/v1/market/search"


def offer(offer_id: int, market: str = "gear", **overrides):
    return {
        **dict.fromkeys(affiliate.PUBLIC_FIELDS),
        "id": offer_id,
        "type": market,
        "state": "published",
        "title": f"Catalog search offer {offer_id}",
        "category": f"{market}_category",
        "merchant": "Reviewed storefront",
        "brand": "Reviewed brand",
        "description": "Public description",
        "region": "TH",
        "platforms": ["Windows"],
        "features": [],
        "specifications": {},
        "provider_name": "Reviewed partner",
        "provider_product_id": f"external-unindexed-{offer_id}",
        "source_name": "Reviewed catalog",
        "source_url": f"https://catalog.test/source-unindexed-{offer_id}",
        "destination_url": f"https://merchant.test/outbound-unindexed-{offer_id}",
        "last_updated": datetime(2026, 12, 12, tzinfo=UTC),
        "review_private_note": f"private-review-unindexed-{offer_id}",
        **overrides,
    }


class _Rows(list):
    def mappings(self):
        return self

    def first(self):
        return next(iter(self), None)


def _offer_order(row):
    return -row["merchandising_order"], row["last_updated"], row["id"]


def _joined_offer(row):
    return {"merchandising_order": 0, "merchandising_category": None, "merchandising_featured": None, **row}


class _Marketplace:
    def __init__(self):
        self.offers = []
        self.favorites = {}

    @contextmanager
    def begin(self):
        yield self

    def scalar(self, statement, parameters=None):
        sql = str(statement)
        if "FROM locale_settings" in sql:
            return parameters["locale"] in {"th", "en", "ja", "ar"}
        if "FROM business_settings" in sql:
            return True
        assert "FROM website_revisions" in sql
        return {}

    def execute(self, statement, parameters=None):
        sql = str(statement)
        if "FROM affiliate_interests" in sql:
            assert "i.user_id=:uid AND o.type=:market AND o.state='published'" in sql
            assert "LEFT JOIN market_merchandising" in sql
            assert "(mm.visible IS NULL OR mm.visible)" in sql
            assert "mm.visible_from<=CURRENT_TIMESTAMP" in sql
            saved = self.favorites.get(parameters["uid"], set())
            return _Rows({**_joined_offer(row), "saved_at": row["last_updated"],
                          "subscribed_at": None, "viewed_at": None}
                         for row in self.offers if row["id"] in saved and row["type"] == parameters["market"]
                         and row["state"] == "published")
        if "FROM affiliate_offers" not in sql:
            return _Rows([])
        assert "LEFT JOIN market_merchandising" in sql
        if "WHERE o.id=:id AND o.state='published'" in sql:
            return _Rows(_joined_offer(row) for row in self.offers
                         if row["state"] == "published" and row["id"] == parameters["id"])
        assert "ORDER BY COALESCE(mm.sort_order,0),o.last_updated DESC,o.id DESC" in sql
        assert "WHERE o.state='published'" in sql
        rows = (_joined_offer(row) for row in self.offers if row["state"] == "published"
                and (parameters["type"] is None or row["type"] == parameters["type"]))
        if "after_id" in parameters:
            assert "o.type=:type" in sql
            assert "COALESCE(mm.sort_order,0)>:after_order" in sql
            assert "(o.last_updated,o.id)<(:after_updated,:after_id)" in sql
            anchor = -parameters["after_order"], parameters["after_updated"], parameters["after_id"]
            rows = (row for row in rows if _offer_order(row) < anchor)
        else:
            assert "o.type=COALESCE(:type,o.type)" in sql
        return _Rows(sorted(rows, key=_offer_order, reverse=True))


@pytest.fixture
def affiliate_browser(monkeypatch):
    db = _Marketplace()
    app = FastAPI()
    app.state.engine = db
    app.include_router(affiliate.router)
    app.include_router(affiliate_collection.router)
    app.include_router(storefront_search.router)
    monkeypatch.setenv("SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS", "catalog.test,catalog.example")
    monkeypatch.setenv("SOCIALONE_AFFILIATE_ALLOWED_HOSTS", "merchant.test")
    monkeypatch.setattr(affiliate, "native_preview", lambda _request: False)
    monkeypatch.setattr(affiliate, "local_storefront", lambda: False)
    monkeypatch.setattr(storefront_search, "public_services", lambda _db, **_kwargs: [])

    def session(*_args, **_kwargs):
        pytest.fail("Public search and listing must not resolve a customer session")

    monkeypatch.setattr(RouteContext, "session", session)
    with TestClient(app) as browser:
        yield db, browser


def search(browser, term, *, locale="th", headers=None, **pagination):
    response = browser.get(SEARCH_PATH, params={"q": term, "locale": locale, **pagination}, headers=headers)
    assert response.status_code == 200
    return response.json()


@pytest.mark.parametrize("profile", ["plain", "preview", "local"])
def test_search_and_listing_apply_publication_and_both_current_host_policies(affiliate_browser, monkeypatch, profile):
    db, browser = affiliate_browser
    db.offers = [
        offer(31, title="Catalog search ＳＰＥＣ หูฟัง"),
        offer(41, "membership"),
        offer(51, state="draft"),
        offer(61, "membership", state="archived"),
        offer(71, source_url="https://source-withdrawn.test/item"),
        offer(81, "membership", destination_url="https://destination-withdrawn.test/item"),
        offer(91, merchant="Synthetic offer merchant"),
        offer(101, "membership", source_url="https://catalog.example/example"),
    ]
    monkeypatch.setattr(affiliate, "native_preview", lambda _request: profile == "preview")
    monkeypatch.setattr(affiliate, "local_storefront", lambda: profile == "local")

    expected = {"31", "41", "91", "101"} if profile == "plain" else {"31", "41"}
    listing_ids = set()
    for market in ("gear", "membership"):
        listing = browser.get("/api/v1/affiliate/offers", params={"type": market})
        assert listing.status_code == 200
        listing_ids.update(str(row["id"]) for row in listing.json()["offers"])

    anonymous = search(browser, "Catalog search")
    alleged_customer = search(browser, "Catalog search", headers={"Authorization": "Bearer local-account"})
    assert anonymous == alleged_customer
    assert anonymous["total"] == len(expected)
    assert {row["ref"] for row in anonymous["items"]} == listing_ids == expected
    assert search(browser, "spec", locale="en")["items"] == [{
        "kind": "affiliate_gear",
        "name": "Catalog search ＳＰＥＣ หูฟัง",
        "ref": "31",
        "route": {"path": "/offers/gear", "query": {"offer": "31"}},
    }]
    assert search(browser, "หูฟัง")["total"] == 1
    assert search(browser, "41")["items"] == [{
        "kind": "affiliate_membership",
        "name": "Catalog search offer 41",
        "ref": "41",
        "route": {"path": "/offers/membership", "query": {"offer": "41"}},
    }]


def test_search_marks_fallback_per_market_after_applying_eligibility(affiliate_browser, monkeypatch):
    db, browser = affiliate_browser
    db.offers = [offer(31), offer(41, "membership", destination_url="https://withdrawn.test/item")]
    gear_sample = str(next(iter(SAMPLE_ID_RANGES["gear"])))
    membership_sample = sample_offers("membership")[0]
    sample_id = str(membership_sample["id"])

    assert search(browser, sample_id)["total"] == 0
    monkeypatch.setattr(affiliate, "local_storefront", lambda: True)
    assert search(browser, gear_sample)["total"] == 0
    assert search(browser, membership_sample["title"])["items"] == [{
        "kind": "affiliate_membership",
        "name": membership_sample["title"],
        "ref": sample_id,
        "is_sample": True,
        "route": {"path": "/offers/membership", "query": {"offer": sample_id}},
    }]
    assert search(browser, "Catalog search offer 41")["total"] == 0

    db.offers.extend(offer(index, "membership", source_url="https://withdrawn.test/item")
                     for index in range(200, 405))
    db.offers.append(offer(42, "membership"))
    assert search(browser, sample_id)["total"] == 0
    assert search(browser, "Catalog search offer 42")["total"] == 1


def test_public_search_does_not_index_urls_or_private_offer_metadata(affiliate_browser):
    db, browser = affiliate_browser
    db.offers = [offer(31, specifications={"Internal token": "specification-unindexed",
                                          "ＳＥＣＲＥＴ": "also-unindexed",
                                          "Measurements": {"credential": "nested-specification-unindexed"}},
                       features=["OLED", {"credential": "nested-feature-unindexed"}])]

    assert search(browser, "Catalog search offer 31")["items"] == [{
        "kind": "affiliate_gear",
        "name": "Catalog search offer 31",
        "ref": "31",
        "route": {"path": "/offers/gear", "query": {"offer": "31"}},
    }]
    assert search(browser, "oled")["total"] == 1
    for term in ("source-unindexed", "outbound-unindexed", "external-unindexed", "private-review-unindexed",
                 "Internal token", "specification-unindexed", "also-unindexed", "nested-feature-unindexed",
                 "nested-specification-unindexed"):
        assert search(browser, term)["total"] == 0


def test_public_listing_and_detail_only_emit_displayable_specifications(affiliate_browser):
    db, browser = affiliate_browser
    db.offers = [offer(31, specifications={
        "Connection": "Wired",
        "วัสดุ": "อะลูมิเนียม",
        "Internal token": "private specification data",
        "ＳＥＣＲＥＴ": "private specification data",
        "Measurements": {"credential": "nested object data"},
        "Colors": ["nested list data"],
        "Blank": "  ",
    })]

    listing = browser.get("/api/v1/affiliate/offers", params={"type": "gear"})
    detail = browser.get("/api/v1/affiliate/offers/31")
    assert listing.status_code == detail.status_code == 200
    listed_offer, = listing.json()["offers"]
    assert listed_offer == detail.json()["offer"]
    assert listed_offer["specifications"] == {"Connection": "Wired", "วัสดุ": "อะลูมิเนียม"}
    assert "review_private_note" not in listed_offer


def test_public_search_is_identical_for_customers_with_different_private_collections(affiliate_browser, monkeypatch):
    db, browser = affiliate_browser
    db.offers = [offer(31, specifications={"Connection": "Wired", "Internal": "private metadata"},
                       merchandising_category="gear_mouse", merchandising_featured=True), offer(32)]
    db.favorites = {1: {31}, 2: {32}}
    first = {"Authorization": "Bearer synthetic-buyer-a"}
    second = {"Authorization": "Bearer synthetic-buyer-b"}

    def session(handler, _connection, *, csrf):
        assert not csrf
        uid = {first["Authorization"]: 1, second["Authorization"]: 2}.get(handler.headers.get("Authorization"))
        if uid is None:
            raise HTTPException(401, "Sign in required")
        return {"id": uid, "role": "customer"}

    monkeypatch.setattr(RouteContext, "session", session)
    collection_path = "/api/v1/affiliate/collection"
    market = {"type": "gear"}
    assert browser.get(collection_path, params=market).status_code == 401
    first_collection = browser.get(collection_path, params=market, headers=first).json()
    second_collection = browser.get(collection_path, params=market, headers=second).json()
    assert first_collection["favorite_ids"] == [31]
    assert first_collection["offers"][0]["specifications"] == {"Connection": "Wired"}
    assert first_collection["offers"][0]["category"] == "gear_mouse"
    assert first_collection["offers"][0]["featured"] is True
    assert second_collection["favorite_ids"] == [32]
    anonymous = search(browser, "Catalog search")
    assert search(browser, "Catalog search", headers=first) == anonymous
    assert search(browser, "Catalog search", headers=second) == anonymous
    assert {item["ref"] for item in anonymous["items"]} == {"31", "32"}


def listing(browser, market=None, after=None):
    params = {key: value for key, value in {"type": market, "after": after}.items() if value is not None}
    return browser.get("/api/v1/affiliate/offers", params=params)


def test_search_and_listing_continue_past_two_hundred_eligible_rows_in_each_market(affiliate_browser):
    db, browser = affiliate_browser
    first_stamp = datetime(2026, 12, 12, tzinfo=UTC)
    expected_refs = set()
    for market, first in (("gear", 1), ("membership", 501)):
        rows = [offer(index, market, last_updated=first_stamp + timedelta(hours=index % 2))
                for index in range(first, first + 205)]
        db.offers.extend(rows)
        db.offers.append(offer(first + 300, market, destination_url="https://withdrawn.test/item"))
        expected = [row["id"] for row in sorted(rows, key=lambda row: (row["last_updated"], row["id"]), reverse=True)]
        first_page = listing(browser, market).json()["offers"]
        continuation = listing(browser, market, first_page[-1]["id"]).json()["offers"]
        assert len(first_page) == 200
        assert [row["id"] for row in first_page + continuation] == expected
        assert listing(browser, market, continuation[-1]["id"]).json() == {"offers": []}
        expected_refs.update(map(str, expected))

    actual_refs = set()
    for page in range(1, 6):
        response = search(browser, "Catalog search", page=page, size=100)
        assert response["total"] == 410
        assert len(response["items"]) == (100 if page < 5 else 10)
        actual_refs.update(row["ref"] for row in response["items"])
    assert actual_refs == expected_refs


def test_exactly_two_hundred_offers_end_with_empty_continuation_and_no_samples(affiliate_browser, monkeypatch):
    db, browser = affiliate_browser
    db.offers = [offer(index) for index in range(1, 201)]
    monkeypatch.setattr(affiliate, "local_storefront", lambda: True)
    initial = listing(browser, "gear").json()["offers"]
    assert len(initial) == 200
    assert listing(browser, "gear", initial[-1]["id"]).json() == {"offers": []}
    assert listing(browser, "membership").json()["offers"][0]["is_sample"] is True


def test_continuation_requires_an_eligible_cursor_in_its_market(affiliate_browser, monkeypatch):
    db, browser = affiliate_browser
    db.offers = [offer(1), offer(2, "membership"), offer(3, state="draft"), offer(4, state="archived"),
                 offer(5, source_url="https://source-withdrawn.test/item"),
                 offer(6, destination_url="https://destination-withdrawn.test/item"),
                 offer(7, merchant="Synthetic merchant")]
    monkeypatch.setattr(affiliate, "native_preview", lambda _request: True)

    assert listing(browser, after=1).status_code == 422
    for malformed in ("0", "-1", "1.0", "x", "9007199254740992"):
        assert listing(browser, "gear", malformed).status_code == 422
    for query in ("type=gear&after=7&after=1", "type=membership&type=gear&after=1"):
        assert browser.get(f"/api/v1/affiliate/offers?{query}").status_code == 422
    for hidden in (2, 3, 4, 5, 6, 7, 999, SAMPLE_ID_RANGES["gear"].start):
        assert listing(browser, "gear", hidden).status_code == 404
    assert listing(browser, "gear", 1).json() == {"offers": []}


def test_search_matches_multiple_affiliate_terms_and_preserves_exact_ranking(affiliate_browser):
    db, browser = affiliate_browser
    db.offers = [offer(31, title="Monitor WIRED", specifications={"Refresh rate": "240 Hz"}),
                 offer(32, title="240 wired", specifications={"Refresh rate": "240 Hz"}),
                 offer(33, title="Monitor WIRED", specifications={"Refresh rate": "60 Hz"})]

    assert [item["ref"] for item in search(browser, "２４０ wired")["items"]] == ["32", "31"]
    assert [item["ref"] for item in search(browser, "Wired refresh rate 240")["items"]] == ["32", "31"]
    other = {"kind": "product", "name": "Wired monitor", "ref": "p", "search": "wired monitor 240", "exact": []}
    assert [item["ref"] for item in storefront_search.rank_public_candidates([other], "240 wired")] == ["p"]


@pytest.mark.parametrize(("locale", "term"), [("ja", "ゲーミングマウス"), ("th", "เมาส์เกมมิ่ง"), ("ar", "فأرة ألعاب")])
def test_search_matches_the_localized_affiliate_category_label(affiliate_browser, locale, term):
    db, browser = affiliate_browser
    db.offers = [offer(31, category="gaming_mouse"), offer(32, category="gear_headset")]

    assert [row["ref"] for row in search(browser, term, locale=locale)["items"]] == ["31"]
