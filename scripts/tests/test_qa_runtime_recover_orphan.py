import json
from contextlib import contextmanager, nullcontext

import pytest

from scripts import qa_runtime


def owner(instance="a" * 32, pid=43210):
    return {"instance": instance, "pid": pid}


@pytest.fixture
def marker(tmp_path, monkeypatch):
    path = tmp_path / "runtime.json"
    monkeypatch.setattr(qa_runtime, "STATE", path)
    monkeypatch.setattr(qa_runtime, "WRITER_LOCK", tmp_path / "writer.lock")
    monkeypatch.setattr(qa_runtime, "qa_writer_lock", nullcontext)
    return path


def use_port_context(monkeypatch, action=None):
    @contextmanager
    def port():
        if action:
            action()
        yield

    monkeypatch.setattr(qa_runtime, "exclusive_qa_port", port)


def test_recover_orphan_clears_well_formed_marker_only_after_proofs(marker, monkeypatch):
    marker.write_text(json.dumps(owner()), encoding="utf-8")
    monkeypatch.setattr(qa_runtime, "pid_is_absent", lambda pid: True)
    use_port_context(monkeypatch)

    assert qa_runtime.recover_orphan() == {"recovered": True, "instance": "a" * 32}
    assert not marker.exists()


@pytest.mark.parametrize(("pid_state", "query"), [
    ("live", (True, 0)),
    ("ambiguous", (False, 5)),
])
def test_recovery_preserves_marker_when_pid_is_live_or_ambiguous(marker, monkeypatch, pid_state, query):
    content = json.dumps(owner())
    marker.write_text(content, encoding="utf-8")
    monkeypatch.setattr(qa_runtime, "_windows_process_query", lambda pid: query)
    check_pid = qa_runtime.pid_is_absent
    monkeypatch.setattr(qa_runtime, "pid_is_absent", lambda pid: check_pid(pid, platform="nt"))
    use_port_context(monkeypatch)

    with pytest.raises(RuntimeError, match="qa_owner_pid_present_or_ambiguous"):
        qa_runtime.recover_orphan()
    assert marker.read_text(encoding="utf-8") == content


def test_windows_pid_absence_uses_only_definitive_missing_pid_error(monkeypatch):
    monkeypatch.setattr(qa_runtime, "_windows_process_query", lambda pid: (False, 87))
    monkeypatch.setattr(qa_runtime.os, "kill", lambda *args: pytest.fail("must not signal on Windows"))

    assert qa_runtime.pid_is_absent(43210, platform="nt")


def test_recovery_preserves_marker_when_port_is_not_exclusive(marker, monkeypatch):
    content = json.dumps(owner())
    marker.write_text(content, encoding="utf-8")
    monkeypatch.setattr(qa_runtime, "pid_is_absent", lambda pid: True)

    @contextmanager
    def occupied_port():
        raise RuntimeError("qa_port_not_exclusive")
        yield

    monkeypatch.setattr(qa_runtime, "exclusive_qa_port", occupied_port)
    with pytest.raises(RuntimeError, match="qa_port_not_exclusive"):
        qa_runtime.recover_orphan()
    assert marker.read_text(encoding="utf-8") == content


@pytest.mark.parametrize("content", [
    "not-json", '{"instance":"bad","pid":1}', "[]",
    '{"instance":"' + "a" * 32 + '","pid":43210,"pid":43211}',
])
def test_recovery_preserves_malformed_marker(marker, monkeypatch, content):
    marker.write_text(content, encoding="utf-8")
    monkeypatch.setattr(qa_runtime, "pid_is_absent", lambda pid: True)
    use_port_context(monkeypatch)

    with pytest.raises(RuntimeError, match="invalid_qa_owner"):
        qa_runtime.recover_orphan()
    assert marker.read_text(encoding="utf-8") == content


def test_recovery_preserves_marker_changed_during_port_check(marker, monkeypatch):
    marker.write_text(json.dumps(owner()), encoding="utf-8")
    monkeypatch.setattr(qa_runtime, "pid_is_absent", lambda pid: True)
    use_port_context(monkeypatch, lambda: marker.write_text(json.dumps(owner("b" * 32, 43211)), encoding="utf-8"))

    with pytest.raises(RuntimeError, match="qa_owner_changed"):
        qa_runtime.recover_orphan()
    assert json.loads(marker.read_text(encoding="utf-8")) == owner("b" * 32, 43211)


def test_recover_orphan_is_non_destructive_when_marker_missing(marker):
    assert qa_runtime.recover_orphan() == {"recovered": False, "reason": "owner_marker_absent"}
    assert not marker.exists()


def test_powershell_recovery_route_precedes_credential_loading():
    source = (qa_runtime.ROOT / "scripts" / "qa-local.ps1").read_text(encoding="utf-8")
    route = source.index("if ($Action -eq 'RecoverOrphan')")
    lock_setup = source.index("if ($Action -notin 'Health','VerifyDb')")
    credential_load = source.index("Read-RehearsalKey 'postgres'")

    assert "'RecoverOrphan'" in source.split("ValidateSet(", 1)[1].split(")", 1)[0]
    assert "Invoke-QACommand scripts/qa_runtime.py recover-orphan" in source[route:lock_setup]
    assert route < lock_setup < credential_load
