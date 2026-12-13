"""Pure contract coverage for the typed legacy admin routes."""

import pytest
from pydantic import ValidationError

import access
from app.api.v1.admin_contracts import GET, POST

CATALOG = {
    "platform": "Demo", "category": "Fixture", "name": "Sample service",
    "description": "Synthetic catalog record", "unit": "item", "cost": 120,
    "minimum": 1, "maximum": 10, "active": 0, "refill": 0, "cancel": 1,
}


def test_registry_covers_non_game_admin_permissions():
    assert set(GET) == access.ADMIN_HUBS
    assert set(POST) == {path for path in access.ADMIN_ACTIONS if not path.startswith("admin/game-")}


@pytest.mark.parametrize("resource", GET)
def test_dashboard_and_operations_accept_no_query_parameters(resource):
    request, _ = GET[resource]
    assert request.model_validate({}).model_dump(exclude_unset=True) == {}
    with pytest.raises(ValidationError):
        request.model_validate({"role": "owner"})


@pytest.mark.parametrize(("resource", "body"), [
    ("admin/advance", {"order_id": 101, "expected_status": "pending"}),
    ("admin/announcement", {"title": "Fixture notice", "message": "Sample announcement"}),
    ("admin/backup", {}),
    ("admin/catalog", {**CATALOG, "price": 200}),
    ("admin/catalog", {**CATALOG, "pricing_mode": "markup", "markup": 2500}),
    ("admin/catalog", {**CATALOG, "id": 6, "pricing_mode": "fixed_markup", "fixed_markup": 60,
                       "external_id": None, "review": "mock", "minimum_price": 165}),
    ("admin/coupon", {"code": "TEST20", "discount": 20, "active": 1}),
    ("admin/draft-review", {"external_id": "001", "note": "Synthetic approval evidence", "decision": "approved"}),
    ("admin/faq", {"title": "Fixture question", "message": "Sample answer"}),
    ("admin/live-order", {}),
    ("admin/live-order", {"confirmed": True, "budget": 100}),
    ("admin/provider", {"action": "services", "import_drafts": True}),
    ("admin/provider", {"action": "balance"}),
    ("admin/role", {"name": "Fixture operator", "permissions": ["support"]}),
    ("admin/role", {"id": 2, "delete": True}),
    ("admin/role-assignment", {"id": 1, "role_id": 2}),
    ("admin/role-assignment", {"id": 1, "role_id": None}),
    ("admin/service", {"id": 101, "price": 149, "active": 0}),
    ("admin/settings", {"provider_allowed": 1}),
    ("admin/ticket", {"id": 1, "reply": "Synthetic support response"}),
    ("admin/user", {"id": 1, "membership": "standard", "suspended": 0}),
    ("admin/wallet-adjust", {"customer_id": 9, "amount": -100, "reason": "Synthetic adjustment",
                             "request_id": "synthetic-request-01"}),
])
def test_admin_write_round_trips_caller_fields(resource, body):
    request, _ = POST[resource]
    assert request.model_validate(body).model_dump(exclude_unset=True) == body
    with pytest.raises(ValidationError):
        request.model_validate({**body, "provider_key": "unexpected-field"})


@pytest.mark.parametrize(("resource", "body"), [
    ("admin/advance", {"order_id": "101", "expected_status": "pending"}),
    ("admin/catalog", {**CATALOG, "pricing_mode": "markup", "markup": 2500.0}),
    ("admin/provider", {"action": "services", "import_drafts": 1}),
    ("admin/role", {"name": "Fixture operator", "permissions": [123]}),
    ("admin/settings", {"provider_allowed": True}),
    ("admin/wallet-adjust", {"customer_id": 9, "amount": "-100", "reason": "Synthetic adjustment",
                             "request_id": "synthetic-request-01"}),
])
def test_admin_models_do_not_coerce_input_types(resource, body):
    with pytest.raises(ValidationError):
        POST[resource][0].model_validate(body)


@pytest.mark.parametrize(("resource", "body"), [
    ("admin/advance", {"order_id": 101, "expected_status": "stale"}),
    ("admin/catalog", {**CATALOG, "price": 100, "review": "unsupported"}),
    ("admin/provider", {"action": "add"}),
    ("admin/role", {"name": "Fixture operator", "permissions": ["roles"]}),
    ("admin/wallet-adjust", {"customer_id": 3, "amount": 0, "reason": "Synthetic adjustment",
                             "request_id": "synthetic-request-01"}),
])
def test_domain_receives_well_typed_business_rule_failures(resource, body):
    assert POST[resource][0].model_validate(body).model_dump(exclude_unset=True) == body


def test_dashboard_preserves_permission_filtered_stats_and_validates_amounts():
    _, response = GET["admin/dashboard"]
    body = {
        "stats": {"total_users": 4, "active_users": 3, "customers": 2},
        "orders": [], "services": [], "provider_configured": False, "mock_provider": None,
    }
    assert response.model_validate(body).model_dump(exclude_unset=True) == body
    with pytest.raises(ValidationError):
        response.model_validate({**body, "stats": {"test_revenue": "1200"}})


def test_dashboard_catalog_retains_rate_data_and_drops_unexpected_columns():
    _, response = GET["admin/dashboard"]
    service = {
        **CATALOG, "id": 11, "price": 200, "review": "mock", "external_id": None,
        "minimum_price": 120, "rate_unit": 1000, "rate_cost_thb": "1.20", "markup_bps": None,
    }
    body = {
        "stats": {"orders": 1, "test_gross_profit": 80, "test_revenue": 200, "test_data_class": "QA_FIXTURE",
                  "status_summary": [{"current_status": "completed", "total": 1}]},
        "orders": [], "services": [{**service, "provider_key": "unexpected-column"}],
        "provider_configured": True, "mock_provider": {"balance": "0", "currency": "THB", "mode": "mock"},
    }
    assert response.model_validate(body).model_dump(exclude_unset=True) == {**body, "services": [service]}


def test_operations_preserves_legacy_fields_without_returning_private_extras():
    _, response = GET["admin/operations"]
    created = "2026-12-12 10:00:00"
    account = {"id": 12, "email": "fixture@example.test", "balance": 100, "name": "Fixture User",
               "role": "customer", "membership": "standard", "suspended": 0}
    draft = {"external_id": "15", "name": "Fixture draft", "category": "Fixture", "imported": created,
             "available": 1, "review_status": "pending", "review_note": None,
             "fields": {"rate": "0.001234567", "refill": False}}
    ticket = {"id": 1, "user_id": 12, "subject": "Fixture ticket", "message": "Synthetic note",
              "status": "open", "reply": None, "created": created, "first_response_at": None}
    body = {
        "provider_allowed": True, "role_data": None, "users": [account], "wallet_customers": [],
        "ledger": [], "tickets": [ticket], "audit": [], "prices": [], "drafts": [draft],
        "provider_balance": {"balance": "2.000000001", "currency": "THB", "checked": created},
        "provider_sync_completed": created, "sync": [{"action": "services", "outcome": "ok",
                                                      "created": created, "summary": None}],
        "memberships": [], "coupons": [],
    }
    with_private_fields = {
        **body,
        "users": [{**account, "password": "unexpected-column"}],
        "drafts": [{**draft, "payload": "unexpected-column", "fields": {
            **draft["fields"], "api_key": "unexpected-field",
        }}],
        "tickets": [{**ticket, "game_code": "unexpected-column"}],
    }
    assert response.model_validate(with_private_fields).model_dump(exclude_unset=True) == body


def test_provider_response_keeps_balance_and_catalog_variants():
    _, response = POST["admin/provider"]
    balance = {"mode": "read_only", "result": {"balance": "0.0000001", "currency": "USD"}, "sync": None}
    catalog = {
        "mode": "read_only",
        "result": {"count": 1, "services": [{"service": "15", "name": "Sample", "min": "1", "cancel": False}],
                   "duplicates": 0, "rejected": 0, "received": 1, "truncated": False},
        "sync": {"new": 1, "changed": 0, "removed": 0, "unchanged": 0,
                 "complete": True, "received": 1, "duplicates": 0, "rejected": 0},
    }
    for body in (balance, catalog):
        assert response.model_validate(body).model_dump(exclude_unset=True) == body


@pytest.mark.parametrize("body", [{"ok": True}, {"ok": True, "duplicate": True}])
def test_adjustment_response_preserves_optional_replay_marker(body):
    _, response = POST["admin/wallet-adjust"]
    assert response.model_validate(body).model_dump(exclude_unset=True) == body
