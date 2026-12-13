"""Acceptance inventory for literal, typed V4 routes.

The probes deliberately stop at request parsing, so they do not need the QA or
storefront database and cannot create transactions.
"""

import os

from fastapi.routing import APIRoute
from fastapi.testclient import TestClient

import game_topup
from app.main import app

LEGACY_GET = {
    "health", "me", "services", "orders", "wallet", "mock-status",
    "portal", "order-detail", "admin/operations",
    "admin/dashboard",
    *game_topup.READS,
}
LEGACY_POST = {
    "login", "register", "logout", "quote", "mock-orders", "order-action",
    "payment", "profile", "password", "checkin", "ticket", "admin/user",
    "admin/coupon", "admin/announcement", "admin/faq", "admin/ticket",
    "admin/catalog", "admin/settings", "admin/backup", "admin/role",
    "admin/role-assignment", "admin/draft-review", "admin/wallet-adjust",
    "order", "cancel", "topup", "admin/service", "admin/advance",
    "admin/provider", *game_topup.POSTS,
    "admin/live-order",
}


def _legacy_paths(method: str, resources: set[str]) -> set[tuple[str, str]]:
    paths = {
        (method, f"/api/{resource}") for resource in resources
    } | {
        (method, f"/api/v1/{resource}") for resource in resources
    }
    # V4 owns a native health document; the legacy health payload stays at /api/health.
    if method == "GET":
        paths.discard((method, "/api/v1/health"))
    return paths


def _literal_routes() -> set[tuple[str, str]]:
    # FastAPI 0.166 keeps included routers lazy; expand their effective route
    # contexts so this checks actual literal routes rather than OpenAPI alone.
    app.openapi()
    result = set()

    def collect(routes):
      for route in routes:
        if isinstance(route, APIRoute):
            path, methods = route.path, route.methods or set()
            result.update((method, path) for method in methods if method in {"GET", "POST"})
        elif hasattr(route, "effective_candidates"):
            for candidate in route.effective_candidates():
                if hasattr(candidate, "methods"):
                    result.update((method, candidate.path) for method in candidate.methods
                                  if method in {"GET", "POST"})
                elif hasattr(candidate, "effective_candidates"):
                    collect([candidate])

    collect(app.routes)
    return result


def test_legacy_resource_inventory_has_literal_routes_for_both_prefixes():
    required = _legacy_paths("GET", LEGACY_GET) | _legacy_paths("POST", LEGACY_POST)
    # Explicit aliases that are handled before the legacy resource dispatcher.
    required |= {
        ("GET", "/api/health"), ("GET", "/api/v1/health"),
        ("GET", "/api/me"), ("GET", "/api/v1/me"),
        ("POST", "/api/login"), ("POST", "/api/v1/login"),
    }
    missing = sorted(required - _literal_routes())
    assert not missing, f"API resources still depend on wildcard routing: {missing}"


def test_each_literal_resource_stops_at_request_parser_without_database():
    origin = "http://localhost:" + os.environ.get("SOCIALONE_HTTP_PORT", "8000")
    client = TestClient(app, base_url=origin)
    required = _legacy_paths("GET", LEGACY_GET) | _legacy_paths("POST", LEGACY_POST)
    required |= {
        ("GET", "/api/health"), ("GET", "/api/v1/health"),
        ("GET", "/api/me"), ("GET", "/api/v1/me"),
        ("POST", "/api/login"), ("POST", "/api/v1/login"),
    }
    for method, path in sorted(required):
        # Both health endpoints are intentionally cheap, database-free probes;
        # /api/v1/health ignores query strings and returns its native Health model.
        if method == "GET" and path == "/api/v1/health":
            response = client.get(path)
            assert response.status_code == 200
            continue
        if method == "POST":
            response = client.post(path, headers={"Origin": origin}, content=b"{}")
            assert response.status_code == 415, f"{method} {path} reached a handler: {response.status_code}"
        else:
            response = client.get(path, params=[("probe", str(index)) for index in range(21)])
            assert response.status_code == 400, f"{method} {path} reached a handler: {response.status_code}"


def test_v1_post_operations_publish_typed_openapi_request_and_response_schemas():
    spec = app.openapi()
    for method, path in sorted(_legacy_paths("POST", LEGACY_POST)):
        if not path.startswith("/api/v1/"):
            continue
        operation = spec["paths"].get(path, {}).get("post")
        assert operation is not None, f"Missing OpenAPI operation for {path}"
        request_schema = operation.get("requestBody", {}).get("content", {}).get("application/json", {}).get("schema")
        assert request_schema, f"Missing typed request schema for {path}"
        response_schema = operation.get("responses", {}).get("200", {}).get("content", {}).get("application/json", {}).get("schema")
        assert response_schema, f"Missing typed response schema for {path}"

