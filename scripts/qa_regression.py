"""Run the complete local V4 regression only against a verified 18015 rehearsal.

From the project root, use backend/.venv/Scripts/python.exe -B scripts/qa_regression.py
--run-id <new-slug>. Never put credentials on the command line.
"""
import argparse
import json
import os
import re
import runpy
import secrets
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DB = 'socialone_r2_rehearsal'
ROLES = {'SOCIALONE_DATABASE_URL': 'socialone_app', 'SOCIALONE_MIGRATION_DATABASE_URL': 'socialone_migrator'}
FLAGS = {'SOCIALONE_REHEARSAL': '1', 'SOCIALONE_FIXTURES': '1', 'SOCIALONE_HTTP_PORT': '18015'}
SOURCES = ('backend/app', 'socialone', 'game_topup', 'server', 'term24', 'access', 'provider_payload', 'provider_sync')


class RedactedFailure:
    """Fail closed without keeping exception messages, objects, or tracebacks."""

    def __enter__(self):
        self.error_type = None
        self.error_location = None
        self.error_code = None
        return self

    def __exit__(self, error_type, _error, traceback):
        # Process-control signals must keep their normal semantics.
        if error_type is None or not issubclass(error_type, Exception):
            return False
        self.error_type = error_type.__name__
        code = getattr(_error, "winerror", None)
        if type(code) is not int:
            code = getattr(_error, "errno", None)
        if type(code) is int:
            self.error_code = code
        while traceback is not None:
            path = Path(traceback.tb_frame.f_code.co_filename)
            try:
                relative = path.resolve().relative_to(ROOT)
            except (OSError, ValueError):
                relative = None
            if relative and relative.parts and relative.parts[0] in {"backend", "scripts"}:
                self.error_location = f"{relative.as_posix()}:{traceback.tb_lineno}"
            traceback = traceback.tb_next
        return True


def validate_environment(env):
    from sqlalchemy import make_url
    from sqlalchemy.exc import ArgumentError

    if any(env.get(key) != expected for key, expected in FLAGS.items()):
        raise ValueError('Isolated fixtures required')
    for name, role in ROLES.items():
        try:
            url = make_url(env.get(name, ''))
        except ArgumentError:
            raise ValueError('Missing rehearsal URL') from None
        if (url.drivername != 'postgresql+psycopg' or url.host != '127.0.0.1' or url.port != 55433
                or url.database != DB or url.username != role or not url.password or url.query):
            raise ValueError('Invalid rehearsal URL')


def proof_module():
    from scripts import qa_runtime

    return qa_runtime


def verify_migrator():
    from app.database.connection import build_engine

    engine = build_engine('SOCIALONE_MIGRATION_DATABASE_URL')
    try:
        with engine.connect() as connection:
            peer = connection.connection.driver_connection.info
            if (peer.host, peer.hostaddr, peer.port) != ('127.0.0.1', '127.0.0.1', 55433):
                raise RuntimeError('Unexpected rehearsal migrator peer')
            connection.exec_driver_sql('SET TRANSACTION READ ONLY')
            identity = connection.exec_driver_sql('SELECT current_database(), current_user, session_user').one()
            if tuple(identity) != (DB, 'socialone_migrator', 'socialone_migrator'):
                raise RuntimeError('Unexpected rehearsal migrator identity')
    finally:
        engine.dispose()


def child_environment(env, directory):
    keep = ('PATH', 'SYSTEMROOT', 'WINDIR', 'COMSPEC', 'TEMP', 'TMP', 'USERPROFILE', 'LOCALAPPDATA', *ROLES)
    return {
        **{k: env[k] for k in keep if k in env}, **FLAGS,
        'PYTHONPATH': os.pathsep.join((str(ROOT / 'backend'), str(ROOT))),
        'SOCIAL_API_ENABLED': '0', 'SOCIALONE_24TERM_ENABLED': '0', 'SOCIALONE_24TERM_LIVE_ORDER_ENABLED': '0',
        'SOCIALONE_DEMO': '1',  # exercise synthetic wallet paths after both QA identities are verified
        'SOCIALONE_CARE_TEST_DB': '1',
        'SOCIALONE_SHOP_KEY': secrets.token_hex(32),
        'PANEL_DB': str(directory / 'synthetic.sqlite3'),
        'COVERAGE_FILE': str(directory / '.coverage'),
        'PYTHONUTF8': '1',
    }


def test_summary(stats):
    counts = {key: len(stats.get(key, ())) for key in ('passed', 'failed', 'skipped', 'error', 'xfailed', 'xpassed')}
    for outcome in ('passed', 'failed', 'skipped'):
        counts[f'subtests_{outcome}'] = len(stats.get(f'subtests {outcome}', ()))
    for key in ('failed', 'error', 'skipped'):
        names = []
        for report in stats.get(key, ()):
            name = report.nodeid.partition('[')[0].replace('\\', '/')
            names.append(name if re.fullmatch(r'(?:backend/)?tests/test_\w+\.py(?:::\w+)*', name) else '[redacted]')
        counts[f'{key}_tests'] = names
        if key != 'skipped':
            counts[f'{key}_lines'] = [getattr(report, 'qa_test_line', None) for report in stats.get(key, ())]
            counts[f'{key}_locations'] = [getattr(report, 'qa_app_location', None) for report in stats.get(key, ())]
    return counts


def restrict_network(event, args):
    # Windows asyncio socket pairs and the legacy SQLite HTTP tests use dynamic loopback ports.
    local = ('127.0.0.1', '::1', 'localhost')
    if event == 'socket.getaddrinfo' and args[0] not in local:
        raise PermissionError('Non-local name resolution disabled')
    if event == 'socket.connect':
        addr = args[1]
        if (not isinstance(addr, tuple) or addr[0] not in local
                or (addr[1] not in (18015, 55433) and addr[1] < 49152)):
            raise PermissionError('Only rehearsal and ephemeral loopback sockets allowed')


def pytest_configure():
    # This module is a pytest plugin only in the dedicated child process.
    sys.addaudithook(restrict_network)


def pytest_exception_interact(node, call, report):
    """Record only the failing line number inside a test, never its inputs or output."""
    if call.excinfo is not None:
        category = call.excinfo.type.__name__
        if re.fullmatch(r'[A-Za-z_]{1,60}', category):
            screened = node.path.name if re.fullmatch(r'test_\w+\.py', node.path.name) else 'test'
            report.qa_app_location = category + ' ' + screened
            for entry in reversed(call.excinfo.traceback):
                if isinstance(entry.path, Path) and entry.path.is_relative_to(ROOT / 'backend' / 'app'):
                    report.qa_app_location += f' {entry.path.name}:{entry.lineno + 1}'
                    break
        for entry in reversed(call.excinfo.traceback):
            if entry.path == node.path:
                report.qa_test_line = entry.lineno + 1
                break


def pytest_terminal_summary(terminalreporter):
    """Explicit child pytest plugin. Never persist tracebacks, captured output or parameter values."""
    path = Path(os.environ['COVERAGE_FILE']).with_name('test-summary.json')
    path.write_text(json.dumps(test_summary(terminalreporter.stats), indent=2) + '\n', encoding='utf-8')


def run_suite(directory, env):
    config = directory / '.coveragerc'
    config.write_text('[report]\ninclude_namespace_packages = true\nprecision = 4\n', encoding='utf-8')
    command = [
        sys.executable, '-B', '-m', 'pytest', '-p', 'scripts.qa_regression', '-p', 'no:cacheprovider',
        '-q', '--tb=no', '--disable-warnings', 'backend/tests', 'tests',
        *(f'--cov={source}' for source in SOURCES),
        '--cov-branch', '--cov-fail-under=85', f'--cov-config={config}',
        f'--cov-report=json:{directory / "full-coverage.json"}',
    ]
    return subprocess.run(command, cwd=ROOT, env=env, stdout=subprocess.DEVNULL,
                          stderr=subprocess.DEVNULL, check=False).returncode


def run(directory):
    directory.mkdir(parents=True, exist_ok=False)
    report = {'result': 'BLOCKED', 'stage': 'environment'}

    def checkpoint():
        temporary = directory / '.summary.json.tmp'
        temporary.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
        temporary.replace(directory / 'summary.json')

    with RedactedFailure() as failure:
        validate_environment(os.environ)
        child = child_environment(os.environ, directory)
        checkpoint()
        report['stage'] = 'database'
        checkpoint()
        proof = proof_module()
        database = proof.verify_database()
        report['stage'] = 'migrator'
        checkpoint()
        verify_migrator()
        report['stage'] = 'launcher'
        checkpoint()
        launcher = proof.verify_launcher()
        if (not database or not launcher or launcher.get('http_port') != 18015
                or any(launcher.get(key) != value for key, value in database.items())
                or database.get('revision') != '0030_notif_support_pref'):
            raise RuntimeError('Rehearsal identity mismatch')
        report['identity_verified'] = True
        report['stage'] = 'pytest'
        checkpoint()
        report['pytest_exit'] = run_suite(directory, child)
        report['tests'] = json.loads((directory / 'test-summary.json').read_text(encoding='utf-8'))
        report['stage'] = 'coverage'
        checkpoint()
        generate = runpy.run_path(str(ROOT / 'scripts/report-v4-coverage.py'))['generate']
        report['coverage'] = generate(directory / 'full-coverage.json')
        tests = report['tests']
        gates = ('backend_app_gate', 'full_backend_gate', 'financial_gate', 'expanded_financial_gate')
        passed = (report['pytest_exit'] == 0 and tests['passed'] > 0 and not tests['failed'] and not tests['error']
                  and not tests['subtests_failed']
                  and all(report['coverage'][key] == 'PASS' for key in gates))
        result = 'PASS' if passed else 'FAIL'
        if passed and (tests['skipped'] or tests['subtests_skipped'] or tests['xfailed'] or tests['xpassed']):
            result = 'PARTIAL'
        report.update(result=result, stage='complete')
    if failure.error_type is not None:
        report['error_type'] = failure.error_type
    checkpoint()
    print(json.dumps(report))
    return {'PASS': 0, 'PARTIAL': 1, 'FAIL': 1, 'BLOCKED': 2}[report['result']]


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--run-id', required=True)
    args = parser.parse_args(argv)
    if not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}', args.run_id):
        parser.error('Use a fresh alphanumeric run ID with optional hyphens or underscores')
    sys.path[:0] = [str(ROOT / 'backend'), str(ROOT)]
    with RedactedFailure() as failure:
        try:
            return run(ROOT / 'reports/private' / args.run_id)
        except OSError:
            parser.error('Cannot create the private report. Choose a new writable run directory')
    print(json.dumps({'result': 'BLOCKED', 'stage': 'report', 'error_type': failure.error_type}))
    return 2


if __name__ == '__main__':
    raise SystemExit(main())
