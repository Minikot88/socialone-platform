"""Security regression checks for the two literal domain route prefixes."""

from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.main import app

PREFIXES = ("/api", "/api/v1")
REHEARSAL_ORIGIN = "http://127.0.0.1:18015"
IDENTITY_FIELDS = {
    "id", "email", "name", "role", "balance", "membership", "csrf",
    "is_owner", "permissions", "staff_role",
}


def _register(client, prefix):
    credentials = {"email": f"alias-{uuid4().hex}@local.test", "password": uuid4().hex}
    response = client.post(f"{prefix}/register", json={"name": "Alias Rehearsal", **credentials})
    assert response.status_code == 200
    return credentials, response.json()["user"]


def _assert_error(response, status, detail):
    assert response.status_code == status, response.request.url.path
    if response.json() != {"error": detail}:
        pytest.fail(f"Unexpected error envelope for {response.request.url.path}", pytrace=False)


@pytest.mark.parametrize(("login_prefix", "other_prefix"), (PREFIXES, PREFIXES[::-1]))
def test_mixed_prefix_session_and_csrf(isolated_catalog_client, login_prefix, other_prefix):
    client = isolated_catalog_client
    for prefix in PREFIXES:
        _assert_error(client.get(f"{prefix}/admin/dashboard"), 401, "กรุณาเข้าสู่ระบบ")

    credentials, account = _register(client, other_prefix)
    client.cookies.clear()
    login = client.post(f"{login_prefix}/login", json=credentials)
    assert login.status_code == 200
    user = login.json()["user"]
    if set(user) != IDENTITY_FIELDS:
        pytest.fail("Login returned an unexpected identity projection", pytrace=False)
    assert user["id"] == account["id"]
    assert user["role"] == "customer"
    assert user["permissions"] == []
    assert user["is_owner"] is False
    assert login.headers["Cache-Control"] == "no-store"
    cookie_attributes = {part.strip().lower() for part in login.headers["Set-Cookie"].split(";")[1:]}
    assert {"path=/", "httponly", "samesite=strict"} <= cookie_attributes

    for prefix in (other_prefix, login_prefix):
        me = client.get(f"{prefix}/me")
        assert me.status_code == 200
        if me.json().get("user") != user:
            pytest.fail(f"Session identity changed at {prefix}/me", pytrace=False)
        _assert_error(client.get(f"{prefix}/admin/dashboard"), 403, "ต้องใช้สิทธิ์ผู้ดูแลระบบ")
        for headers in ({}, {"X-CSRF-Token": "incorrect-test-value"}):
            _assert_error(client.post(f"{prefix}/logout", json={}, headers=headers), 403, "CSRF token ไม่ถูกต้อง")
        foreign_origin = {"X-CSRF-Token": user["csrf"], "Origin": "http://example.invalid"}
        _assert_error(client.post(f"{prefix}/logout", json={}, headers=foreign_origin), 403,
                      "อนุญาตเฉพาะหน้าเว็บ Local ที่กำหนด")

    logout = client.post(f"{other_prefix}/logout", json={}, headers={"X-CSRF-Token": user["csrf"]})
    assert logout.status_code == 200
    assert logout.json() == {"ok": True}
    if client.cookies:
        pytest.fail("Logout retained a session cookie", pytrace=False)
    for prefix in PREFIXES:
        me = client.get(f"{prefix}/me")
        assert me.status_code == 200
        assert me.json()["user"] is None
        _assert_error(client.get(f"{prefix}/wallet"), 401, "กรุณาเข้าสู่ระบบ")


def test_order_detail_and_status_aliases_enforce_customer_ownership(isolated_catalog_client):
    client = isolated_catalog_client
    _, owner = _register(client, "/api/v1")
    csrf = {"X-CSRF-Token": owner["csrf"]}
    catalog = client.get("/api/v1/services")
    assert catalog.status_code == 200
    service = next(row for row in catalog.json()["services"] if row["id"] == 101)
    request = {"service_id": service["id"], "quantity": service["minimum"]}
    quote = client.post("/api/v1/quote", json=request, headers=csrf)
    assert quote.status_code == 200
    total = 2 * quote.json()["total"]
    credit = client.post("/api/topup", json={"amount": max(total, 100), "request_id": uuid4().hex}, headers=csrf)
    assert credit.status_code == 200
    targets = [f"https://example.invalid/{uuid4().hex}" for _ in range(2)]
    purchase = client.post("/api/v1/mock-orders", json={
        **request, "targets": targets, "request_id": uuid4().hex, "expected_total": total, "mode": "TEST",
    }, headers=csrf)
    assert purchase.status_code == 200
    order_id, second_id = purchase.json()["orders"]
    params = [("id", order_id), ("id", second_id)]
    details = []
    for prefix in PREFIXES:
        detail = client.get(f"{prefix}/order-detail", params={"id": order_id})
        assert detail.status_code == 200
        payload = detail.json()
        assert set(payload) == {"order", "events", "refills"}
        assert set(payload["order"]) == {
            "id", "service_name", "target", "status", "quantity", "total", "created", "refill", "cancel",
            "refunded", "mode",
        }
        assert (payload["order"]["id"], payload["order"]["target"], payload["order"]["mode"]) == (
            order_id, targets[0], "TEST",
        )
        details.append(payload)
        statuses = client.get(f"{prefix}/mock-status", params=params * 10)
        assert statuses.status_code == 200
        assert statuses.json() == {"statuses": {str(order_id): "pending", str(second_id): "pending"}}
    assert details[0] == details[1]

    _, other = _register(client, "/api")
    assert other["id"] != owner["id"]
    for prefix in PREFIXES:
        _assert_error(client.get(f"{prefix}/order-detail", params={"id": order_id}), 404, "ไม่พบคำสั่งซื้อ")
        _assert_error(client.get(f"{prefix}/mock-status", params=params), 404, "ไม่พบคำสั่งซื้อ")


@pytest.fixture
def parser_client(monkeypatch):
    """Run the real ASGI stack without its lifespan or any database access."""
    class NoDatabase:
        def connect(self):
            pytest.fail("Request should end before database access", pytrace=False)

    monkeypatch.setenv("SOCIALONE_HTTP_PORT", "18015")
    monkeypatch.setattr(app.state, "engine", NoDatabase(), raising=False)
    client = TestClient(app, base_url=REHEARSAL_ORIGIN, headers={"Origin": REHEARSAL_ORIGIN})
    yield client
    client.close()


def test_aliases_bound_requests_and_redact_validation_errors(parser_client):
    sample = "synthetic-private-marker"
    json_headers = {"Content-Type": "application/json"}
    for prefix in PREFIXES:
        path = f"{prefix}/login"
        _assert_error(parser_client.post(path, content=b"{}"), 415, "ต้องส่ง JSON")
        at_limit = b" " * 65534 + b"{}"
        _assert_error(parser_client.post(path, content=at_limit, headers=json_headers),
                      422, "ข้อมูลคำขอไม่ถูกต้อง")
        _assert_error(parser_client.post(path, content=b" " + at_limit, headers=json_headers),
                      413, "ข้อมูลมีขนาดใหญ่เกินกำหนด")
        _assert_error(parser_client.post(path, content=f'{{"password":"{sample}"', headers=json_headers),
                      400, "JSON ไม่ถูกต้อง")
        _assert_error(parser_client.post(path, json=[sample]), 400, "JSON ไม่ถูกต้อง")
        _assert_error(parser_client.post(path, json={"email": "sanitized@local.test", "password": [sample]}),
                      422, "ข้อมูลคำขอไม่ถูกต้อง")
        _assert_error(parser_client.post(f"{prefix}/profile", json={"name": sample, "role": "admin"}),
                      400, "ข้อมูลคำขอไม่ถูกต้อง")

        detail = f"{prefix}/order-detail"
        for ids in (("1", "2"), ("", "1"), ("1", "")):
            _assert_error(parser_client.get(detail, params=[("id", value) for value in ids]),
                          400, "คำขอไม่ถูกต้อง")
        _assert_error(parser_client.get(detail, params={"unrecognized": sample}), 400, "ข้อมูลคำขอไม่ถูกต้อง")
        _assert_error(parser_client.get(f"{prefix}/mock-status", params=[("id", "1")] * 21),
                      400, "คำขอไม่ถูกต้อง")


def test_unknown_paths_return_router_404_before_parsing_or_authentication(parser_client):
    for prefix in PREFIXES:
        for resource in ("missing-domain-resource", "admin/missing-domain-resource"):
            path = f"{prefix}/{resource}"
            _assert_error(parser_client.get(path), 404, "Not Found")
            _assert_error(parser_client.post(path, content=b"malformed"), 404, "Not Found")
