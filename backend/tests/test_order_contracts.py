import json

import pytest
from pydantic import ValidationError

from app.api.v1.order_contracts import GET, POST


def request_payload(contracts, resource, data):
    return contracts[resource][0].model_validate(data).model_dump(exclude_unset=True)


def response_payload(contracts, resource, data):
    return contracts[resource][1].model_validate(data).model_dump(exclude_unset=True)


def test_order_routes_have_named_request_and_response_schemas():
    assert set(GET) == {"services", "orders", "wallet", "mock-status", "order-detail"}
    assert set(POST) == {"quote", "mock-orders", "order-action", "payment", "topup", "order", "cancel"}
    for request, response in (*GET.values(), *POST.values()):
        assert request.model_json_schema()["type"] == "object"
        assert response.model_json_schema()["properties"]


@pytest.mark.parametrize(("resource", "data"), [
    ("services", {}),
    ("orders", {}),
    ("wallet", {}),
    ("order-detail", {}),
    ("order-detail", {"id": "013"}),
    ("mock-status", {}),
    ("mock-status", {"id": ["13", "14", "13"]}),
    ("mock-status", {"id": [str(i) for i in range(21)]}),
])
def test_query_contract_preserves_values_for_domain_checks(resource, data):
    assert request_payload(GET, resource, data) == data


@pytest.mark.parametrize(("resource", "data"), [
    ("order-detail", {"id": ["13"]}),
    ("mock-status", {"id": "13"}),
    ("mock-status", {"id": [13]}),
    ("wallet", {"id": "13"}),
])
def test_query_contract_rejects_wrong_cardinality_types_and_unknown_fields(resource, data):
    with pytest.raises(ValidationError):
        request_payload(GET, resource, data)


QUOTE = {"service_id": 101, "quantity": 2}
REFERENCE = "contract-test-reference"
ORDER = {**QUOTE, "target": "https://example.invalid/order", "request_id": REFERENCE}
BATCH = {**QUOTE, "targets": [ORDER["target"]], "request_id": REFERENCE}
CREDIT = {"amount": 2000, "request_id": REFERENCE}


@pytest.mark.parametrize(("resource", "data"), [
    ("quote", QUOTE),
    ("quote", {**QUOTE, "coupon": None}),
    ("quote", {**QUOTE, "coupon": " NO_SUCH_COUPON "}),
    ("mock-orders", {}),
    ("mock-orders", {"mode": "LIVE"}),
    ("mock-orders", {**BATCH, "targets": [], "expected_total": 0}),
    ("mock-orders", {**BATCH, "coupon": "", "expected_total": 2000, "mode": "TEST"}),
    ("mock-orders", BATCH),
    ("order-action", {"order_id": 123, "action": "unsupported"}),
    ("payment", {**CREDIT, "channel": "unsupported"}),
    ("topup", CREDIT),
    ("order", ORDER),
    ("order", {**ORDER, "coupon": " DEMO5 ", "expected_total": 2000, "mode": "TEST"}),
    ("cancel", {"order_id": 123}),
])
def test_post_contract_preserves_domain_input_and_omission(resource, data):
    assert request_payload(POST, resource, data) == data


@pytest.mark.parametrize("invalid_number", ["2000", 2000.0, True])
@pytest.mark.parametrize(("resource", "data", "field"), [
    ("quote", QUOTE, "quantity"),
    ("mock-orders", BATCH, "expected_total"),
    ("order", ORDER, "expected_total"),
    ("payment", {**CREDIT, "channel": "demo-wallet"}, "amount"),
    ("topup", CREDIT, "amount"),
])
def test_post_contract_rejects_numeric_coercion(resource, data, field, invalid_number):
    with pytest.raises(ValidationError) as error:
        request_payload(POST, resource, {**data, field: invalid_number})
    assert error.value.errors()[0]["loc"] == (field,)


def test_order_request_rejects_client_price_and_wallet_claims():
    with pytest.raises(ValidationError) as error:
        request_payload(POST, "order", {**ORDER, "price": 1, "balance": 50000, "paid": True})
    assert {entry["loc"][0] for entry in error.value.errors()} == {"price", "balance", "paid"}


def test_services_keep_source_and_sample_marker_specific_to_each_view():
    service = {
        "id": 101, "name": "Social Profile Review", "platform": "Digital", "category": "Consulting",
        "description": "Review package", "price": 3900, "unit": "Package", "minimum": 1, "maximum": 100,
        "active": 1, "refill": 1, "cancel": 1,
    }
    for row in ({**service, "source": "mock"}, {**service, "is_sample": True}):
        raw = {"services": [row]}
        assert response_payload(GET, "services", raw) == raw
    with pytest.raises(ValidationError):
        response_payload(GET, "services", {"services": [{**service, "cost": 2000}]})


def test_order_views_keep_status_and_refund_fields():
    order = {
        "id": 123, "service_name": "Social Profile Review", "target": ORDER["target"], "quantity": 2,
        "total": 3900, "created": "2026-12-12 12:05:00",
    }
    history = {"orders": [{**order, "status": "refunded"}]}
    detail = {
        "order": {**order, "status": "completed", "refill": 1, "cancel": 1, "refunded": True, "mode": "TEST"},
        "events": [{"status": "refunded", "created": order["created"]}],
        "refills": [{"status": "cancelled", "created": order["created"]}],
    }
    status = {"statuses": {123: "refunded"}}
    assert response_payload(GET, "orders", history) == history
    assert response_payload(GET, "order-detail", detail) == detail
    assert response_payload(GET, "mock-status", status) == status
    assert json.loads(GET["mock-status"][1].model_validate(status).model_dump_json()) == {"statuses": {"123": "refunded"}}


@pytest.mark.parametrize(("resource", "data"), [
    ("quote", {"subtotal": 3900, "total": 3900, "discount": 0, "minimum_applied": False}),
    ("mock-orders", {"orders": [123, 124]}),
    ("order-action", {"ok": True}),
    ("payment", {"ok": True}),
    ("topup", {"ok": True, "balance": 2000}),
    ("order", {"order": 123, "status": "pending"}),
    ("order", {"order": 123, "status": "completed", "duplicate": True}),
    ("cancel", {"ok": True, "status": "cancelled"}),
])
def test_post_response_contract_preserves_receipts(resource, data):
    assert response_payload(POST, resource, data) == data


def test_wallet_contract_keeps_integer_credit_and_signed_entries():
    debit = {"kind": "order", "amount": -3900, "reference": "123", "created": "2026-12-12 12:05:00"}
    wallet = {"balance": 100, "ledger": [debit]}
    assert response_payload(GET, "wallet", wallet) == wallet
    assert response_payload(GET, "wallet", {"balance": 0, "ledger": []}) == {"balance": 0, "ledger": []}
    with pytest.raises(ValidationError) as error:
        response_payload(GET, "wallet", {**wallet, "ledger": [{**debit, "amount": "-3900"}]})
    assert error.value.errors()[0]["loc"] == ("ledger", 0, "amount")
