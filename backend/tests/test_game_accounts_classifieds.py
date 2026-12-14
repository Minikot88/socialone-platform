"""Unit and route-contract checks for the contact-only game-account catalog."""
import re
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone

import pytest
from fastapi import HTTPException, Request
from pydantic import ValidationError
from sqlalchemy import text

from app.api.v1 import game_accounts, international
from app.api.v1.game_accounts import (
    _PUBLIC_CONTACT_ELIGIBILITY_SQL,
    _PUBLIC_LISTING_ELIGIBILITY_SQL,
    GameAccountListingInput,
    _available_currencies_query,
    _contact_host_allowed,
    _listing_filter_query,
    _listing_fingerprint,
    _public_listing,
    _publication_blockers,
    _require_distinct_reviewer,
    _require_fresh_review,
    router,
)


def listing_payload(**changes):
    return {
        "game_id": 73,
        "title": "QA example listing",
        "description": "QA-only validation payload; never persisted.",
        "price_minor": 125000,
        "currency": "THB",
        "rank": "Diamond",
        "level": 60,
        "skin_count": 8,
        "seller_contact_kind": "line",
        "seller_contact_url": "https://line.me/qa-contact",
        "seller_contact_consent_reference": "private-consent-reference",
        "seller_contact_consent_at": datetime.now(timezone.utc),
        "ownership_evidence_reference": None,
        "ownership_verified_at": None,
        "game_policy_evidence_reference": None,
        "game_policy_verified_at": None,
        "image_url": None,
        "image_alt": None,
        "image_rights_note": None,
        "image_rights_source_url": None,
        "image_rights_checked_at": None,
        "image_rights_expires_at": None,
        **changes,
    }


def test_listing_input_validates_contact_host_and_contact_kind():
    line = GameAccountListingInput.model_validate(listing_payload())
    assert line.seller_contact_kind == "line"
    facebook = GameAccountListingInput.model_validate(listing_payload(
        seller_contact_kind="facebook", seller_contact_url="https://www.facebook.com/qa-contact",
    ))
    assert facebook.seller_contact_kind == "facebook"
    with pytest.raises(ValidationError):
        GameAccountListingInput.model_validate(listing_payload(seller_contact_url="https://evil.example/"))
    with pytest.raises(ValidationError):
        GameAccountListingInput.model_validate(listing_payload(
            seller_contact_kind="line", seller_contact_url="https://www.facebook.com/",
        ))
    with pytest.raises(ValidationError):
        GameAccountListingInput.model_validate(listing_payload(seller_contact_url="http://line.me/"))


def test_contact_port_has_no_sql_bind_in_listing_count_or_currency_statements():
    listing, params = _listing_filter_query(q="rank", min_level=0)
    assert not text(_available_currencies_query()).compile().params
    for sql in (listing, listing.partition(" ORDER BY ")[0]):
        assert set(text(sql).compile().params) <= set(params)


def test_public_listing_queries_execute_on_postgres(client):
    for suffix in ("", "?q=rank&min_level=0&page=2&page_size=5"):
        response = client.get("/api/v1/market/game-accounts/listings" + suffix)
        assert response.status_code == 200
        payload = response.json()
        assert payload["total"] >= len(payload["items"])
        assert isinstance(payload["available_currencies"], list)
        assert payload["page"] == (2 if suffix else 1)


def test_contact_hosts_are_exact_https_allowlist():
    assert _contact_host_allowed("https://line.me/R/ti/p/")
    assert _contact_host_allowed("https://lin.ee/abc")
    assert _contact_host_allowed("https://facebook.com/qa-contact")
    assert _contact_host_allowed("https://www.facebook.com/qa-contact")
    assert _contact_host_allowed("https://line.me:443/qa-contact")
    assert _contact_host_allowed("https://www.facebook.com:443/qa-contact")
    assert not _contact_host_allowed("https://line.me//qa-contact")
    assert not _contact_host_allowed("https://line.me:444/qa-contact")
    assert not _contact_host_allowed("https://line.me:0443/qa-contact")
    assert not _contact_host_allowed("https://line.me.attacker.example/")
    assert not _contact_host_allowed("https://m.facebook.com/")
    assert not _contact_host_allowed("https://user:pass@line.me/")
    sql_contact_patterns = re.findall(r"~\* '([^']+)'", _PUBLIC_CONTACT_ELIGIBILITY_SQL)
    assert len(sql_contact_patterns) == 2
    for url in (
        "https://line.me/qa-contact", "https://lin.ee/abc", "https://line.me:443/qa-contact",
        "https://facebook.com/qa-contact", "https://www.facebook.com:443/qa-contact",
    ):
        assert _contact_host_allowed(url) == any(re.match(pattern, url, re.IGNORECASE) for pattern in sql_contact_patterns)
    for url in (
        "https://line.me:444/qa-contact", "https://line.me:0443/qa-contact",
        "https://line.me//qa-contact", "https://evil.example/qa",
    ):
        assert _contact_host_allowed(url) == any(re.match(pattern, url, re.IGNORECASE) for pattern in sql_contact_patterns)


def test_public_projection_excludes_private_review_and_rights_evidence():
    now = datetime.now(timezone.utc)
    row = {
        "id": 4, "game_id": 73, "game_code": "example-game", "game_name": "Example Game",
        "title": "Reviewed account listing", "description": "Listing detail", "price_minor": 125000,
        "currency": "THB", "rank": "Diamond", "level": 60, "skin_count": 8,
        "seller_contact_kind": "line", "seller_contact_url": "https://line.me/qa-contact",
        "seller_contact_consent_reference": "private-consent-reference",
        "seller_contact_consent_at": now - timedelta(days=1), "seller_contact_consent_revoked_at": None,
        "ownership_evidence_reference": "private-ownership-reference", "ownership_verified_at": now,
        "game_policy_evidence_reference": "private-game-policy-reference", "game_policy_verified_at": now,
        "image_url": "https://images.example/listing.png", "image_alt": "Game account listing",
        "image_rights_note": "rights proof", "image_rights_source_url": "https://rights.example/terms",
        "image_rights_checked_at": now - timedelta(minutes=1),
        "image_rights_expires_at": now + timedelta(days=1), "state": "published", "published_at": now,
        "created_by": 11, "reviewed_by": 12, "updated_by": 12,
    }
    public = _public_listing(row, now=now)
    assert public["seller_contact_url"] == "https://line.me/qa-contact"
    assert public["image_url"] == row["image_url"]
    assert not {"seller_contact_consent_reference", "ownership_evidence_reference",
                "game_policy_evidence_reference", "image_rights_note", "created_by",
                "reviewed_by", "updated_by", "state"}.intersection(public)

    expired = _public_listing({**row, "image_rights_expires_at": now - timedelta(seconds=1)}, now=now)
    assert expired["image_url"] is None
    revoked = _public_listing({**row, "seller_contact_consent_revoked_at": now}, now=now)
    assert revoked is None
    stale = _public_listing({**row, "seller_contact_consent_at": now - timedelta(days=366)}, now=now)
    assert stale is None
    future = _public_listing({**row, "seller_contact_consent_at": now + timedelta(minutes=1)}, now=now)
    assert future is None
    missing_consent = _public_listing({**row, "seller_contact_consent_reference": None}, now=now)
    assert missing_consent is None
    missing_timestamp = _public_listing({**row, "seller_contact_consent_at": None}, now=now)
    assert missing_timestamp is None


def test_publication_requires_ownership_policy_consent_and_image_proof():
    row = GameAccountListingInput.model_validate(listing_payload()).model_dump()
    blockers = _publication_blockers(row, now=datetime.now(timezone.utc))
    assert {"ownership", "game_policy"}.issubset(set(blockers))
    assert "image_rights" not in blockers
    assert "seller_contact_consent" not in blockers

    with_image = GameAccountListingInput.model_validate(listing_payload(
        image_url="https://images.example/listing.png", image_alt="Example listing",
        image_rights_note="rights proof", image_rights_source_url="https://rights.example/terms",
        image_rights_checked_at=datetime.now(timezone.utc),
    )).model_dump()
    assert "image_rights" not in _publication_blockers(with_image, now=datetime.now(timezone.utc))

    verified = {
        **row,
        "ownership_evidence_reference": "owner-proof-reference",
        "ownership_verified_at": datetime.now(timezone.utc),
        "game_policy_evidence_reference": "game-policy-reference",
        "game_policy_verified_at": datetime.now(timezone.utc),
    }
    assert _publication_blockers(verified, now=datetime.now(timezone.utc)) == []
    assert "seller_contact_consent" in _publication_blockers(
        {**verified, "seller_contact_consent_revoked_at": datetime.now(timezone.utc)},
    )
    assert "seller_contact_consent" in _publication_blockers(
        {**verified, "seller_contact_consent_at": datetime.now(timezone.utc) + timedelta(minutes=1)},
    )
    assert "seller_contact_consent" in _publication_blockers(
        {**verified, "seller_contact_consent_at": datetime.now(timezone.utc) - timedelta(days=366)},
    )


def test_review_requires_distinct_reviewer_and_unchanged_snapshot():
    listing = {"id": 4, "state": "pending_review", "title": "QA-only payload"}
    draft = {**listing, "state": "draft", "updated_by": 11}
    review = {"state": "pending", "submitted_by": 11, "fingerprint": _listing_fingerprint(draft)}
    with pytest.raises(HTTPException) as duplicate_reviewer:
        _require_distinct_reviewer(review, actor_id=11)
    assert duplicate_reviewer.value.status_code == 403
    _require_distinct_reviewer(review, actor_id=12)
    _require_fresh_review(review, {**draft, "state": "pending_review", "updated_by": 11})
    with pytest.raises(HTTPException) as changed:
        _require_fresh_review(review, {**listing, "title": "changed"})
    assert changed.value.status_code == 409
    with pytest.raises(HTTPException) as closed:
        _require_fresh_review({**review, "state": "rejected"}, listing)
    assert closed.value.status_code == 409


def test_public_filter_query_contains_bounded_game_price_rank_level_and_skin_filters():
    statement, params = _listing_filter_query(
        game_id=73, min_price_minor=1000, max_price_minor=200000, currency="THB",
        rank="Diamond", min_level=20, max_level=80, min_skin_count=2, max_skin_count=20,
        q="  Old match  ", limit=24, offset=48,
    )
    assert "state='published'" in statement
    for column in ("game_id", "price_minor", "rank", "level", "skin_count"):
        assert column in statement
    assert "strpos(lower(l.title),lower(:q))>0" in statement
    assert "strpos(lower(g.name),lower(:q))>0" in statement
    assert params == {
        "game_id": 73, "min_price_minor": 1000, "max_price_minor": 200000, "currency": "THB",
        "rank": "Diamond", "min_level": 20, "max_level": 80,
        "min_skin_count": 2, "max_skin_count": 20, "q": "Old match", "limit": 24, "offset": 48,
    }


def test_listing_image_requires_complete_rights_evidence_before_write():
    with pytest.raises(ValidationError):
        GameAccountListingInput.model_validate(listing_payload(
            image_url="https://images.example/listing.png", image_alt="Example listing",
        ))
    with pytest.raises(ValidationError):
        GameAccountListingInput.model_validate(listing_payload(
            image_url="https://images.example/listing.png", image_alt="Example listing",
            image_rights_note="rights proof", image_rights_source_url="https://rights.example/terms",
        ))
    complete = GameAccountListingInput.model_validate(listing_payload(
        image_url="https://images.example/listing.png", image_alt="Example listing",
        image_rights_note="rights proof", image_rights_source_url="https://rights.example/terms",
        image_rights_checked_at=datetime.now(timezone.utc),
    ))
    assert complete.image_url == "https://images.example/listing.png"


def test_listing_image_rejects_hostname_that_cannot_be_normalized():
    with pytest.raises(ValidationError) as error:
        GameAccountListingInput.model_validate(listing_payload(image_url="https://images..example/listing.png"))
    assert error.value.errors()[0]["loc"] == ("image_url",)


def test_listing_price_bounds_require_currency_and_apply_exact_currency():
    with pytest.raises(HTTPException) as no_currency:
        _listing_filter_query(min_price_minor=100, max_price_minor=500)
    assert no_currency.value.status_code == 422

    statement, params = _listing_filter_query(
        min_price_minor=100, max_price_minor=500, currency="USD",
    )
    assert "l.price_minor>=:min_price_minor" in statement
    assert "l.price_minor<=:max_price_minor" in statement
    assert "l.currency=:currency" in statement
    assert params["currency"] == "USD"


def test_public_listing_query_searches_before_pagination_and_returns_page_contract(monkeypatch):
    captured = []

    class Result:
        def __init__(self, statement):
            self.statement = str(statement)

        def scalar_one(self):
            return 27

        def mappings(self):
            if self.statement.startswith("SELECT DISTINCT l.currency"):
                # Simulates an eligible listing found only beyond the current page.
                return [{"currency": "JPY"}]
            if self.statement.startswith("SELECT DISTINCT g.id, g.code, g.name"):
                return [{"id": 82, "code": "CAMPUS", "name": "Campus"}]
            return []

    class DB:
        def execute(self, statement, params=None):
            captured.append((str(statement), (params or {}).copy()))
            return Result(statement)

    @contextmanager
    def public_marketplace(_request, *, public=False, **_kwargs):
        assert public is True
        yield DB(), None

    monkeypatch.setattr(game_accounts, "marketplace", public_marketplace)
    request = Request({
        "type": "http", "method": "GET", "path": "/api/v1/market/game-accounts/listings",
        "headers": [], "query_string": b"", "server": ("127.0.0.1", 18015),
        "client": ("127.0.0.1", 12000), "scheme": "http",
    })
    result = game_accounts.public_listings(request, q="rare rank", page=2, page_size=24, currency="USD")

    assert result == {
        "items": [], "total": 27, "page": 2, "page_size": 24,
        "available_currencies": ["JPY"],
        "available_games": [{"id": 82, "code": "CAMPUS", "name": "Campus"}],
    }
    assert len(captured) == 4
    count_sql, count_params = captured[0]
    listing_sql, listing_params = captured[1]
    currencies_sql, currencies_params = captured[2]
    games_sql, games_params = captured[3]
    assert count_sql.startswith("SELECT COUNT(*)")
    assert "strpos(lower(l.title),lower(:q))>0" in count_sql
    assert "ORDER BY" not in count_sql
    assert _PUBLIC_CONTACT_ELIGIBILITY_SQL in count_sql
    assert _PUBLIC_CONTACT_ELIGIBILITY_SQL in listing_sql
    for required in (
        "l.seller_contact_consent_reference IS NOT NULL",
        "l.seller_contact_consent_at IS NOT NULL",
        "l.seller_contact_consent_at <= now()",
        "l.seller_contact_consent_at >= now() - interval '365 days'",
        "l.seller_contact_consent_revoked_at IS NULL",
        "l.seller_contact_kind='line'",
        "l.seller_contact_kind='facebook'",
    ):
        assert required in count_sql
        assert required in listing_sql
    assert listing_sql.index("strpos(lower(l.title)") < listing_sql.index("LIMIT :limit OFFSET :offset")
    assert listing_params["q"] == "rare rank"
    assert listing_params["currency"] == "USD"
    assert listing_params["offset"] == 24
    assert listing_params["limit"] == 24
    assert count_params["q"] == listing_params["q"]
    assert currencies_sql == _available_currencies_query()
    assert currencies_sql.startswith("SELECT DISTINCT l.currency")
    assert _PUBLIC_LISTING_ELIGIBILITY_SQL in currencies_sql
    assert "LIMIT" not in currencies_sql and "OFFSET" not in currencies_sql
    assert ":q" not in currencies_sql and ":currency" not in currencies_sql
    assert currencies_params == {}
    assert games_sql.split(" FROM ", 1)[1].split(" ORDER BY ", 1)[0] == (
        currencies_sql.split(" FROM ", 1)[1].split(" ORDER BY ", 1)[0]
    )
    assert "concat_ws(" in games_sql and games_params == {}


def test_available_currency_query_excludes_hidden_rows_and_ignores_current_filters():
    query = _available_currencies_query()
    assert "SELECT DISTINCT l.currency" in query
    assert _PUBLIC_LISTING_ELIGIBILITY_SQL in query
    assert "l.state='published'" in query
    assert "g.source='live'" in query and "g.available>0" in query
    assert _PUBLIC_CONTACT_ELIGIBILITY_SQL in query
    assert not any(token in query for token in ("pending_review", "rejected", "archived", ":q", ":currency"))
    assert "LIMIT" not in query and "OFFSET" not in query


def test_router_exposes_contact_only_public_and_staff_moderation_routes():
    routes = {(route.path, method) for route in router.routes for method in (route.methods or set())}
    expected = {
        ("/api/v1/market/game-accounts/listings", "GET"),
        ("/api/v1/market/game-accounts/listings/{listing_id}", "GET"),
        ("/api/v1/market/game-accounts/staff/listings", "POST"),
        ("/api/v1/market/game-accounts/staff/listings/{listing_id}/review", "POST"),
        ("/api/v1/market/game-accounts/staff/reviews/{review_id}/decision", "POST"),
        ("/api/v1/market/game-accounts/staff/listings/{listing_id}/archive", "POST"),
        ("/api/v1/market/game-accounts/staff/listings/{listing_id}/revoke-contact-consent", "POST"),
    }
    assert expected.issubset(routes)


def test_empty_game_accounts_snapshot_remains_out_of_index_and_schema(monkeypatch):
    class LocaleDB:
        @staticmethod
        def scalar(_statement, _params):
            return True

    @contextmanager
    def public_marketplace(_request, *, public=False, **_kwargs):
        assert public is True
        yield LocaleDB(), None

    monkeypatch.setattr(international, "marketplace", public_marketplace)
    request = Request({
        "type": "http", "method": "GET", "path": "/api/v1/market/render-snapshot",
        "headers": [], "query_string": b"", "server": ("127.0.0.1", 18015),
        "client": ("127.0.0.1", 12000), "scheme": "http",
    })
    snapshot = international.render_snapshot(request, locale="th", path="game-accounts")
    assert snapshot["summary"] is None
    assert snapshot["search_published"] is False
    assert snapshot["alternates"] == []
    assert snapshot["seo_policy"] == {"include_in_sitemap": False, "emit_schema": False}

