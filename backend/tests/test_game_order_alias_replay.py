"""Game checkout replay over both HTTP paths on the isolated QA database."""

from uuid import uuid4

import pytest
from sqlalchemy import text
from test_commerce_runtime import post
from test_financial_closure import fund, wallet
from test_game_financial_closure import game
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

from app.main import app


@pytest.mark.parametrize(("first", "alias"), [("/api/v1", "/api"), ("/api", "/api/v1")])
def test_game_order_replay_survives_unpublication_and_debits_once(isolated_catalog_client, first, alias):
    client = isolated_catalog_client
    package_id = game(client, admin_login(client))
    customer = create_customer(client)
    fund(client, customer)
    body = {"package_id": package_id, "uid": "000123", "reference": uuid4().hex, "expected_total": 200}

    def checkout(prefix, payload, status=200):
        response = client.post(f"{prefix}/game-order", json=payload, headers={"X-CSRF-Token": customer["csrf"]})
        assert response.status_code == status, response.text
        return response.json()

    receipt = checkout(first, body)
    order_id = receipt["id"]
    assert receipt == {"id": order_id, "duplicate": False}

    owner = admin_login(client)
    post(client, "admin/game-publish", {"id": package_id, "publish": 0,
         "note": "Synthetic QA package withdrawn after checkout"}, owner["csrf"])
    customer = login_customer(client, customer)

    assert checkout(alias, body) == {"id": order_id, "duplicate": True}
    checkout(alias, {**body, "uid": "different-player"}, 409)
    checkout(first, {**body, "reference": uuid4().hex}, 404)
    account = wallet(client)
    assert account["balance"] == 9800
    assert [(row["reference"], row["amount"]) for row in account["ledger"] if row["kind"] == "game_order"] == [
        (f"game:{order_id}", -200),
    ]

    with app.state.engine.connect() as db:
        assert db.scalar(text("SELECT count(*) FROM game_orders WHERE user_id=:id"), {"id": customer["id"]}) == 1
        assert db.scalar(text("SELECT count(*) FROM game_order_events WHERE order_id=:id"), {"id": order_id}) == 1
        assert db.scalar(text("SELECT count(*) FROM game_provider_ledger WHERE order_id=:id"), {"id": order_id}) == 0
