"""Exercise the native QA upgrade with simulated I/O at every boundary."""

import hashlib
import json
from subprocess import CompletedProcess
from types import SimpleNamespace
from unittest.mock import MagicMock, Mock

import pytest
from scripts import native_rehearsal as qa

BEFORE = "0030_notif_support_pref"
AFTER = "0031_social_catalog_metadata"
HOST, PG_PORT, DB = "127.0.0.1", 55433, "socialone_r2_rehearsal"
USER, PASSWORD = "socialone_migrator", "synthetic-test"
APP_URL = f"postgresql+psycopg://socialone_app:{PASSWORD}@{HOST}:{PG_PORT}/{DB}"
MIGRATION_URL = APP_URL.replace("socialone_app", USER)
DUMP_BYTES = b"simulated dump bytes"
INVENTORY = b"TABLE DATA public users test\nTABLE DATA public ledger test\nTABLE DATA public coupons test\n"


@pytest.fixture
def offline_qa(monkeypatch, tmp_path):
    monkeypatch.syspath_prepend(str(qa.ROOT / "backend"))
    from app.database import connection as db_config

    env = {
        "SOCIALONE_DATABASE_URL": APP_URL,
        "SOCIALONE_MIGRATION_DATABASE_URL": MIGRATION_URL,
        "SOCIALONE_FIXTURES": "1",
        "SOCIALONE_REHEARSAL": "1",
        "SOCIALONE_HTTP_PORT": "18015",
        "LOCALAPPDATA": str(tmp_path / "profile" / "AppData" / "Local"),
        "USERPROFILE": str(tmp_path / "profile"),
    }
    os_env = SimpleNamespace(environ=env, getenv=env.get)
    monkeypatch.setattr(qa, "os", os_env)
    monkeypatch.setattr(db_config, "os", os_env)

    connection = MagicMock()
    connection.__enter__.return_value = connection
    identity = Mock()
    identity.fetchone.return_value = (HOST, PG_PORT, str(qa.DATA), DB, USER)
    before = Mock()
    before.fetchall.return_value = [(BEFORE,)]
    active_clients = Mock()
    active_clients.fetchall.return_value = []
    reconciliation = Mock()
    reconciliation.fetchone.return_value = (0,)
    imported = Mock()
    imported.fetchone.return_value = (1,)
    after = Mock()
    after.fetchall.return_value = [(AFTER,)]
    audit_rights = Mock()
    audit_rights.fetchone.return_value = (True, True, False, False, False)
    connection.execute.side_effect = [
        identity, before, active_clients, reconciliation, imported, reconciliation, identity, after, audit_rights,
    ]
    connect = Mock(return_value=connection)
    socket = MagicMock()
    gate = socket.return_value.__enter__.return_value
    monkeypatch.setattr(qa, "psycopg", SimpleNamespace(connect=connect))
    migration = Mock()
    grants = Mock()
    monkeypatch.setattr(qa, "apply_schema_upgrade", migration)
    monkeypatch.setattr(qa, "apply_app_role_grants", grants)
    monkeypatch.setattr(qa, "socket", SimpleNamespace(**{**vars(qa.socket), "socket": socket}))

    backup = Mock()
    backup.read_bytes.return_value = DUMP_BYTES
    backup.process.side_effect = [
        CompletedProcess([], 0, b""),
        CompletedProcess([], 0, INVENTORY),
    ]
    monkeypatch.setattr(qa, "subprocess", SimpleNamespace(
        PIPE=qa.subprocess.PIPE, DEVNULL=qa.subprocess.DEVNULL, run=backup.process,
    ))

    class MockPath(type(qa.ROOT)):
        def mkdir(self, **kwargs):
            backup.mkdir(self, **kwargs)

        def read_bytes(self):
            return backup.read_bytes(self)

    monkeypatch.setattr(qa, "Path", MockPath)
    monkeypatch.setattr(qa, "print", backup.output, raising=False)
    from scripts import qa_backup_paths
    backup_root = tmp_path / "profile" / "AppData" / "Local" / "SocialOne" / "private-backups"
    monkeypatch.setattr(qa_backup_paths, "Path", MockPath)
    monkeypatch.setattr(qa_backup_paths, "backup_directory", lambda: MockPath(str(backup_root)))
    return SimpleNamespace(
        env=env, socket=socket, gate=gate, connect=connect, connection=connection,
        identity=identity, before=before, after=after, active_clients=active_clients, backup=backup,
        backup_root=backup_root,
    )


@pytest.mark.parametrize(("variable", "value", "error"), [
    ("SOCIALONE_DATABASE_URL", APP_URL.replace(f"{HOST}:{PG_PORT}/{DB}", "postgres:5432/socialone_db"),
     "Refusing non-rehearsal target"),
    ("SOCIALONE_MIGRATION_DATABASE_URL", MIGRATION_URL.replace(f"{HOST}:{PG_PORT}/{DB}", "postgres:5432/socialone_db"),
     "Refusing non-rehearsal target"),
    ("SOCIALONE_MIGRATION_DATABASE_URL", MIGRATION_URL.replace(str(PG_PORT), "5432"),
     "must target the private Compose database or the isolated 18015 rehearsal database"),
    ("SOCIALONE_MIGRATION_DATABASE_URL", APP_URL, "Refusing non-rehearsal target"),
    ("PGSERVICE", "simulated-service", "Refusing database connection overrides"),
    ("SOCIAL_API_ENABLED", "1", "Unsafe rehearsal configuration"),
    ("SOCIALONE_24TERM_ENABLED", "1", "Unsafe rehearsal configuration"),
    ("SOCIALONE_24TERM_LIVE_ORDER_ENABLED", "1", "Unsafe rehearsal configuration"),
])
def test_misdirected_configuration_stops_before_io(offline_qa, variable, value, error):
    offline_qa.env[variable] = value

    with pytest.raises(RuntimeError, match=error):
        qa.run("upgrade")

    offline_qa.connect.assert_not_called()
    offline_qa.socket.assert_not_called()
    assert offline_qa.backup.mock_calls == []


@pytest.mark.parametrize(("index", "value", "error"), [
    (0, "192.0.2.5", "Wrong cluster identity"),
    (1, 5432, "Wrong cluster identity"),
    (2, str(qa.ROOT), "Wrong cluster identity"),
    (3, "socialone_db", "Wrong maintenance identity"),
    (4, "socialone_app", "Wrong maintenance identity"),
])
def test_misdirected_connection_stops_after_identity_read(offline_qa, index, value, error):
    wrong_identity = list(offline_qa.identity.fetchone.return_value)
    wrong_identity[index] = value
    offline_qa.identity.fetchone.return_value = tuple(wrong_identity)

    with pytest.raises(RuntimeError, match=error):
        qa.run("upgrade")

    offline_qa.connect.assert_called_once_with(
        host=HOST, port=PG_PORT, dbname=DB, user=USER, password=PASSWORD, connect_timeout=4, autocommit=True,
    )
    assert offline_qa.connection.execute.call_count == 1
    offline_qa.gate.bind.assert_not_called()
    assert offline_qa.backup.mock_calls == []


@pytest.mark.parametrize(("source", "destination", "error"), [
    ([(AFTER,)], AFTER, "Unexpected current QA revision"),
    ([("0022_coupon_rules",)], AFTER, "Unexpected current QA revision"),
    ([], AFTER, "Expected exactly one verified previous QA revision"),
    ([(BEFORE,), (AFTER,)], AFTER, "Expected exactly one verified previous QA revision"),
    ([(BEFORE,)], BEFORE, "Unexpected QA migration target"),
])
def test_unexpected_revision_stops_before_backup(offline_qa, monkeypatch, source, destination, error):
    from app.database import connection

    monkeypatch.setattr(connection, "REVISION", destination)
    offline_qa.before.fetchall.return_value = source

    with pytest.raises(RuntimeError, match=error):
        qa.run("upgrade")

    offline_qa.gate.bind.assert_called_once_with((HOST, 18015))
    assert offline_qa.connection.execute.call_count == 2
    offline_qa.backup.process.assert_not_called()


@pytest.mark.parametrize("busy", ["http-port", "database-client"])
def test_active_qa_stops_before_backup(offline_qa, busy):
    if busy == "http-port":
        offline_qa.gate.bind.side_effect = OSError("simulated occupied port")
        with pytest.raises(OSError, match="simulated occupied port"):
            qa.run("upgrade")
    else:
        offline_qa.active_clients.fetchall.return_value = [("socialone_app", "idle", 1)]
        with pytest.raises(RuntimeError, match="QA clients still active"):
            qa.run("upgrade")

    offline_qa.backup.process.assert_not_called()


@pytest.mark.parametrize(("results", "error", "expected_steps"), [
    ([(1, b"")], "pg_dump.exe failed", ["mkdir", "process"]),
    ([(0, b""), (1, b"")], "pg_restore.exe failed", ["mkdir", "process", "process"]),
    ([(0, b""), (0, b"TABLE DATA public users test\n")], "Incomplete QA backup",
     ["mkdir", "process", "process"]),
    ([(0, b""), (0, INVENTORY)], "simulated unreadable dump",
     ["mkdir", "process", "process", "read_bytes"]),
])
def test_backup_proof_failure_stops_before_migration(offline_qa, results, error, expected_steps):
    backup = offline_qa.backup
    backup.process.side_effect = [CompletedProcess([], rc, stdout) for rc, stdout in results]
    backup.read_bytes.side_effect = RuntimeError("simulated unreadable dump")

    with pytest.raises(RuntimeError, match=error):
        qa.run("upgrade")

    assert [step[0] for step in backup.mock_calls] == expected_steps
    assert [qa.Path(entry.args[0][0]).name for entry in backup.process.call_args_list] == (
        ["pg_dump.exe", "pg_restore.exe"][:len(results)]
    )


def test_backup_list_hash_and_receipt_precede_alembic_and_grants(offline_qa, monkeypatch):
    migration = Mock()
    grants = Mock()
    events = []
    from scripts import native_rehearsal

    migration.side_effect = lambda revision: events.append(("migration", revision))
    grants.side_effect = lambda: events.append(("grants",))
    offline_qa.backup.output.side_effect = lambda value, **kwargs: events.append(("receipt", json.loads(value)))
    monkeypatch.setattr(native_rehearsal, "apply_schema_upgrade", migration)
    monkeypatch.setattr(native_rehearsal, "apply_app_role_grants", grants)
    qa.run("upgrade")

    backup = offline_qa.backup
    assert [step[0] for step in backup.mock_calls] == [
        "mkdir", "process", "process", "read_bytes", "output", "output",
    ]
    (folder,), mkdir_options = backup.mkdir.call_args
    assert folder.parent == offline_qa.backup_root
    assert mkdir_options == {"parents": True, "exist_ok": False}
    target = folder / "rehearsal.dump"
    backup.read_bytes.assert_called_once_with(target)
    dump, catalog = backup.process.call_args_list
    assert dump.args[0] == [
        qa.BIN / "pg_dump.exe", "--no-password", "--host", HOST, "--port", str(PG_PORT), "--username",
        USER, "--format=custom", "--file", target, DB,
    ]
    assert catalog.args[0] == [qa.BIN / "pg_restore.exe", "--list", target]
    migration.assert_called_once_with(AFTER)
    grants.assert_called_once_with()
    assert [event[0] for event in events] == ["receipt", "migration", "grants", "receipt"]
    receipt, final = [json.loads(entry.args[0]) for entry in backup.output.call_args_list]
    assert receipt == {
        "verified_dump": folder.name, "sha256": hashlib.sha256(DUMP_BYTES).hexdigest(),
        "database": DB, "before": BEFORE,
    }
    assert final == {"database": DB, "port": PG_PORT, "native_cluster_verified": True, "revision": AFTER}


def test_unexpected_revision_after_migration_is_rejected(offline_qa):
    offline_qa.after.fetchall.return_value = [(BEFORE,)]

    with pytest.raises(RuntimeError, match="Unexpected revision"):
        qa.run("upgrade")

    assert offline_qa.backup.output.call_count == 1
    assert json.loads(offline_qa.backup.output.call_args.args[0])["before"] == BEFORE
