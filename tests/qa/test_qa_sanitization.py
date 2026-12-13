import json
import traceback
from unittest.mock import Mock

import pytest

from scripts import qa_regression as regression
from scripts import qa_runtime as runtime

PRIVATE = "synthetic-unprintable-detail"


class UnexpectedProofError(Exception):
    pass


def fail_with_chain(*_args, **_kwargs):
    try:
        raise ValueError(f"{PRIVATE}-cause")
    except ValueError as cause:
        error = UnexpectedProofError(f"{PRIVATE}-message")
        error.add_note(f"{PRIVATE}-note")
        raise error from cause


def assert_redacted_failure(operation, expected):
    with pytest.raises(RuntimeError, match=f"^{expected}$") as failure:
        operation()

    error = failure.value
    assert error.__cause__ is None
    assert error.__context__ is None
    assert PRIVATE not in "".join(traceback.format_exception(error))


def test_serving_database_discards_driver_exception_chain(monkeypatch):
    engine = Mock()
    engine.connect.side_effect = fail_with_chain
    monkeypatch.setattr(runtime, "validate_environment", lambda: engine.url)

    assert_redacted_failure(lambda: runtime.inspect_database(engine), "qa_database_or_schema_mismatch")


def test_database_proof_discards_disposal_exception_chain(monkeypatch):
    from app.database import connection

    engine = Mock()
    engine.dispose.side_effect = fail_with_chain
    monkeypatch.setattr(connection, "build_engine", lambda: engine)
    monkeypatch.setattr(runtime, "validate_environment", Mock())
    monkeypatch.setattr(runtime, "inspect_database", Mock(return_value=runtime.EXPECTED))

    assert_redacted_failure(runtime.verify_database, "qa_database_verification_failed")
    engine.dispose.assert_called_once_with()


def test_no_stop_on_sensitive_launcher_response_error(monkeypatch, capsys):
    monkeypatch.setattr(runtime, "read_owner", lambda: {"instance": "a" * 32, "pid": 7})
    response = Mock(status_code=200, headers={"X-SocialOne-Fixtures": "1"})
    response.json.side_effect = fail_with_chain
    monkeypatch.setattr(runtime.httpx, "get", Mock(return_value=response))
    marker = Mock()
    monkeypatch.setattr(runtime, "stop_marker", marker)

    assert_redacted_failure(runtime.verify_launcher, "qa_launcher_not_verified")
    assert runtime.main(["stop"]) == 1
    marker.assert_not_called()
    output = capsys.readouterr()
    assert json.loads(output.out) == {"error": "qa_stop_failed"}
    assert output.err == ""


def test_runtime_cli_redacts_unexpected_launch_failure(monkeypatch, capsys):
    monkeypatch.setattr(runtime, "start", fail_with_chain)

    assert runtime.main(["start"]) == 1
    output = capsys.readouterr()
    assert json.loads(output.out) == {"error": "qa_start_failed"}
    assert output.err == ""


def test_regression_proof_failure_retains_stage_and_class_only(monkeypatch, tmp_path, capsys):
    monkeypatch.setattr(regression, "validate_environment", Mock())
    monkeypatch.setattr(regression, "child_environment", Mock(return_value={}))
    proof = Mock()
    proof.verify_database.side_effect = fail_with_chain
    monkeypatch.setattr(regression, "proof_module", lambda: proof)
    suite = Mock()
    monkeypatch.setattr(regression, "run_suite", suite)

    directory = tmp_path / "run"
    assert regression.run(directory) == 2
    suite.assert_not_called()
    expected = {"result": "BLOCKED", "stage": "database", "error_type": "UnexpectedProofError"}
    assert json.loads((directory / "summary.json").read_text(encoding="utf-8")) == expected
    output = capsys.readouterr()
    assert json.loads(output.out) == expected
    assert output.err == ""


def test_regression_cli_redacts_unexpected_report_error(monkeypatch, capsys):
    monkeypatch.setattr(regression, "run", fail_with_chain)

    assert regression.main(["--run-id", "synthetic-run"]) == 2
    output = capsys.readouterr()
    assert json.loads(output.out) == {"result": "BLOCKED", "stage": "report", "error_type": "UnexpectedProofError"}
    assert output.err == ""


@pytest.mark.parametrize("signal", [KeyboardInterrupt, SystemExit, GeneratorExit])
def test_process_control_passes_through_cli_boundaries(signal, monkeypatch, capsys):
    monkeypatch.setattr(runtime, "start", Mock(side_effect=signal))
    monkeypatch.setattr(regression, "run", Mock(side_effect=signal))

    with pytest.raises(signal):
        runtime.main(["start"])
    with pytest.raises(signal):
        regression.main(["--run-id", "synthetic-run"])

    assert capsys.readouterr() == ("", "")
