"""TEST wallet replay over both API prefixes in the isolated PostgreSQL rehearsal."""

from decimal import Decimal
from uuid import uuid4

import pytest
from sqlalchemy import text

from app.main import app


def _register(client, prefix):
    response = client.post(f"{prefix}/register", json={
        "name": "Wallet Alias Rehearsal",
        "email": f"wallet-alias-{uuid4().hex}@local.test",
        "password": uuid4().hex,
    })
    assert response.status_code == 200
    user = response.json()["user"]
    assert user["balance"] == 0
    return user["id"], {"X-CSRF-Token": user["csrf"]}


@pytest.mark.parametrize(("first", "alias"), [("/api", "/api/v1"), ("/api/v1", "/api")])
@pytest.mark.parametrize("operation", ["payment", "topup"])
def test_test_wallet_alias_replay_and_conflicts(isolated_catalog_client, first, alias, operation):
    client = isolated_catalog_client
    owner, csrf = _register(client, alias)
    reference, later_reference = uuid4().hex, uuid4().hex
    original = {"amount": 1751, "request_id": reference}
    if operation == "payment":
        original["channel"] = "demo-wallet"

    def write(prefix, payload, *, status=200):
        response = client.post(f"{prefix}/{operation}", json=payload, headers=csrf)
        assert response.status_code == status, response.request.url.path
        return response.json()

    def success(balance):
        return {"ok": True} if operation == "payment" else {"ok": True, "balance": balance}

    assert write(first, original) == write(alias, original) == success(1751)
    assert write(alias, {**original, "amount": 2300, "request_id": later_reference}) == success(4051)
    # A delayed retry must preserve the intervening credit and never book the original again.
    assert write(first, original) == write(alias, original) == success(4051)
    conflict = "รหัสธุรกรรมถูกใช้แล้ว" if operation == "payment" else "รหัสธุรกรรมถูกใช้กับยอดอื่นแล้ว"
    assert write(alias, {**original, "amount": 1752}, status=409) == {"error": conflict}
    if operation == "payment":
        assert write(first, {**original, "channel": "demo-transfer"}, status=409) == {"error": conflict}

    other_operation = "topup" if operation == "payment" else "payment"
    same_key = {"amount": original["amount"], "request_id": reference}
    if other_operation == "payment":
        same_key["channel"] = "demo-wallet"
    collision = client.post(f"{alias}/{other_operation}", json=same_key, headers=csrf)
    assert collision.status_code == 409
    assert set(collision.json()) == {"error"}

    def wallet(prefix):
        response = client.get(f"{prefix}/wallet")
        assert response.status_code == 200
        return response.json()

    owner_wallet = wallet(first)
    assert wallet(alias) == owner_wallet
    assert owner_wallet["balance"] == 4051
    assert [(row["kind"], row["reference"], row["amount"]) for row in owner_wallet["ledger"]] == [
        ("demo_topup", later_reference, 2300), ("demo_topup", reference, 1751),
    ]

    other, csrf = _register(client, first)
    assert other != owner
    assert wallet(alias) == {"balance": 0, "ledger": []}
    other_request = {**original, "amount": 3151}
    assert write(alias, other_request) == write(first, other_request) == success(3151)
    other_wallet = wallet(alias)
    assert wallet(first) == other_wallet
    assert other_wallet["balance"] == 3151
    assert [(row["kind"], row["reference"], row["amount"]) for row in other_wallet["ledger"]] == [
        ("demo_topup", reference, 3151),
    ]

    params = {"owner": owner, "other": other}
    with app.state.engine.connect() as db:
        receipts = db.execute(text("""
            SELECT user_id, reference, channel, amount FROM demo_payments
            WHERE user_id IN (:owner, :other)
        """), params).all()
        journal = db.execute(text("""
            SELECT user_id, reference, book, kind, currency, amount, debit_account, credit_account
            FROM financial_journal WHERE user_id IN (:owner, :other)
        """), params).all()

    entries = [(owner, reference, 1751), (owner, later_reference, 2300), (other, reference, 3151)]
    assert sorted(receipts) == (
        sorted((uid, ref, "demo-wallet", amount) for uid, ref, amount in entries) if operation == "payment" else []
    )
    assert sorted(journal) == sorted(
        (uid, ref, "test_wallet", "demo_topup", "THB", Decimal(amount) / 100, "test_funding", "wallet_liability")
        for uid, ref, amount in entries
    )
