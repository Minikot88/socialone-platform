"""Read contracts that need business-level parity in the PostgreSQL rehearsal."""

from uuid import uuid4

import pytest
from sqlalchemy import text
from test_admin_center import grant
from test_commerce_runtime import post
from test_financial_closure import fund
from test_game_financial_closure import game
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

import term24
from app.main import app

SIGN_IN_REQUIRED = "กรุณาเข้าสู่ระบบ"
ADMIN_REQUIRED = "ต้องใช้สิทธิ์ผู้ดูแลระบบ"
PERMISSION_REQUIRED = "บัญชีนี้ไม่มีสิทธิ์สำหรับฟังก์ชันนี้"


def read_both(client, resource, *, params=None, status=200):
    payloads = []
    for prefix in ("/api", "/api/v1"):
        path = f"{prefix}/{resource}"
        response = client.get(path, params=params)
        assert response.status_code == status, path
        assert response.headers["Cache-Control"] == "no-store", path
        payloads.append(response.json())
    if payloads[0] != payloads[1]:
        pytest.fail(
            f"Read aliases returned different payloads for {resource}", pytrace=False
        )
    return payloads[0]


def test_services_orders_and_portal_aliases(isolated_catalog_client):
    client = isolated_catalog_client
    for resource in ("services", "orders", "portal"):
        assert read_both(client, resource, status=401) == {"error": SIGN_IN_REQUIRED}

    customer = create_customer(client)
    catalog = read_both(client, "services")
    service = next(row for row in catalog["services"] if row["id"] == 101)
    assert service["name"] == "Social Profile Review"
    assert "external_id" not in service
    assert "cost" not in service

    selection = {"service_id": service["id"], "quantity": service["minimum"]}
    total = post(client, "quote", selection, customer["csrf"])["total"]
    fund(client, customer, amount=max(total, 100))
    target = "https://example.invalid/read-alias-fixture"
    receipt = post(
        client,
        "mock-orders",
        {
            **selection,
            "targets": [target],
            "request_id": uuid4().hex,
            "expected_total": total,
            "mode": "TEST",
        },
        customer["csrf"],
    )
    (order_id,) = receipt["orders"]

    (order,) = read_both(client, "orders")["orders"]
    assert {key: order[key] for key in ("id", "target", "total", "status")} == {
        "id": order_id,
        "target": target,
        "total": total,
        "status": "pending",
    }
    portal = read_both(client, "portal")
    assert (portal["referral_code"], portal["total_orders"], portal["spent"]) == (
        f"DEMO-{customer['id']}",
        1,
        total,
    )

    create_customer(client)
    assert read_both(client, "orders") == {"orders": []}
    other_portal = read_both(client, "portal")
    assert (other_portal["total_orders"], other_portal["spent"]) == (0, 0)


def test_mock_game_read_aliases_preserve_ownership_and_staff_permissions(
    isolated_catalog_client,
):
    client = isolated_catalog_client
    for resource in ("game-store", "game-history"):
        assert read_both(client, resource, status=401) == {"error": SIGN_IN_REQUIRED}

    package_id = game(client, admin_login(client))
    customer = create_customer(client)
    store = read_both(client, "game-store")
    product = next(
        row
        for row in store["games"]
        if any(p["id"] == package_id for p in row["packages"])
    )
    package = next(row for row in product["packages"] if row["id"] == package_id)
    assert product["source"] == "mock"
    assert package == {"id": package_id, "name": "Synthetic package", "retail": 200}

    fund(client, customer)
    uid = "000123"
    receipt = post(
        client,
        "game-order",
        {
            "package_id": package_id,
            "uid": uid,
            "expected_total": 200,
            "reference": uuid4().hex,
            "mode": "MOCK",
        },
        customer["csrf"],
    )
    order_id = receipt["id"]
    params = {"id": order_id}
    history = read_both(client, "game-history")
    (order,) = history["orders"]
    assert (
        order["id"],
        order["uid"],
        order["mode"],
        order["retail"],
        order["status"],
    ) == (
        order_id,
        uid,
        "MOCK",
        200,
        "pending",
    )
    assert "provider_order_id" not in order
    assert history["provider_ledger"] == []
    assert history["finance_totals"] is None
    detail = read_both(client, "game-order-detail", params=params)
    assert detail["order"] == {**order, "coupon": None}
    assert set(detail) == {"order", "events"}
    assert [event["status"] for event in detail["events"]] == ["pending"]

    client.cookies.clear()
    assert read_both(client, "game-order-detail", params=params, status=401) == {
        "error": SIGN_IN_REQUIRED
    }
    staff = create_customer(client)
    assert read_both(client, "game-order-detail", params=params, status=404) == {
        "error": "ไม่พบรายการเติมเกม"
    }
    assert read_both(client, "game-history")["orders"] == []
    for resource in ("admin/game-catalog", "admin/game-orders"):
        assert read_both(client, resource, status=403) == {"error": ADMIN_REQUIRED}

    grant(client, staff, ["catalog", "orders"])
    login_customer(client, staff)
    catalog = read_both(client, "admin/game-catalog")
    saved = next(row for row in catalog["packages"] if row["id"] == package_id)
    assert (saved["game_id"], saved["retail"], saved["published"]) == (
        product["id"],
        200,
        1,
    )
    assert any(row["id"] == product["id"] for row in catalog["games"])

    admin_history = read_both(client, "admin/game-orders")
    staff_order = next(row for row in admin_history["orders"] if row["id"] == order_id)
    assert staff_order == {**order, "poll_state": None, "provider_order_id": None}
    assert admin_history["finance_totals"] is None
    assert admin_history["provider_ledger"] == []
    staff_detail = read_both(client, "game-order-detail", params=params)
    assert staff_detail["order"]["id"] == order_id
    assert staff_detail["events"] == detail["events"]
    assert "provider" not in staff_detail
    assert "approval" not in staff_detail


def test_admin_hub_aliases_scope_support_staff_data(isolated_catalog_client):
    client = isolated_catalog_client
    assert read_both(client, "admin/operations", status=401) == {
        "error": SIGN_IN_REQUIRED
    }
    customer = create_customer(client)
    assert read_both(client, "admin/operations", status=403) == {
        "error": ADMIN_REQUIRED
    }
    ticket = {"subject": "Read alias fixture", "message": "Synthetic support request"}
    receipt = post(client, "ticket", ticket, customer["csrf"])

    staff = create_customer(client)
    grant(client, staff, ["support"])
    login_customer(client, staff)
    assert read_both(client, "admin/dashboard") == {
        "stats": {},
        "orders": [],
        "services": [],
        "provider_configured": False,
        "mock_provider": None,
    }
    operations = read_both(client, "admin/operations")
    saved = next(row for row in operations["tickets"] if row["id"] == receipt["id"])
    assert (saved["subject"], saved["status"]) == (ticket["subject"], "open")
    assert operations["role_data"] is None
    assert operations["provider_allowed"] is False
    assert operations["provider_balance"] is None
    for field in ("users", "wallet_customers", "ledger", "audit", "drafts", "sync"):
        assert operations[field] == [], field
    assert read_both(client, "admin/game-provider", status=403) == {
        "error": PERMISSION_REQUIRED
    }


def test_game_provider_aliases_read_only_the_local_snapshot(
    isolated_catalog_client, monkeypatch
):
    client = isolated_catalog_client
    monkeypatch.delenv("SOCIALONE_24TERM_ENABLED", raising=False)
    monkeypatch.delenv("SOCIALONE_24TERM_LOW_BALANCE_THB", raising=False)
    monkeypatch.setattr(term24, "key_value", lambda: "")
    staff = create_customer(client)
    grant(client, staff, ["provider"])
    login_customer(client, staff)
    with app.state.engine.begin() as db:
        db.execute(
            text("""INSERT INTO provider_balance_snapshots(provider_id,balance,currency)
            VALUES('24term','123.45','THB') ON CONFLICT(provider_id) DO UPDATE
            SET balance=excluded.balance,currency=excluded.currency""")
        )

    provider = read_both(client, "admin/game-provider")
    (balance,) = provider["balance"]
    assert (balance["balance"], balance["currency"]) == ("123.45", "THB")
    assert provider["live_dispatch"] is False
    assert provider["read_enabled"] is False
    assert provider["key_configured"] is False
    assert provider["capabilities"]["submit"] is False
    assert provider["audit"] == []
