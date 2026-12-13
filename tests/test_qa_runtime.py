"""Offline rehearsal launcher tests. No listener, real credentials or database."""
import json
import os
import time
from unittest.mock import MagicMock

import httpx
import pytest
from sqlalchemy.engine import make_url

from scripts import qa_runtime as qa

URL = "postgresql+psycopg://socialone_app:synthetic@127.0.0.1:55433/socialone_r2_rehearsal"
INSTANCE = "a" * 32


@pytest.fixture(autouse=True)
def isolated(monkeypatch, tmp_path):
    monkeypatch.setattr(qa, "STATE", tmp_path / "runtime.json")
    monkeypatch.setattr(os, "environ", {
        "SOCIALONE_DATABASE_URL": URL, "SOCIALONE_REHEARSAL": "1",
        "SOCIALONE_FIXTURES": "1", "SOCIALONE_HTTP_PORT": "18015",
    })


@pytest.mark.parametrize("key,value", [
    ("SOCIALONE_DATABASE_URL", "malformed:synthetic"),
    ("SOCIALONE_DATABASE_URL", URL.replace("127.0.0.1", "localhost")),
    ("SOCIALONE_DATABASE_URL", URL.replace("55433", "5432")),
    ("SOCIALONE_DATABASE_URL", URL.replace("rehearsal", "dev")),
    ("SOCIALONE_DATABASE_URL", URL.replace("_app", "_migrator")),
    ("SOCIALONE_DATABASE_URL", URL + "?host=postgres"),
    ("SOCIALONE_DATABASE_URL", URL.replace("synthetic", "")),
    ("SOCIALONE_REHEARSAL", "0"), ("SOCIALONE_FIXTURES", "0"),
    ("SOCIALONE_HTTP_PORT", "8014"), ("PGHOSTADDR", "192.0.2.1"),
    ("SOCIALONE_24TERM_ENABLED", "true"), ("SOCIAL_API_ENABLED", "1"),
    ("SOCIALONE_24TERM_LIVE_ORDER_ENABLED", "1"), ("TERM24_API_KEY", "synthetic"),
    ("SOCIALONE_OMISE_TEST_KEY_FILE", "synthetic"),
])
def test_invalid_environment_never_spawns(key, value, monkeypatch, capsys):
    os.environ[key] = value
    spawn = MagicMock()
    monkeypatch.setattr(qa.subprocess, "Popen", spawn)
    assert qa.main(["start"]) == 1
    spawn.assert_not_called()
    output = capsys.readouterr()
    assert "synthetic" not in output.out + output.err


def test_synthetic_affiliate_hosts_are_reserved_and_not_inherited():
    os.environ['SOCIALONE_AFFILIATE_ALLOWED_HOSTS'] = 'unsafe.invalid'
    env = qa.child_environment(INSTANCE)
    assert env.get('SOCIALONE_AFFILIATE_ALLOWED_HOSTS') == 'go.qa.example'
    assert env.get('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS') == 'source.qa.example'


def test_child_does_not_inherit_migration_or_external_credentials():
    os.environ.update(SOCIALONE_MIGRATION_DATABASE_URL="private", HTTPS_PROXY="private", OTHER="private")
    env = qa.child_environment(INSTANCE)
    assert "private" not in env.values()
    assert env["SOCIALONE_DATABASE_URL"] == URL
    assert env["SOCIAL_API_ENABLED"] == env["SOCIALONE_24TERM_ENABLED"] == "0"


def engine_fixture():
    engine = MagicMock()
    engine.url = make_url(URL)
    connection = engine.connect.return_value.__enter__.return_value
    connection.connection.driver_connection.info.host = "127.0.0.1"
    connection.connection.driver_connection.info.hostaddr = "127.0.0.1"
    connection.connection.driver_connection.info.port = 55433
    connection.exec_driver_sql.return_value.one.return_value = (
        "socialone_r2_rehearsal", "socialone_app", "socialone_app", "public",
        qa.REVISION, 1,
    )
    return engine, connection


def test_in_process_proof_reads_identity_and_schema_in_read_only_transaction():
    engine, connection = engine_fixture()
    result = qa.inspect_database(engine)
    assert result == qa.EXPECTED
    assert "synthetic" not in json.dumps(result)
    sql = [call.args[0] for call in connection.exec_driver_sql.call_args_list]
    assert sql[0] == "SET TRANSACTION READ ONLY"
    assert "current_database()" in sql[1] and "current_schema()" in sql[1]
    assert "seller_contact_consent_revoked_at" in sql[2]
    connection.rollback.assert_called_once()


@pytest.mark.parametrize("position,wrong", [
    (0, "another"), (1, "other"), (2, "other"), (3, "other"), (4, "0020"), (5, 0),
])
def test_wrong_identity_is_rejected(position, wrong):
    engine, connection = engine_fixture()
    row = list(connection.exec_driver_sql.return_value.one.return_value)
    row[position] = wrong
    connection.exec_driver_sql.return_value.one.return_value = tuple(row)
    with pytest.raises(RuntimeError):
        qa.inspect_database(engine)


def test_actual_connection_must_match_expected_engine():
    engine, connection = engine_fixture()
    connection.connection.driver_connection.info.port = 5432
    with pytest.raises(RuntimeError):
        qa.inspect_database(engine)


def test_schema_error_is_sanitized():
    engine, connection = engine_fixture()
    connection.exec_driver_sql.side_effect = [None, connection.exec_driver_sql.return_value,
                                               RuntimeError("synthetic")]
    with pytest.raises(RuntimeError) as caught:
        qa.inspect_database(engine)
    assert "synthetic" not in str(caught.value)


def mock_listener(monkeypatch, **overrides):
    owner = {"pid": 9876, "instance": INSTANCE}
    qa.STATE.write_text(json.dumps(owner))
    proof = {**qa.EXPECTED, **owner, "http_port": 18015, **overrides}
    ready = {"application": "SocialOne", "status": "ok", "database": "postgresql",
             "fixtures": True, "mode": "mock"}

    def get(url, **options):
        assert url.startswith("http://127.0.0.1:18015/api/v1/")
        assert options["trust_env"] is False
        return httpx.Response(200, headers={"X-SocialOne-Fixtures": "1"},
                              json=proof if url.endswith("/qa/identity") else ready)

    monkeypatch.setattr(qa.httpx, "get", get)
    return proof


def test_launcher_proof_matches_own_listener(monkeypatch):
    proof = mock_listener(monkeypatch)
    assert qa.verify_launcher() == proof


@pytest.mark.parametrize("overrides", [
    {"pid": 123}, {"instance": "b" * 32}, {"fixtures": 1},
    {"payment_enabled": True}, {"port": 5432}, {"unexpected": "synthetic"},
])
def test_stop_refuses_foreign_or_stale_listener(monkeypatch, overrides):
    mock_listener(monkeypatch, **overrides)
    assert qa.main(["stop"]) == 1
    assert list(qa.STATE.parent.iterdir()) == [qa.STATE]


def test_real_app_lifespan_uses_its_engine_and_only_own_stop_signal(monkeypatch):
    from fastapi.testclient import TestClient
    from starlette.datastructures import State

    from app import main

    app = main.app
    engine, _ = engine_fixture()
    server = MagicMock(should_exit=False)
    owner = {"instance": INSTANCE, "pid": 9876}
    monkeypatch.setattr(main, "build_engine", lambda: engine)
    monkeypatch.setattr(qa.sys, "addaudithook", MagicMock())
    monkeypatch.setattr(app, "state", State())
    monkeypatch.setattr(app, "middleware_stack", None)
    monkeypatch.setattr(app.router, "routes", list(app.router.routes))
    monkeypatch.setattr(app.router, "lifespan_context", app.router.lifespan_context)
    qa.install_qa(app, server, owner)
    with TestClient(app, base_url=qa.ORIGIN) as client:
        assert qa.read_owner() == owner
        proof = client.get("/api/v1/qa/identity")
        assert proof.status_code == 200
        assert proof.headers["X-SocialOne-Fixtures"] == "1"
        assert proof.json() == {**qa.EXPECTED, **owner, "http_port": 18015}
        assert engine.connect.call_count == 2
        qa.stop_marker("b" * 32).touch()
        time.sleep(0.25)
        assert not server.should_exit
        qa.stop_marker(INSTANCE).touch()
        deadline = time.monotonic() + 2
        while not server.should_exit and time.monotonic() < deadline:
            time.sleep(0.02)
        assert server.should_exit
    assert not qa.STATE.exists() and not qa.stop_marker(INSTANCE).exists()
    engine.dispose.assert_called_once()


def test_network_guard_rejects_provider_payment_and_other_local_ports():
    qa.restrict_network("socket.connect", (None, ("127.0.0.1", 55433)))
    for target in [("127.0.0.1", 5432), ("192.0.2.1", 443)]:
        with pytest.raises(PermissionError):
            qa.restrict_network("socket.connect", (None, target))
    with pytest.raises(PermissionError):
        qa.restrict_network("socket.getaddrinfo", ("example.test", 443))


def test_start_uses_no_credentials_in_argv_or_output(monkeypatch, capsys):
    mock_listener(monkeypatch)
    monkeypatch.setattr(qa.uuid, "uuid4", lambda: MagicMock(hex=INSTANCE))
    spawn = MagicMock()
    spawn.return_value.poll.return_value = None
    monkeypatch.setattr(qa.subprocess, "Popen", spawn)
    assert qa.main(["Start"]) == 0
    assert URL not in " ".join(spawn.call_args.args[0])
    kwargs = spawn.call_args.kwargs
    assert kwargs["env"]["SOCIALONE_DATABASE_URL"] == URL
    assert kwargs["stdout"] == kwargs["stderr"] == qa.subprocess.DEVNULL
    assert "synthetic" not in capsys.readouterr().out


def test_stop_waits_for_matching_owner_to_finish(monkeypatch):
    mock_listener(monkeypatch)

    def acknowledge(_):
        assert qa.stop_marker(INSTANCE).exists()
        qa.STATE.unlink()

    monkeypatch.setattr(qa.time, "sleep", acknowledge)
    assert qa.stop() == {"stopped": True, "pid": 9876, "instance": INSTANCE}
