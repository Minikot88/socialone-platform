"""SocialOne V4 integration checks on the isolated rehearsal database."""
import os
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

from sqlalchemy import text

from app.main import app
from app.providers import http_transport

PORT = os.environ.get("SOCIALONE_HTTP_PORT", "8014")
ORIGIN = f"http://127.0.0.1:{PORT}"


def create_customer(client):
    response = client.post("/api/v1/register", json={
        "name": "Rehearsal Customer", "email": f"v4-{uuid4().hex}@local.test",
        "password": "OnlyForLocalTest123!",
    })
    assert response.status_code == 200
    return response.json()["user"]


def test_readiness_and_openapi(client):
    assert client.get("/api/v1/health").json()["database"] == "postgresql"
    database_health = client.get("/api/v1/health/database")
    assert database_health.status_code == 200
    assert database_health.json()["database"] == "postgresql"
    assert client.get("/api/v1/ready").status_code == 200
    assert "/api/v1/login" in client.get("/openapi.json").json()["paths"]
    assert client.get("/api/v1/health").headers["X-Request-ID"]
    assert client.get("/api/v1/health", headers={"Host": "example.invalid"}).status_code == 403


def test_session_rbac_and_password_upgrade(client):
    account = create_customer(client)
    assert client.cookies.get("socialone_v4_session")
    assert client.get("/api/v1/admin/dashboard").status_code == 403
    with app.state.engine.connect() as connection:
        assert connection.scalar(text("SELECT password FROM users WHERE id=:id"), {
            "id": account["id"],
        }).startswith("$argon2id$")
    assert client.post("/api/v1/checkin", json={}, headers={"Origin": "http://example.invalid"}).status_code == 403
    assert client.post("/api/v1/checkin", json={}).status_code == 403
    headers = {"X-CSRF-Token": account["csrf"]}
    assert client.post("/api/v1/checkin", json={}, headers=headers).json()["recorded"]
    assert not client.post("/api/v1/checkin", json={}, headers=headers).json()["recorded"]
    assert client.post("/api/v1/logout", json={}, headers=headers).status_code == 200
    assert client.get("/api/v1/wallet").status_code == 401
    assert client.post("/api/v1/login", json={"email": account["email"], "password": "OnlyForLocalTest123!"}).status_code == 200


def test_concurrent_orders_and_wallet_consistency(client):
    account = create_customer(client)
    csrf = {"X-CSRF-Token": account["csrf"]}
    service = next(item for item in client.get("/api/v1/services").json()["services"] if item["id"] == 101)
    assert client.post("/api/v1/topup", json={"amount": service["price"], "request_id": uuid4().hex}, headers=csrf).status_code == 200
    order = {"service_id": service["id"], "target": "https://example.invalid/demo", "quantity": 1}

    def submit(reference):
        return client.post("/api/v1/order", json={**order, "request_id": reference}, headers=csrf)

    requests = [uuid4().hex, uuid4().hex]
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(submit, requests))
    assert sorted(result.status_code for result in results) == [200, 400]
    winner = next(index for index, result in enumerate(results) if result.status_code == 200)
    order_id = results[winner].json()["order"]
    retry = submit(requests[winner])
    assert retry.json() == {"order": order_id, "status": "pending", "duplicate": True}
    assert client.post("/api/v1/order", json={**order, "request_id": uuid4().hex, "mode": "LIVE"}, headers=csrf).status_code == 400
    wallet = client.get("/api/v1/wallet").json()
    assert wallet["balance"] == sum(entry["amount"] for entry in wallet["ledger"]) == 0
    with app.state.engine.connect() as connection:
        assert connection.scalar(text("SELECT count(*) FROM order_events WHERE order_id=:id"), {"id": order_id}) == 1


def test_fixture_catalog_and_provider_balance_isolation(isolated_catalog_client, monkeypatch):
    client = isolated_catalog_client
    monkeypatch.setenv("SOCIALONE_DEMO", "1")
    monkeypatch.setenv("SOCIAL_API_ENABLED", "1")
    monkeypatch.setenv("SOCIAL_API_KEY", "fixture-social")
    monkeypatch.setenv("SOCIALONE_24TERM_ENABLED", "true")
    monkeypatch.setenv("SOCIALONE_24TERM_API_KEY", "fixture-term")
    code = "00-" + uuid4().hex[:8]
    service_id = str(uuid4().int % 10**16 + 1)
    game = {"product_code": code, "name": "Synthetic game", "product_type": "gtopup"}
    calls = []

    def fixture(method, url, _headers, body, **_kwargs):
        http_transport.validate_request(method, url, body)
        target = urlsplit(url)
        calls.append((method, target.hostname, target.path))
        if target.hostname == "24social.in.th":
            if parse_qs(body)["action"] == ["balance"]:
                return 200, {"balance": "19.100", "currency": "THB"}
            return 200, [{"service": service_id, "name": "Synthetic review", "rate": "3.20"}]
        result = {
            "/api/v1/products": [game],
            "/api/v1/products/detail": {
                "product": game,
                "product_detail": [{"package_id": "007", "name": "Fixture pack", "price": "10.125"}],
            },
            "/api/v1/balance": {"balance": "50.250", "currency": "THB"},
        }[target.path]
        return 200, {"success": True, "code": "OK", "statusCode": 200, "data": result}

    monkeypatch.setattr(http_transport, "read_json", fixture)
    with app.state.engine.connect() as connection:
        recorded_costs = connection.execute(text("""SELECT order_id,kind,amount,currency
            FROM game_provider_ledger ORDER BY order_id,kind""")).all()
    signed_in = client.post("/api/v1/login", json={"email": "admin@local.test", "password": "LocalAdmin123!"})
    assert signed_in.status_code == 200
    headers = {"X-CSRF-Token": signed_in.json()["user"]["csrf"]}
    assert client.post("/api/v1/admin/settings", json={"provider_allowed": 1}, headers=headers).status_code == 200
    for endpoint, body in (
        ("game-provider", {"action": "sync"}),
        ("game-provider", {"action": "balance"}),
        ("provider", {"action": "services", "import_drafts": True}),
        ("provider", {"action": "balance"}),
    ):
        response = client.post("/api/v1/admin/" + endpoint, json=body, headers=headers)
        assert response.status_code == 200, (endpoint, response.json())
    assert client.post("/api/v1/admin/live-order", json={}, headers=headers).status_code == 403
    assert len(calls) == 5
    with app.state.engine.connect() as connection:
        assert connection.execute(text("""
            SELECT gp.external_id,gp.cost,gp.published FROM game_packages gp
            JOIN game_products g ON g.id=gp.game_id WHERE g.code=:code
        """), {"code": code}).one() == ("007", "10.125", 0)
        assert connection.scalar(text("SELECT review_status FROM provider_drafts WHERE external_id=:id"), {
            "id": service_id,
        }) == "pending"
        balances = dict(connection.execute(text(
            "SELECT provider_id,balance FROM provider_balance_snapshots"
        )).tuples().all())
        assert balances == {"24term": "50.250", "24social": "19.100"}
        assert connection.execute(text("""SELECT order_id,kind,amount,currency
            FROM game_provider_ledger ORDER BY order_id,kind""")).all() == recorded_costs
