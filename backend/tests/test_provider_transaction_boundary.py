"""Exercise the provider HTTP transaction boundary with a recording connection."""

import json
from contextlib import contextmanager
from threading import Lock
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from fastapi import HTTPException, Request

import game_topup
import provider_sync
import server
import term24
from app.api.v1 import admin_contracts, game_contracts
from app.api.v1.compatibility import RouteContext, call_domain
from app.database.legacy_contract import DomainConnection

BALANCE = {"balance": "12.34", "currency": "THB"}


class RecordingConnection:
    def __init__(self, lock=None):
        self.lock = lock
        self.pending = []
        self.commits = []
        self.rollbacks = []

    @contextmanager
    def connect(self):
        try:
            yield self
        finally:
            if self.pending:
                self.rollback()

    def exec_driver_sql(self, sql, params):
        assert sql.startswith("INSERT INTO ")
        table = sql.split()[2].split("(", 1)[0]
        self.pending.append((table, params))
        return SimpleNamespace(rowcount=1)

    def commit(self):
        assert self.lock is None or self.lock.locked()
        self.commits.append(self.pending.copy())
        self.pending.clear()

    def rollback(self):
        assert self.lock is None or self.lock.locked()
        self.rollbacks.append(self.pending.copy())
        self.pending.clear()


def post_request(connection, path):
    return Request({"type": "http", "method": "POST", "path": "/api/v1/" + path, "headers": [],
                    "app": SimpleNamespace(state=SimpleNamespace(engine=connection))})


@pytest.fixture(autouse=True)
def provider_admin(monkeypatch):
    monkeypatch.setattr(RouteContext, "session", lambda self, db, csrf: {
        "id": 11, "role": "admin", "permissions": {"provider", "roles"},
    })
    monkeypatch.setattr(server.socialone, "provider_allowed", lambda db: True)
    monkeypatch.setattr(server.socialone, "limits", server.socialone.RateLimits())


@pytest.fixture(params=["24social", "24term"])
def provider_route(request, monkeypatch):
    lock = Lock()
    connection = RecordingConnection(lock)
    read = Mock(return_value=BALANCE.copy())
    if request.param == "24term":
        path = "admin/game-provider"
        contract = game_contracts.POST[path][1]
        log = "game_sync_log"
        error = term24.ProviderError("UPSTREAM_TIMEOUT")
        failure_outcome = error.code
        success_tables = ["provider_balance_snapshots", log, "audit_log"]
        monkeypatch.setattr(game_topup, "sync_lock", lock)
        monkeypatch.setattr(term24, "Term24ReadOnly", lambda: SimpleNamespace(balance=read))
    else:
        path = "admin/provider"
        contract = admin_contracts.POST[path][1]
        log = "provider_sync_log"
        error = server.ApiError(502, "Synthetic provider failure")
        failure_outcome = str(error.code)
        success_tables = ["provider_balance_snapshots", log]
        monkeypatch.setattr(provider_sync, "read_lock", lock)
        monkeypatch.setattr(server, "ReadOnlyProvider", lambda: SimpleNamespace(read=read))

    request = post_request(connection, path)
    return SimpleNamespace(path=path, request=request, contract=contract, connection=connection,
                           read=read, error=error, log=log, failure_outcome=failure_outcome,
                           success_tables=success_tables)


def read_balance(route):
    return call_domain(route.request, route.path, {"action": "balance"}, route.contract)


def test_invalid_response_rolls_back_the_snapshot_and_success_audits(provider_route):
    route = provider_route
    route.read.return_value["balance"] = 12

    with pytest.raises(HTTPException) as rejected:
        read_balance(route)

    assert rejected.value.status_code == 500
    assert route.request.state.error_class == "DomainResponseValidationError"
    assert route.connection.commits == []
    assert len(route.connection.rollbacks) == 1
    assert [table for table, _ in route.connection.rollbacks[0]] == route.success_tables
    assert not route.connection.lock.locked()


def test_valid_response_commits_snapshot_and_success_audits_together(provider_route):
    route = provider_route
    received = read_balance(route)

    assert received.status_code == 200
    assert json.loads(received.body)["result"] == BALANCE
    assert len(route.connection.commits) == 1
    assert [table for table, _ in route.connection.commits[0]] == route.success_tables
    assert route.connection.rollbacks == []
    assert not route.connection.lock.locked()


def test_provider_error_commits_only_the_failed_read_log(provider_route):
    route = provider_route
    route.read.side_effect = route.error

    with pytest.raises(HTTPException) as rejected:
        read_balance(route)

    assert rejected.value.status_code == 502
    assert len(route.connection.commits) == 1
    ((table, params),) = route.connection.commits[0]
    assert table == route.log
    assert params[:2] == ("balance", route.failure_outcome)
    assert not route.connection.lock.locked()


def test_live_order_denial_commits_its_audit():
    path = "admin/live-order"
    connection = RecordingConnection()
    with pytest.raises(HTTPException) as denied:
        call_domain(post_request(connection, path), path, {}, admin_contracts.POST[path][1])

    assert denied.value.status_code == 403
    assert connection.commits == [[("audit_log", (11, "live_order_blocked", "spending_limit_zero"))]]


def test_direct_provider_reader_still_commits_success(monkeypatch):
    monkeypatch.setattr(term24, "Term24ReadOnly", lambda: SimpleNamespace(balance=lambda: BALANCE))
    connection = RecordingConnection()

    assert game_topup.process_provider(DomainConnection(connection), "balance") == BALANCE
    assert len(connection.commits) == 1
    assert [table for table, _ in connection.commits[0]] == ["provider_balance_snapshots", "game_sync_log"]
