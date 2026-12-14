"""Offline public-route checks for rehearsal-only game-account samples."""
from contextlib import contextmanager
from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.testclient import TestClient
from pytest import fixture, mark

from app.api.v1 import game_accounts

LISTINGS = "/api/v1/market/game-accounts/listings"
EXERCISE = {"X-SocialOne-Exercise": "automation"}


def _published_row(*, listing_id, title, code):
    return {
        "id": listing_id, "game_id": 12, "game_code": code, "game_name": "Arena",
        "title": title, "description": "", "price_minor": 10000, "currency": "THB", "rank": "Platinum",
        "level": 42, "skin_count": 18, "state": "published", "seller_contact_kind": "line",
        "seller_contact_url": "https://line.me/qa-only", "seller_contact_consent_reference": "consent",
        "seller_contact_consent_at": datetime.now(timezone.utc), "seller_contact_consent_revoked_at": None,
        "published_at": datetime.now(timezone.utc), "image_url": None, "image_alt": None,
    }


@fixture
def sample_browser(monkeypatch):
    rows = []
    dynamic_samples = []

    class Result:
        def __init__(self, items):
            self.items = items

        def mappings(self):
            return self

        def __iter__(self):
            return iter(self.items)

        def first(self):
            return next(iter(self.items), None)

        def scalar_one(self):
            return len(self.items)

    class DB:
        def execute(self, statement, params=None):
            sql = str(statement)
            assert sql.startswith("SELECT ")
            params = params or {}
            if "FROM data_samples" in sql:
                return Result([row for row in dynamic_samples if row['entity_type'] == params['kind']])
            if "FROM market_merchandising" in sql:
                return Result([])
            eligible = [row for row in rows if "concat_ws(" not in sql or not row["game_code"].startswith("QA-")]
            if sql.startswith("SELECT DISTINCT l.currency"):
                return Result([{"currency": c} for c in sorted({row["currency"] for row in eligible})])
            if sql.startswith("SELECT DISTINCT g.id, g.code, g.name"):
                games = {(row["game_id"], row["game_code"], row["game_name"]) for row in eligible}
                return Result([{"id": id_, "code": code, "name": name} for id_, code, name in sorted(games)])
            if "id" in params:
                return Result([row for row in eligible if row["id"] == params["id"]])
            if query := params.get("q"):
                eligible = [row for row in eligible if query.casefold() in row["title"].casefold()]
            if sql.startswith("SELECT COUNT(*)"):
                return Result(eligible)
            start = params["offset"]
            return Result(eligible[start:start + params["limit"]])

    @contextmanager
    def marketplace(_request, *, public):
        assert public is True
        yield DB(), None

    monkeypatch.setattr(game_accounts, "marketplace", marketplace)
    monkeypatch.setenv("SOCIALONE_REHEARSAL", "1")
    monkeypatch.setenv("SOCIALONE_FIXTURES", "1")
    monkeypatch.setenv("SOCIALONE_HTTP_PORT", "18015")
    # Requests use the mocked read-only context manager and never open a database connection.
    monkeypatch.setenv("SOCIALONE_DATABASE_URL", "postgresql+psycopg://socialone_app:unused@localhost:55433/socialone_r2_rehearsal")
    api = FastAPI()
    api.include_router(game_accounts.router)
    with TestClient(api, base_url="http://127.0.0.1:18015") as browser:
        browser.dynamic_samples = dynamic_samples
        yield browser, rows


def test_dynamic_managed_account_without_game_id_lists_and_renders_detail(sample_browser):
    browser, _ = sample_browser
    browser.dynamic_samples.append({
        'id': 8_800_000_000_000_104, 'entity_type': 'game_account',
        'title': 'Account-shaped illustration', 'description': 'No game account exists',
        'price_minor': 9900, 'game_id': None, 'state': 'active', 'converted_id': None,
        'version': 1, 'updated_at': datetime(2026, 12, 12, tzinfo=timezone.utc),
    })

    response = browser.get(LISTINGS)
    assert response.status_code == 200
    item = next(row for row in response.json()['items'] if row['id'] == 8_800_000_000_000_104)
    assert item['game_id'] is None and item['is_sample'] is True
    assert item['seller_contact_url'] is None and item['can_contact'] is False
    assert all(game['id'] is not None for game in response.json()['available_games'])

    detail = browser.get(f"{LISTINGS}/{item['id']}")
    assert detail.status_code == 200
    assert detail.json()['listing']['id'] == item['id']
    assert detail.json()['listing']['game_id'] is None


def test_samples_are_populated_paginated_and_contactless(sample_browser):
    browser, _ = sample_browser
    first_response = browser.get(LISTINGS)
    assert first_response.status_code == 200
    first = first_response.json()
    second = browser.get(LISTINGS, params={"page": 2}).json()
    assert first["total"] == second["total"] >= 25
    assert len(first["items"]) == 24
    assert len(second["items"]) == second["total"] - 24
    assert first["available_currencies"] == ["THB"]
    assert first["available_games"] == second["available_games"]
    samples = first["items"] + second["items"]
    assert len({item["id"] for item in samples}) == first["total"]
    assert {item["game_id"] for item in samples} == {game["id"] for game in first["available_games"]}
    assert len(first["available_games"]) >= 4
    assert len({item["rank"] for item in samples}) >= 6
    for item in samples:
        assert item["is_sample"] is True
        for field in ("seller_contact_kind", "seller_contact_url", "published_at", "image_url", "image_alt"):
            assert item[field] is None
    detail = browser.get(f"{LISTINGS}/{samples[0]['id']}")
    assert detail.status_code == 200 and detail.json() == {"listing": samples[0]}


def test_sample_filters_apply_before_pagination_and_keep_filter_metadata(sample_browser):
    browser, _ = sample_browser
    catalog = browser.get(LISTINGS, params={"page_size": 100}).json()
    item = catalog["items"][0]
    filters = {
        "q": f" {item['game_name'].lower()} ", "game_id": item["game_id"], "rank": item["rank"],
        "currency": item["currency"], "min_price_minor": item["price_minor"], "max_price_minor": item["price_minor"],
        "min_level": item["level"], "max_level": item["level"],
        "min_skin_count": item["skin_count"], "max_skin_count": item["skin_count"], "page_size": 1,
    }
    filtered = browser.get(LISTINGS, params=filters).json()
    assert filtered["items"] == [item] and filtered["total"] == 1
    assert filtered["available_games"] == catalog["available_games"]
    empty = browser.get(LISTINGS, params={**filters, "page": 2}).json()
    assert empty["items"] == [] and empty["total"] == 1
    assert browser.get(LISTINGS, params={"max_price_minor": 500}).status_code == 422


def test_unfiltered_real_catalog_prevents_sample_fallback_and_detail(sample_browser):
    browser, rows = sample_browser
    sample_id = browser.get(LISTINGS).json()["items"][0]["id"]
    row = _published_row(listing_id=43, title="Verified arena listing", code="ARENA")
    row["seller_contact_url"] = "https://line.me/listing-test-route"
    rows.append(row)
    real = browser.get(LISTINGS).json()
    assert real["total"] == 1 and real["items"][0]["is_sample"] is False
    assert real["items"][0]["seller_contact_url"] == row["seller_contact_url"]
    no_match = browser.get(LISTINGS, params={"q": "Diamond unavailable title"}).json()
    assert no_match["items"] == [] and no_match["total"] == 0
    assert no_match["available_currencies"] == ["THB"]
    assert real["available_games"] == no_match["available_games"] == [{"id": 12, "code": "ARENA", "name": "Arena"}]
    assert browser.get(f"{LISTINGS}/{sample_id}").status_code == 404


def test_archiving_the_last_visible_sample_for_a_game_removes_its_filter_option(sample_browser):
    browser, _ = sample_browser
    catalog = browser.get(LISTINGS, params={"page_size": 100}).json()
    game_id = catalog["available_games"][0]["id"]
    for item in catalog["items"]:
        if item["game_id"] == game_id:
            browser.dynamic_samples.append({
                "id": item["id"], "entity_type": "game_account", "title": item["title"],
                "description": item["description"], "price_minor": item["price_minor"],
                "game_id": game_id, "state": "archived", "converted_id": None,
                "version": 1, "updated_at": datetime(2026, 12, 12, tzinfo=timezone.utc),
            })

    filtered = browser.get(LISTINGS, params={"game_id": game_id}).json()
    assert filtered["total"] == 0 and filtered["items"] == []
    assert game_id not in {game["id"] for game in filtered["available_games"]}


def test_legacy_qa_listing_is_hidden_from_browse_but_remains_exercisable(sample_browser):
    browser, rows = sample_browser
    rows.append(_published_row(listing_id=36, title="QA Arena Platinum", code="QA-ARENA"))
    assert all(item["is_sample"] for item in browser.get(LISTINGS).json()["items"])
    regular_query = browser.get(LISTINGS, params={"q": "Platinum"}).json()
    assert all(item["id"] != 36 for item in regular_query["items"])
    for options in ({"params": {"q": "  QA Arena Platinum  "}}, {"headers": EXERCISE}):
        result = browser.get(LISTINGS, **options).json()
        assert result["total"] == 1 and result["items"][0]["id"] == 36
    assert browser.get(f"{LISTINGS}/36").status_code == 200


@mark.parametrize("env,value", [("SOCIALONE_FIXTURES", "0"), ("SOCIALONE_HTTP_PORT", "18014")])
def test_sample_and_legacy_qa_access_require_fixture_mode(sample_browser, monkeypatch, env, value):
    browser, rows = sample_browser
    sample_id = browser.get(LISTINGS).json()["items"][0]["id"]
    rows.append(_published_row(listing_id=36, title="QA Arena Platinum", code="QA-ARENA"))
    monkeypatch.setenv(env, value)
    response = browser.get(LISTINGS, params={"q": "QA Arena Platinum"}, headers=EXERCISE)
    assert response.status_code == 200 and response.json()["total"] == 0
    assert browser.get(f"{LISTINGS}/36").status_code == 404
    assert browser.get(f"{LISTINGS}/{sample_id}").status_code == 404


def test_local_storefront_samples_require_explicit_main_port_and_are_contactless(sample_browser, monkeypatch):
    browser, _ = sample_browser
    monkeypatch.setenv("SOCIALONE_REHEARSAL", "0")
    monkeypatch.setenv("SOCIALONE_FIXTURES", "0")
    monkeypatch.setenv("SOCIALONE_LOCAL_STOREFRONT", "1")
    monkeypatch.setenv("SOCIALONE_HTTP_PORT", "8000")
    monkeypatch.setenv("SOCIALONE_DATABASE_URL", "postgresql+psycopg://socialone_app:unused@postgres/socialone_db")

    response = browser.get(LISTINGS)
    assert response.status_code == 200
    catalog = response.json()
    assert catalog["status"] == "sample"
    assert catalog["total"] >= 25
    for item in catalog["items"]:
        assert item["is_sample"] is True
        assert item["seller_contact_kind"] is None
        assert item["seller_contact_url"] is None
    detail = browser.get(f"{LISTINGS}/{catalog['items'][0]['id']}")
    assert detail.status_code == 200
    assert detail.json()["status"] == "sample"
    assert detail.json()["listing"]["seller_contact_url"] is None


@mark.parametrize("enabled,port", [("0", "8000"), ("1", "18014"), ("1", "18015")])
def test_local_storefront_samples_stay_disabled_without_exact_opt_in(sample_browser, monkeypatch, enabled, port):
    browser, _ = sample_browser
    monkeypatch.setenv("SOCIALONE_REHEARSAL", "0")
    monkeypatch.setenv("SOCIALONE_FIXTURES", "0")
    monkeypatch.setenv("SOCIALONE_LOCAL_STOREFRONT", enabled)
    monkeypatch.setenv("SOCIALONE_HTTP_PORT", port)
    catalog = browser.get(LISTINGS).json()
    assert catalog["total"] == 0
    assert "status" not in catalog
