"""Verify game API payloads without PostgreSQL, provider calls or a local server."""

import pytest
from pydantic import ValidationError

import game_topup
import term24
from app.api.v1.game_contracts import GET, POST

TIMESTAMP = "2026-12-12 01:02:03"
CUSTOMER_ORDER = {
    "id": 12, "mode": "MOCK", "game_name": "Fixture game", "package_name": "Fixture pack",
    "uid": "0007", "retail": 925, "status": "pending", "created": TIMESTAMP,
}
CUSTOMER_HISTORY = {
    "orders": [CUSTOMER_ORDER], "discrepancies": [], "finance_totals": None,
    "review_queue": [], "provider_ledger": [],
}
CHECKOUT = {
    "package_id": 7, "uid": "0007", "coupon": "save10",
    "expected_total": 925, "reference": "fixture-order-ref", "mode": "MOCK",
}


def assert_round_trip(model, payload):
    assert model.model_validate(payload).model_dump(mode="json", exclude_unset=True) == payload


def test_registries_cover_current_domain():
    assert set(GET) == game_topup.READS
    assert set(POST) == set(game_topup.POSTS)
    for registry in (GET, POST):
        for model_pair in registry.values():
            for model in model_pair:
                assert model.model_json_schema()


@pytest.mark.parametrize("path", sorted(GET))
def test_game_queries_allow_omitting_all_parameters(path):
    assert_round_trip(GET[path][0], {})


def test_order_detail_query_preserves_scalar_text_for_domain_validation():
    query_model = GET["game-order-detail"][0]
    for value in ("0007", "invalid", ""):
        assert_round_trip(query_model, {"id": value})
    with pytest.raises(ValidationError):
        query_model.model_validate({"id": ["7"]})


@pytest.mark.parametrize(("path", "payload"), [
    ("game-quote", {"package_id": 7}),
    ("game-quote", CHECKOUT),
    ("game-order", CHECKOUT),
    ("game-order", {**CHECKOUT, "mode": "LIVE", "expected_total": 0}),
    ("admin/game-metadata", {"id": 7, "category": "RPG"}),
    ("admin/game-image", {"id": 7, "approve": 1, "note": "Synthetic illustration rights"}),
    ("admin/game-fixture", {"code": "game-7", "external_id": "0007", "game_name": "Fixture game",
                           "name": "Fixture pack", "cost": "12.5010", "description": "Synthetic"}),
    ("admin/game-price", {"id": 7, "amount": 2000, "confirmed": True}),
    ("admin/game-price", {"id": 7, "amount": 2000, "minimum_profit": 25, "promotion": 1800, "confirmed": True}),
    ("admin/game-price", {"id": 7, "amount": 2000, "promotion": "", "confirmed": True}),
    ("admin/game-price", {"id": 7, "amount": 2000, "promotion": None, "confirmed": True}),
    ("admin/game-publish", {"id": 7, "publish": 0, "note": "Synthetic unpublish reason"}),
    ("admin/game-finalize", {"id": 7, "status": "unsupported"}),
    ("admin/game-live-intent", {"package_id": 7, "uid": "0007", "cap": "12.5010", "reason": "Synthetic"}),
    ("admin/game-provider", {"action": "balance"}),
    ("admin/game-provider", {"action": "incremental", "code": "0007"}),
    ("admin/game-existing-status", {"provider_order_id": "0007", "reason": "Synthetic", "follow": True}),
    ("admin/game-v2-status", {"orders": "0007,0008", "reason": "Synthetic"}),
])
def test_request_representations_round_trip(path, payload):
    assert_round_trip(POST[path][0], payload)


@pytest.mark.parametrize(("path", "payload"), [
    ("game-order", {**CHECKOUT, "expected_total": "925"}),
    ("game-order", {**CHECKOUT, "expected_total": 925.0}),
    ("game-order", {**CHECKOUT, "uid": 7}),
    ("game-quote", {"package_id": True}),
    ("game-quote", {"package_id": 0}),
    ("game-quote", {"package_id": 7, "uid": None}),
    ("game-quote", {"package_id": 7, "coupon": "x!"}),
    ("game-quote", {"package_id": 7, "unexpected": "value"}),
    ("admin/game-price", {"id": 7, "amount": 2000, "confirmed": True, "promotion": True}),
    ("admin/game-price", {"id": 7, "amount": 2000}),
    ("admin/game-price", {"id": 7, "amount": 2000, "confirmed": False}),
    ("admin/game-live-intent", {"package_id": 7, "uid": "0007", "cap": 12.501, "reason": "Synthetic"}),
    ("admin/game-existing-status", {"provider_order_id": 7, "reason": "Synthetic", "follow": 1}),
])
def test_requests_reject_invalid_wire_types_and_unexpected_fields(path, payload):
    with pytest.raises(ValidationError):
        POST[path][0].model_validate(payload)


def test_customer_order_history_rejects_internal_fields_and_finance_rows():
    model = GET["game-history"][1]
    assert_round_trip(model, CUSTOMER_HISTORY)
    for field in ("provider_order_id", "poll_state", "expected_cost", "user_id"):
        payload = {**CUSTOMER_HISTORY, "orders": [{**CUSTOMER_ORDER, field: "fixture"}]}
        with pytest.raises(ValidationError):
            model.model_validate(payload)
    with pytest.raises(ValidationError):
        model.model_validate({**CUSTOMER_HISTORY, "provider_ledger": [None]})


def test_public_catalog_only_accepts_allowlisted_fields_and_preserves_optional_media():
    model = GET["game-store"][1]
    package = {"id": 7, "name": "Fixture pack", "retail": 925}
    game = {"id": 1, "name": "Fixture game", "description": "", "source": "live",
            "popular": None, "category": None, "image": None, "packages": [package]}
    assert_round_trip(model, {"games": [game]})
    with pytest.raises(ValidationError):
        model.model_validate({"games": [{**game, "packages": [{**package, "cost": "7.55"}]}]})


def test_order_detail_preserves_customer_and_admin_response_shapes():
    model = GET["game-order-detail"][1]
    customer = {"order": {**CUSTOMER_ORDER, "coupon": None},
                "events": [{"status": "pending", "created": TIMESTAMP}]}
    assert_round_trip(model, customer)
    admin = {
        **customer,
        "order": {**customer["order"], "provider_order_id": "0007", "reference": "fixture-ref"},
        "provider": {"id": "0007", "order_id": "0007", "status": "pending", "provider_status": "pending",
                     "price": "3.1200", "refunded": None, "uid": "0007"},
        "approval": [{"cap": "5.00", "balance": None, "state": "approved_but_held"}],
    }
    assert_round_trip(model, admin)
    with pytest.raises(ValidationError):
        model.model_validate({**admin, "provider": {**admin["provider"], "api_key": "fixture"}})


def test_finance_totals_keep_satang_and_decimal_text():
    model = GET["admin/game-orders"][1]
    totals = {"demo_revenue": 925, "demo_profit_thb": "1.6200", "demo_refunds": 0,
              "provider_debit_thb": "7.001", "provider_refund_thb": "0",
              "provider_ledger_scope": "OBSERVED_QA_TEST_ONLY"}
    admin = {
        **CUSTOMER_HISTORY,
        "orders": [{**CUSTOMER_ORDER, "provider_order_id": None, "poll_state": None}],
        "discrepancies": [{"id": 12, "reason": "refund_unconfirmed", "expected": "7.001", "actual": None}],
        "finance_totals": totals,
        "review_queue": [{"order_id": 12, "state": "paid", "attempts": None, "deadline": None}],
        "provider_ledger": [{"order_id": 12, "kind": "debit", "amount": "7.001", "currency": "THB",
                             "created": TIMESTAMP}],
    }
    assert_round_trip(model, admin)
    with pytest.raises(ValidationError):
        model.model_validate({**admin, "finance_totals": {**totals, "demo_revenue": 925.0}})


def test_catalog_admin_preserves_cost_history_and_null_review_fields():
    model = GET["admin/game-catalog"][1]
    package = {
        "id": 7, "game_id": 1, "external_id": "0007", "name": "Fixture pack", "cost": "7.001",
        "retail": None, "available": 1, "published": 0, "review_note": None, "reviewed_by": None,
        "checked": TIMESTAMP, "promotion": None, "minimum_profit": 0, "game_name": "Fixture game",
        "source": "live", "code": "fixture-game", "image_url": None, "kind": "gtopup",
    }
    product = {"id": 1, "name": "Fixture game", "category": None, "popular": 1,
               "approved_image": None, "image_url": None, "min_price": "7.001"}
    price = {"id": 1, "package_id": 7, "cost": "7.001", "retail": None, "actor": None, "created": TIMESTAMP}
    assert_round_trip(model, {"packages": [package], "games": [product], "prices": [price]})


def test_provider_admin_preserves_read_only_capabilities_and_balance():
    model = GET["admin/game-provider"][1]
    status = {
        "read_enabled": True, "legacy_enabled": True, "key_configured": True, "live_dispatch": False,
        "read_limit": 60, "sync_interval": 60, "capabilities": term24.CAPABILITIES,
        "warnings": {"low_funds": False, "threshold": None, "last_catalog_sync": None, "catalog_stale": True},
        "balance": [{"balance": "51.02100", "currency": "THB", "checked": TIMESTAMP}],
        "sync": [{"id": 1, "action": "balance", "outcome": "ok", "games": None, "packages": None,
                  "latency_ms": 101, "created": TIMESTAMP}],
        "audit": [{"actor_id": 1, "action": "game_provider_balance", "subject": "24term", "created": TIMESTAMP}],
        "counts": [{"source": "live", "games": 3, "packages": 5}],
    }
    assert_round_trip(model, status)
    for invalid in (0, True):
        with pytest.raises(ValidationError):
            model.model_validate({**status, "live_dispatch": invalid})


@pytest.mark.parametrize("result", [
    {"games": 3, "packages": 5},
    {"games": 3, "packages": 5, "preserved_incomplete": 1},
    {"balance": "50.2510", "currency": "THB"},
    [{"service": "0007", "name": "Fixture pack", "category": "Fixture game", "rate": "5.0010",
      "type": "Package", "min": "1", "max": "1", "dripfeed": False, "refill": False, "cancel": False}],
])
def test_provider_action_results_keep_their_wire_representation(result):
    assert_round_trip(POST["admin/game-provider"][1], {"result": result})


def test_provider_status_preserves_nullable_and_optional_values():
    assert_round_trip(POST["admin/game-existing-status"][1], {
        "id": "0007", "status": "pending", "provider_status": "pending",
        "price": None, "refunded": None, "tracked": False,
    })
    assert_round_trip(POST["admin/game-v2-status"][1], {"result": {
        "0007": {"status": "paid", "provider_status": "Processing", "charge": "7.001",
                 "currency": "THB", "start_count": "0"},
        "0008": {"error": "ORDER_NOT_FOUND"},
    }})


def test_live_intent_preserves_held_and_replayed_responses():
    model = POST["admin/game-live-intent"][1]
    replay = {"id": 12, "status": "held_no_spend_guarantee", "dispatched": False}
    assert_round_trip(model, replay)
    assert_round_trip(model, {**replay, "reference": "fixture-ref", "uid": "0007",
                              "game": "Fixture game", "package": "Fixture pack", "cap": "5.000",
                              "cost": "4.001", "balance": "50.1230"})
    with pytest.raises(ValidationError):
        model.model_validate({**replay, "dispatched": True})
