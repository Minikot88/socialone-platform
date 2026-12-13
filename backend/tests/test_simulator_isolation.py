"""Exercise the simulator boundary without database or provider access."""

from contextlib import contextmanager, nullcontext
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from fastapi import HTTPException, Request

from app.api.v1 import compatibility, domain_routes, game_contracts

SIMULATOR_PATHS = (
    "payment", "topup", "admin/wallet-adjust", "game-order", "order", "mock-orders",
    "cancel", "order-action", "admin/advance", "admin/game-fixture", "admin/game-finalize",
)
GAME_ORDER = game_contracts.GameOrderRequest(
    package_id=12, uid="fixture-player", reference="fixture-reference", expected_total=200,
)


def submit_simulator_write(request, path, payload):
    if path == "game-order":
        return domain_routes.game_order(request, GAME_ORDER)
    return compatibility.call_domain(request, path, payload)


@pytest.fixture
def qa_environment(monkeypatch):
    monkeypatch.setenv("SOCIALONE_REHEARSAL", "1")
    monkeypatch.setenv("SOCIALONE_FIXTURES", "1")
    monkeypatch.setenv("SOCIALONE_HTTP_PORT", "18015")
    monkeypatch.setenv(
        "SOCIALONE_DATABASE_URL",
        "postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_r2_rehearsal",
    )
    monkeypatch.delenv("SOCIALONE_QA_INSTANCE", raising=False)


@pytest.fixture
def request_factory(monkeypatch):
    db = Mock()
    engine = Mock()
    connection = Mock()
    connection.scalar.return_value = None
    connection.execute.return_value.scalar.return_value = None
    connection.execute.return_value.mappings.return_value.first.return_value = {'game_id': 5}
    connection.execute.return_value.scalar_one.return_value = True
    engine.connect.return_value = nullcontext(connection)
    engine.begin.return_value = nullcontext(connection)
    app = SimpleNamespace(state=SimpleNamespace(engine=engine))
    monkeypatch.setattr(compatibility, "DomainConnection", Mock(return_value=db))
    monkeypatch.setattr(domain_routes, "DomainConnection", Mock(return_value=db))

    def build(method="POST"):
        request = Request({"type": "http", "method": method, "headers": [], "app": app})
        return request, engine, db

    return build


@pytest.mark.parametrize("path", SIMULATOR_PATHS)
@pytest.mark.parametrize(("setting", "value"), [
    ("SOCIALONE_HTTP_PORT", "18014"),
    ("SOCIALONE_FIXTURES", "0"),
    ("SOCIALONE_REHEARSAL", "0"),
    ("SOCIALONE_DATABASE_URL", "postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_db"),
])
def test_simulator_write_rejected_before_opening_database(
    qa_environment, request_factory, monkeypatch, path, setting, value,
):
    monkeypatch.setenv(setting, value)
    request, engine, db = request_factory()
    domain = Mock(return_value=({"ok": True}, None))
    monkeypatch.setattr(compatibility.RouteContext, "route", domain)

    with pytest.raises(HTTPException) as error:
        submit_simulator_write(request, path, {"mode": "TEST"})

    assert error.value.status_code == 403
    engine.connect.assert_not_called()
    engine.begin.assert_not_called()
    domain.assert_not_called()
    assert not db.mock_calls


@pytest.mark.parametrize("path", [path for path in SIMULATOR_PATHS if path != "game-order"])
def test_simulator_write_delegates_to_legacy_route_in_qa(qa_environment, request_factory, monkeypatch, path):
    request, engine, db = request_factory()
    domain = Mock(return_value=({"ok": True}, None))
    monkeypatch.setattr(compatibility.RouteContext, "route", domain)
    payload = {"mode": "TEST"}
    response = compatibility.call_domain(request, path, payload)

    assert response.status_code == 200
    engine.connect.assert_called_once_with()
    domain.assert_called_once_with(db, "POST", "/api/" + path, payload)
    db.commit.assert_called_once_with()


def test_game_order_calls_mock_purchase_directly_under_postgres_lock(qa_environment, request_factory, monkeypatch):
    request, engine, db = request_factory()
    actor = {"id": 9, "role": "customer"}
    session = Mock(return_value=actor)
    order = Mock(return_value={"id": 15, "duplicate": False})
    legacy_route = Mock()
    monkeypatch.setattr(domain_routes.RouteContext, "session", session)
    monkeypatch.setattr(domain_routes.RouteContext, "route", legacy_route)
    monkeypatch.setattr(domain_routes.game_topup, "mock_buy", order)

    assert domain_routes.game_order(request, GAME_ORDER).model_dump() == {"id": 15, "duplicate": False}
    engine.begin.assert_called_once_with()
    engine.connect.assert_not_called()
    db.execute.assert_called_once_with("BEGIN IMMEDIATE")
    session.assert_called_once_with(db, csrf=True)
    order.assert_called_once_with(db, actor, GAME_ORDER.model_dump(exclude_unset=True), compatibility.legacy)
    legacy_route.assert_not_called()


def test_invalid_game_order_response_aborts_transaction(qa_environment, request_factory, monkeypatch):
    request, engine, _ = request_factory()
    committed = Mock()
    rolled_back = Mock()
    connection = Mock()
    connection.scalar.return_value = 1

    @contextmanager
    def transaction():
        try:
            yield connection
        except HTTPException:
            rolled_back()
            raise
        else:
            committed()

    engine.begin.side_effect = transaction
    monkeypatch.setattr(domain_routes.RouteContext, "session", Mock(return_value={"id": 9}))
    purchase = Mock(return_value={"id": 15, "duplicate": False, "unexpected": True})
    monkeypatch.setattr(domain_routes.game_topup, "mock_buy", purchase)

    with pytest.raises(HTTPException) as rejected:
        domain_routes.game_order(request, GAME_ORDER)

    assert rejected.value.status_code == 500
    assert request.state.error_class == "DomainResponseValidationError"
    purchase.assert_called_once()
    rolled_back.assert_called_once_with()
    committed.assert_not_called()


@pytest.mark.parametrize(("name", "allowed"), [("Social Profile Review", True), ("Different Service", False)])
def test_native_qa_keeps_mock_social_orders_on_the_preview_seed_set(
    qa_environment, request_factory, monkeypatch, name, allowed,
):
    monkeypatch.setenv("SOCIALONE_QA_INSTANCE", "a" * 32)
    request, _, db = request_factory()
    db.execute.return_value.fetchone.return_value = {"name": name}
    monkeypatch.setattr(compatibility.RouteContext, "session", Mock())
    domain = Mock(return_value=({"ok": True}, None))
    monkeypatch.setattr(compatibility.RouteContext, "route", domain)
    payload = {"service_id": 101}

    if allowed:
        assert compatibility.call_domain(request, "mock-orders", payload).status_code == 200
        domain.assert_called_once_with(db, "POST", "/api/mock-orders", payload)
    else:
        with pytest.raises(HTTPException) as error:
            compatibility.call_domain(request, "mock-orders", payload)
        assert error.value.status_code == 409
        domain.assert_not_called()
        db.commit.assert_not_called()


@pytest.mark.parametrize(("method", "path"), [
    ("POST", "quote"), ("POST", "game-quote"), ("GET", "wallet"), ("GET", "orders"),
])
def test_quotes_and_history_delegate_outside_qa(qa_environment, request_factory, monkeypatch, method, path):
    monkeypatch.setenv("SOCIALONE_HTTP_PORT", "18014")
    request, _, db = request_factory(method)
    domain = Mock(return_value=({"ok": True}, None))
    monkeypatch.setattr(compatibility.RouteContext, "route", domain)

    payload = {'package_id': 12} if path == 'game-quote' else {}
    if path == 'game-quote':
        monkeypatch.setattr(compatibility.RouteContext, 'session', Mock(return_value={'id':9}))
    response = compatibility.call_domain(request, path, payload)

    assert response.status_code == 200
    domain.assert_called_once_with(db, method, "/api/" + path, payload)


@pytest.mark.parametrize("path", ["payment", "topup", "game-order", "order", "mock-orders", "admin/wallet-adjust"])
def test_fixture_mode_still_requires_csrf_for_test_credit_and_orders(
    qa_environment, request_factory, monkeypatch, path,
):
    request, _, db = request_factory()
    session = Mock(side_effect=compatibility.legacy.ApiError(403, "CSRF token ไม่ถูกต้อง"))
    monkeypatch.setattr(compatibility.RouteContext, "session", session)

    with pytest.raises(HTTPException) as error:
        submit_simulator_write(request, path, {})

    assert error.value.status_code == 403
    session.assert_called_once_with(db, csrf=True)
    db.execute.assert_called_once_with("BEGIN IMMEDIATE")
    db.commit.assert_not_called()
