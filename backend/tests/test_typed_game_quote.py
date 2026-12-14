"""Exercise the actual session, CSRF and quote rules without opening a database."""

from unittest.mock import MagicMock, Mock

import pytest
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.testclient import TestClient
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.v1 import compatibility, domain_routes, game_quote
from app.main import http_error, validation_error
from socialone import session_digest

PATH = "/api/v1/game-quote"


@pytest.fixture
def browser(monkeypatch):
    app = FastAPI()
    app.add_exception_handler(StarletteHTTPException, http_error)
    app.add_exception_handler(RequestValidationError, validation_error)
    app.include_router(domain_routes.router)
    app.include_router(game_quote.router)
    app.state.engine = MagicMock()
    db = Mock()

    def execute(sql, params):
        if "FROM sessions" in sql:
            row = None
            if params[0] == session_digest("fixture-session"):
                row = dict(id=1, email="test@example.invalid", role="customer", csrf="fixture-csrf", membership="test")
        elif "FROM role_assignments" in sql:
            row = None
        elif "FROM game_packages" in sql:
            row = dict(available=1, game_available=1, published=1, retail=1000,
                       promotion=None, cost="5.00", minimum_profit=50) if params == (7,) else None
        elif "FROM coupons" in sql:
            row = (10,) if params == ("SAVE10",) else None
        elif "FROM memberships" in sql:
            assert params == ("test",)
            row = (5,)
        else:
            pytest.fail("Unexpected query during game quote")
        return Mock(fetchone=lambda: row)

    db.execute.side_effect = execute
    monkeypatch.setattr(compatibility, "DomainConnection", lambda connection: db)
    with TestClient(app, headers={"X-CSRF-Token": "fixture-csrf"}) as client:
        client.cookies.set(compatibility.COOKIE_NAME, "fixture-session")
        yield client


def test_quote_contract(browser):
    spec = browser.get("/openapi.json").json()
    operation = spec["paths"][PATH]["post"]
    body = operation["requestBody"]
    assert body["required"]
    schema = body["content"]["application/json"]["schema"]
    assert schema["required"] == ["package_id"]
    assert set(schema["properties"]) == {"package_id", "uid", "coupon"}
    response = operation["responses"]["200"]["content"]["application/json"]["schema"]
    assert set(spec["components"]["schemas"][response["$ref"].split("/")[-1]]["required"]) == {"total", "coupon"}


def test_quote_uses_session_membership_and_coupon(browser):
    assert browser.post(PATH, json={"package_id": 7}).json() == {"total": 950, "coupon": ""}
    payload = {"package_id": 7, "uid": "0004", "coupon": "save10", "reference": "a" * 32, "expected_total": 1}
    assert browser.post(PATH, json=payload).json() == {"total": 900, "coupon": "SAVE10"}
    assert browser.post(PATH, json={"package_id": 7, "uid": "!" * 50, "coupon": ""}).status_code == 200
    assert browser.post(PATH, json={"package_id": 7, "coupon": "UNAVAILABLE"}).status_code == 400
    assert browser.post(PATH, json={"package_id": 8}).status_code == 409


def test_quote_requires_session_and_csrf(browser):
    payload = {"package_id": 7}
    assert browser.post(PATH, json=payload, headers={"X-CSRF-Token": "wrong"}).status_code == 403
    del browser.headers["X-CSRF-Token"]
    assert browser.post(PATH, json=payload).status_code == 403
    browser.cookies.clear()
    assert browser.post(PATH, json=payload).status_code == 401


def test_native_preview_rejects_quote_before_database_access(browser, monkeypatch):
    monkeypatch.setattr(compatibility, "native_preview", lambda *args, **kwargs: True)

    response = browser.post(PATH, json={"package_id": 7})

    assert response.status_code == 409
    browser.app.state.engine.connect.assert_not_called()


@pytest.mark.parametrize("payload", [
    {}, {"package_id": True}, {"package_id": 7.0}, {"package_id": "7"}, {"package_id": 0},
    {"package_id": 2**31}, {"package_id": 7, "uid": None}, {"package_id": 7, "uid": ""},
    {"package_id": 7, "uid": "abc "}, {"package_id": 7, "uid": "ก"}, {"package_id": 7, "uid": "a" * 51},
    {"package_id": 7, "coupon": None}, {"package_id": 7, "coupon": "a" * 41}, {"package_id": 7, "coupon": "x!"},
])
def test_quote_rejects_invalid_fields_before_dispatch(browser, payload):
    assert browser.post(PATH, json=payload).status_code == 422
    browser.app.state.engine.connect.assert_not_called()


def test_quote_keeps_compatibility_body_guards(browser):
    assert browser.post(PATH, content="{}").status_code == 415
    headers = {"Content-Type": "application/json"}
    assert browser.post(PATH, content=b"{", headers=headers).status_code == 400
    assert browser.post(PATH, json=[]).status_code == 400
    assert browser.post(PATH, content=b" " * 65537, headers=headers).status_code == 413
    browser.app.state.engine.connect.assert_not_called()


def test_legacy_and_typed_quote_aliases_return_the_same_valid_payload(browser):
    legacy = browser.post("/api/game-quote", json={"package_id": 7})
    typed = browser.post(PATH, json={"package_id": 7})

    assert legacy.status_code == typed.status_code == 200
    assert legacy.json() == typed.json() == {"total": 950, "coupon": ""}


def test_legacy_and_typed_quote_aliases_enforce_the_same_session_and_csrf(browser):
    for path in ("/api/game-quote", PATH):
        assert browser.post(path, json={"package_id": 7}, headers={"X-CSRF-Token": "wrong"}).status_code == 403
        del browser.headers["X-CSRF-Token"]
        assert browser.post(path, json={"package_id": 7}).status_code == 403
        browser.headers["X-CSRF-Token"] = "fixture-csrf"
        browser.cookies.clear()
        assert browser.post(path, json={"package_id": 7}).status_code == 401
        browser.cookies.set(compatibility.COOKIE_NAME, "fixture-session")


def test_legacy_and_typed_quote_aliases_keep_their_validation_status_contracts(browser):
    legacy = browser.post("/api/game-quote", json={"package_id": True})
    typed = browser.post(PATH, json={"package_id": True})

    # The legacy bridge preserves its pre-migration 400 response; the typed route
    # exposes FastAPI's request-schema 422 response.
    assert legacy.status_code == 400
    assert typed.status_code == 422
    assert legacy.json() == typed.json() == {"error": "ข้อมูลคำขอไม่ถูกต้อง"}
    browser.app.state.engine.connect.assert_not_called()


def test_legacy_and_typed_quote_aliases_share_content_type_and_body_size_guards(browser):
    invalid_json_headers = {"Content-Type": "application/json"}
    for path in ("/api/game-quote", PATH):
        assert browser.post(path, content="{}").status_code == 415
        assert browser.post(path, content=b"{", headers=invalid_json_headers).status_code == 400
        assert browser.post(path, json=[]).status_code == 400
        assert browser.post(path, content=b" " * 65537, headers=invalid_json_headers).status_code == 413
    browser.app.state.engine.connect.assert_not_called()
