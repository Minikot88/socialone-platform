import json
from types import SimpleNamespace
from unittest.mock import Mock

import pytest

from scripts import qa_regression as runner
from scripts import qa_runtime

QA_REVISION = qa_runtime.REVISION


def environment():
    base = 'postgresql+psycopg://{}:synthetic@127.0.0.1:55433/socialone_r2_rehearsal'
    return {'SOCIALONE_REHEARSAL': '1', 'SOCIALONE_FIXTURES': '1', 'SOCIALONE_HTTP_PORT': '18015',
            'SOCIALONE_DATABASE_URL': base.format('socialone_app'),
            'SOCIALONE_MIGRATION_DATABASE_URL': base.format('socialone_migrator')}


@pytest.mark.parametrize('key,value', [
    ('SOCIALONE_HTTP_PORT', '18014'), ('SOCIALONE_REHEARSAL', '0'), ('SOCIALONE_FIXTURES', '0'),
    ('SOCIALONE_DATABASE_URL', ''), ('SOCIALONE_MIGRATION_DATABASE_URL', ''),
    ('SOCIALONE_MIGRATION_DATABASE_URL', environment()['SOCIALONE_DATABASE_URL']),
    ('SOCIALONE_MIGRATION_DATABASE_URL', environment()['SOCIALONE_MIGRATION_DATABASE_URL'] + '?host=other'),
])
def test_wrong_environment_rejected_before_proof(key, value):
    with pytest.raises(ValueError):
        runner.validate_environment({**environment(), key: value})


def test_untrusted_flags_and_credentials_are_not_forwarded(tmp_path):
    inherited = dict(environment(), SOCIALONE_V4_HTTPX='1', SOCIAL_API_KEY='private',
                     SOCIALONE_OMISE_TEST_KEY_FILE='private', PYTEST_ADDOPTS='-k nothing',
                     SOCIALONE_24TERM_ENABLED='1', PANEL_DB='private', SOCIALONE_SHOP_KEY='private')
    child = runner.child_environment(inherited, tmp_path)
    assert child.get('SOCIALONE_CARE_TEST_DB') == '1'
    assert child.get('SOCIALONE_DEMO') == '1'
    assert child['SOCIALONE_24TERM_LIVE_ORDER_ENABLED'] == '0'
    assert child['SOCIAL_API_ENABLED'] == child['SOCIALONE_24TERM_ENABLED'] == '0'
    assert not {'SOCIAL_API_KEY', 'SOCIALONE_V4_HTTPX', 'SOCIALONE_OMISE_TEST_KEY_FILE', 'PYTEST_ADDOPTS'} & child.keys()
    assert 'private' not in child.values()
    assert len(child['SOCIALONE_SHOP_KEY']) >= 32
    assert child['COVERAGE_FILE'] == str(tmp_path / '.coverage')


@pytest.mark.parametrize('stage', ['database', 'launcher', 'migrator'])
def test_proof_failure_never_runs_pytest_or_echoes_exception(stage, monkeypatch, tmp_path, capsys):
    for key, value in environment().items():
        monkeypatch.setenv(key, value)
    proof = Mock()
    proof.REVISION = QA_REVISION
    proof.verify_database.return_value = {'revision': QA_REVISION}
    proof.verify_launcher.return_value = {'revision': QA_REVISION, 'http_port': 18015}
    monkeypatch.setattr(runner, 'proof_module', lambda: proof)
    migrator = Mock()
    monkeypatch.setattr(runner, 'verify_migrator', migrator)
    target = migrator if stage == 'migrator' else getattr(proof, f'verify_{stage}')
    target.side_effect = RuntimeError('private DSN')
    launch = Mock()
    monkeypatch.setattr(runner.subprocess, 'run', launch)
    assert runner.run(tmp_path / 'run') != 0
    launch.assert_not_called()
    receipt = (tmp_path / 'run' / 'summary.json').read_text(encoding='utf-8')
    assert json.loads(receipt)['stage'] == stage
    assert 'private DSN' not in receipt + str(capsys.readouterr())


def test_test_report_omits_tracebacks_and_parametrized_values():
    failure = SimpleNamespace(nodeid='backend/tests/test_case.py::test_checkout[private]', longrepr='private')
    stats = runner.test_summary({'failed': [failure], 'passed': [object()], 'skipped': [failure],
                                 'subtests passed': [object(), object()]})
    assert stats['passed'] == stats['failed'] == stats['skipped'] == 1
    assert stats['subtests_passed'] == 2
    assert stats['failed_tests'] == ['backend/tests/test_case.py::test_checkout']
    assert 'private' not in json.dumps(stats)


def test_pytest_network_guard_allows_only_rehearsal_and_ephemeral_loopback():
    for target in [('127.0.0.1', 18015), ('127.0.0.1', 55433), ('127.0.0.1', 50001), ('::1', 60000, 0, 0)]:
        runner.restrict_network('socket.connect', (None, target))
    for target in [('192.0.2.1', 55433), ('127.0.0.1', 18014), ('127.0.0.1', 8000)]:
        with pytest.raises(PermissionError):
            runner.restrict_network('socket.connect', (None, target))
    with pytest.raises(PermissionError):
        runner.restrict_network('socket.getaddrinfo', ('example.com', 443))


@pytest.mark.parametrize('exit_code,skipped,gate,expected', [
    (0, 0, 'PASS', 'PASS'), (0, 5, 'PASS', 'PARTIAL'),
    (1, 0, 'PASS', 'FAIL'), (0, 0, 'FAIL', 'FAIL'),
])
def test_verified_run_preserves_skips_and_failing_gates(monkeypatch, tmp_path, exit_code, skipped, gate, expected):
    for key, value in environment().items():
        monkeypatch.setenv(key, value)
    proof = Mock()
    proof.REVISION = QA_REVISION
    proof.verify_database.return_value = {'revision': QA_REVISION}
    proof.verify_launcher.return_value = {'revision': QA_REVISION, 'http_port': 18015}
    monkeypatch.setattr(runner, 'proof_module', lambda: proof)
    monkeypatch.setattr(runner, 'verify_migrator', Mock())
    gates = {'full_backend_gate': 'PASS', 'backend_app_gate': 'PASS',
             'financial_gate': 'PASS', 'expanded_financial_gate': gate}
    monkeypatch.setattr(runner.runpy, 'run_path', lambda path: {'generate': lambda source: gates})

    def launch(command, **kwargs):
        assert '--cov-branch' in command and '--cov-fail-under=85' in command
        assert 'backend/tests' in command and 'tests' in command
        assert 'synthetic@' not in str(command)
        assert kwargs['stdout'] == kwargs['stderr'] == runner.subprocess.DEVNULL
        summary = runner.test_summary({'passed': [object()]})
        summary['skipped'] = skipped
        (tmp_path / 'run' / 'test-summary.json').write_text(json.dumps(summary), encoding='utf-8')
        return SimpleNamespace(returncode=exit_code)

    monkeypatch.setattr(runner.subprocess, 'run', launch)
    assert (runner.run(tmp_path / 'run') == 0) == (expected == 'PASS')
    receipt = json.loads((tmp_path / 'run' / 'summary.json').read_text(encoding='utf-8'))
    assert receipt['result'] == expected
    assert receipt['identity_verified'] is True
    assert 'synthetic@' not in str(receipt)


def test_full_regression_requires_verified_database_and_http_launcher(monkeypatch, tmp_path):
    for key, value in environment().items():
        monkeypatch.setenv(key, value)
    proof = Mock()
    proof.REVISION = QA_REVISION
    proof.verify_database.return_value = {'revision': QA_REVISION}
    proof.verify_launcher.return_value = {'revision': QA_REVISION, 'http_port': 18015}
    monkeypatch.setattr(runner, 'proof_module', lambda: proof)
    monkeypatch.setattr(runner, 'verify_migrator', Mock())
    gates = {'full_backend_gate': 'PASS', 'backend_app_gate': 'PASS',
             'financial_gate': 'PASS', 'expanded_financial_gate': 'PASS'}
    monkeypatch.setattr(runner.runpy, 'run_path', lambda path: {'generate': lambda source: gates})

    def launch(_command, **_kwargs):
        (tmp_path / 'run' / 'test-summary.json').write_text(
            json.dumps(runner.test_summary({'passed': [object()]})), encoding='utf-8')
        return SimpleNamespace(returncode=0)

    monkeypatch.setattr(runner.subprocess, 'run', launch)
    assert runner.run(tmp_path / 'run') == 0
    proof.verify_database.assert_called_once_with()
    proof.verify_launcher.assert_called_once_with()
    assert json.loads((tmp_path / 'run' / 'summary.json').read_text())['result'] == 'PASS'
