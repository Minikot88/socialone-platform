"""Provision an independent local PG cluster once. Never reset or adopt another cluster."""
import argparse
import hashlib
import json
import os
import socket
import subprocess
import sys
import uuid
from datetime import UTC, datetime
from pathlib import Path

import psycopg

ROOT = Path(__file__).resolve().parents[1]
BIN = ROOT / '.local-tools/v4-postgres/pgsql/bin'
DATA = ROOT / '.local-tools/v4-postgres/qa-resume-18015'
STARTUP_LOG = DATA.with_suffix('.log')
BASELINE = ROOT / 'data/socialone-qa-18015-initialized.sqlite3'
DIGEST = 'dd4e27af0e8e4183a63eddc67d20fff751197fd444c84370302acb901e09700b'
DB = 'socialone_r2_rehearsal'
HOST = '127.0.0.1'
PORT = 55433


def preflight(folder, snapshot):
    if folder.exists() or folder.is_symlink() or folder.resolve() != folder.absolute():
        raise FileExistsError('Refusing existing or redirected data directory')
    if hashlib.sha256(snapshot.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('Unexpected synthetic baseline')
    with socket.socket() as sock:
        sock.bind((HOST, PORT))


def match_server(host, port, path):
    if (host, port, Path(path).resolve()) != (HOST, PORT, DATA) or DATA.resolve() != DATA:
        raise RuntimeError('Wrong cluster identity')


def checked(args, **kwargs):
    # Never echo child output. A migration error can include sensitive parameters.
    # A detached postgres inherits pg_ctl's handles. Capturing pipes here blocks
    # until the server exits even when pg_ctl has already reported readiness.
    output = subprocess.DEVNULL if Path(args[0]).name == 'pg_ctl.exe' else subprocess.PIPE
    result = subprocess.run(args, check=False, cwd=ROOT, stdout=output, stderr=output, **kwargs)
    if result.returncode:
        raise RuntimeError(f'{Path(args[0]).name} failed with exit code {result.returncode}')
    return result.stdout


def apply_schema_upgrade(revision):
    """Run Alembic inside this guarded QA process; avoid spawning a Python child."""
    from alembic import command
    from alembic.config import Config

    command.upgrade(Config(str(ROOT / 'backend/alembic.ini')), revision)


def apply_app_role_grants():
    """Apply the existing role grants in-process after the guarded migration."""
    import importlib.util

    path = ROOT / 'database/scripts/grant_app_role.py'
    spec = importlib.util.spec_from_file_location('socialone_qa_grant_app_role', path)
    if spec is None or spec.loader is None:
        raise RuntimeError('Cannot load the verified QA role grant routine')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.main()


def admin(name, password):
    conn = psycopg.connect(host=HOST, port=PORT, dbname=name, user='socialone_migrator',
                           password=password, connect_timeout=4, autocommit=True)
    row = conn.execute('SELECT host(inet_server_addr()),inet_server_port(),current_setting(\'data_directory\'),'
                       'current_database(),current_user').fetchone()
    match_server(*row[:3])
    if row[3:] != (name, 'socialone_migrator'):
        raise RuntimeError('Wrong maintenance identity')
    return conn


def runtime_environment():
    names = ('PATH', 'SYSTEMROOT', 'WINDIR', 'TEMP', 'TMP')
    return {name: os.environ[name] for name in names if name in os.environ}


def snapshot(password, revision):
    if __package__:
        from .qa_backup_paths import backup_directory
    else:
        from qa_backup_paths import backup_directory
    try:
        directory = backup_directory()
    except ValueError as error:
        raise RuntimeError('Unexpected QA backup directory') from error
    clean = runtime_environment()
    with admin(DB, password) as conn, conn.transaction():
        conn.execute('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
        if conn.execute('SELECT version_num FROM alembic_version').fetchall() != [(revision,)]:
            raise RuntimeError('Unexpected QA snapshot revision')
        snapshot_id, captured_at, imports, differences, mismatches, tables, ledger_rows, interest_rows = conn.execute(
            """SELECT pg_export_snapshot(), transaction_timestamp(),
               (SELECT count(*) FROM sqlite_imports), (SELECT count(*) FROM financial_differences),
               (SELECT count(*) FROM users u WHERE balance<>coalesce(
                    (SELECT sum(amount) FROM ledger l WHERE l.user_id=u.id),0)),
               (SELECT count(*) FROM pg_tables WHERE schemaname='public'),
               (SELECT count(*) FROM ledger), (SELECT count(*) FROM affiliate_interests)"""
        ).fetchone()
        if imports != 1 or differences or mismatches or ledger_rows <= 0:
            raise RuntimeError('QA snapshot reconciliation failed')
        dump = checked([BIN / 'pg_dump.exe', '--no-password', '--host', HOST, '--port', str(PORT), '--username',
                        'socialone_migrator', '--format=custom', '--snapshot', snapshot_id, '--lock-wait-timeout=5s', DB],
                       env={**clean, 'PGPASSWORD': password}, timeout=150)

    inventory = checked([BIN / 'pg_restore.exe', '--list'], input=dump, env=clean, timeout=30)
    catalog = inventory.splitlines()
    if (not dump.startswith(b'PGDMP') or not any(line.split() == [b';', b'dbname:', DB.encode()] for line in catalog)
            or not all(b'TABLE DATA public ' + table + b' ' in inventory
                       for table in (b'users', b'ledger', b'coupons', b'affiliate_interests'))
            or sum(b' TABLE DATA public ' in line for line in catalog) != tables):
        raise RuntimeError('Incomplete QA snapshot')

    if directory.resolve(strict=True) != directory:
        raise RuntimeError('Redirected QA backup directory')
    folder = directory / ('qa-18015-' + datetime.now(UTC).strftime('%Y%m%dT%H%M%SZ-') + uuid.uuid4().hex[:8])
    folder.mkdir(exist_ok=False)
    if folder.resolve(strict=True) != folder:
        raise RuntimeError('Redirected QA snapshot directory')
    with (folder / 'rehearsal.dump').open('xb') as stream:
        stream.write(dump)
        stream.flush()
        os.fsync(stream.fileno())
    return {'verified_dump': folder.name, 'sha256': hashlib.sha256(dump).hexdigest(), 'database': DB,
            'revision': revision, 'port': PORT, 'snapshot_utc': captured_at.astimezone(UTC).isoformat(),
            'tables': tables, 'ledger_rows': ledger_rows, 'interest_rows': interest_rows}


def run(action):
    from app.database.connection import REVISION, database_url

    if any(os.environ.get(k) for k in ('PGHOSTADDR', 'PGSERVICE', 'PGSERVICEFILE', 'PGOPTIONS')):
        raise RuntimeError('Refusing database connection overrides')
    if action == 'snapshot':
        url = database_url('SOCIALONE_MIGRATION_DATABASE_URL')
        if ((url.host, url.port, url.database, url.username) != (HOST, PORT, DB, 'socialone_migrator')
                or os.getenv('SOCIALONE_FIXTURES') != '1'):
            raise RuntimeError('Refusing non-rehearsal snapshot target')
        print(json.dumps(snapshot(url.password, REVISION)), flush=True)
        return
    urls = [database_url(key) for key in ['SOCIALONE_DATABASE_URL', 'SOCIALONE_MIGRATION_DATABASE_URL']]
    for url, role in zip(urls, ['socialone_app', 'socialone_migrator'], strict=True):
        if (url.host, url.port, url.database, url.username) != (HOST, PORT, DB, role):
            raise RuntimeError('Refusing non-rehearsal target')
    password = urls[1].password
    clean = runtime_environment()
    if action == 'provision':
        preflight(DATA, BASELINE)
        print('Initializing fresh loopback cluster', flush=True)
        # Windows initdb re-execs with a restricted token and reads the console for -W.
        # Only the wrapper creates this private, per-launch directory.
        private = Path(os.environ['QA_INIT_PRIVATE'])
        if private.resolve().parent != ROOT / 'data/v4-config/qa-native-18015' or private.resolve() != private:
            raise RuntimeError('Unexpected staging directory')
        keyfile = private / 'init.pw'
        with keyfile.open('x', encoding='ascii') as stream:
            stream.write(password + '\n')
        try:
            checked([BIN / 'initdb.exe', '-D', DATA, '-U', 'socialone_migrator', f'--pwfile={keyfile}',
                     '--auth=scram-sha-256', '--encoding=UTF8', '--locale=C', '--no-instructions'],
                    env=clean, stdin=subprocess.DEVNULL, timeout=90)
        finally:
            keyfile.unlink(missing_ok=True)
    if action in ('provision', 'start'):
        if DATA.resolve() != DATA or not (DATA / 'PG_VERSION').is_file():
            raise RuntimeError('Missing native QA cluster')
        print('Starting native QA PostgreSQL', flush=True)
        # Crash recovery must be able to sync every file inside PGDATA on Windows.
        checked([BIN / 'pg_ctl.exe', '-D', DATA, '-l', STARTUP_LOG, '-w', '-t', '20',
                 '-o', '-h 127.0.0.1 -p 55433 -c log_statement=none -c log_min_error_statement=panic',
                 'start'], env=clean, stdin=subprocess.DEVNULL)
    if action == 'start':
        with admin('postgres', password) as conn:
            if not conn.execute('SELECT 1 FROM pg_database WHERE datname=%s', (DB,)).fetchone():
                print('Empty native cluster ready. Run InitializeDb before API startup.')
                return
    if action == 'upgrade':
        # Only the existing local rehearsal can be upgraded, with its API stopped.
        if not (os.getenv('SOCIALONE_FIXTURES') == '1' and os.getenv('SOCIALONE_REHEARSAL') == '1'
                and os.getenv('SOCIALONE_HTTP_PORT') == '18015'
                and all(os.getenv(k, '0') == '0' for k in ('SOCIALONE_24TERM_ENABLED', 'SOCIAL_API_ENABLED',
                                                           'SOCIALONE_24TERM_LIVE_ORDER_ENABLED'))):
            raise RuntimeError('Unsafe rehearsal configuration')
        with socket.socket() as gate, admin(DB, password) as conn:
            if hasattr(socket, 'SO_EXCLUSIVEADDRUSE'):
                gate.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
            gate.bind((HOST, 18015))
            revision_rows = conn.execute("SELECT version_num FROM alembic_version").fetchall()
            if len(revision_rows) != 1:
                raise RuntimeError('Expected exactly one verified previous QA revision')
            current = revision_rows[0][0]
            if REVISION != '0031_social_catalog_metadata':
                raise RuntimeError('Unexpected QA migration target')
            expected_revisions = {
                '0021_game_account_listings', '0023_affiliate_sources', '0024_order_coupon_receipts',
                '0025_affiliate_interests', '0026_control_center', '0027_studio_locales', '0028_source_registry',
                '0029_security_audit', '0030_notif_support_pref',
            }
            if current not in expected_revisions:
                print(json.dumps({'current_qa_revision': current}), flush=True)
                raise RuntimeError(f'Unexpected current QA revision: {current}')
            clients = conn.execute("""SELECT usename,state,count(*) FROM pg_stat_activity
                WHERE datname=current_database() AND pid<>pg_backend_pid() AND backend_type='client backend'
                GROUP BY usename,state ORDER BY usename,state""").fetchall()
            if clients:
                print(json.dumps({'qa_client_connections': clients}), flush=True)
                raise RuntimeError('QA clients still active')
            if (conn.execute('SELECT count(*) FROM financial_differences').fetchone()[0]
                    or conn.execute('SELECT count(*) FROM sqlite_imports').fetchone()[0] != 1):
                raise RuntimeError('QA reconciliation failed')
            if __package__:
                from .qa_backup_paths import backup_directory
            else:
                from qa_backup_paths import backup_directory
            directory = backup_directory()
            folder = directory / ('qa-18015-' + datetime.now(UTC).strftime('%Y%m%dT%H%M%SZ-')
                                  + uuid.uuid4().hex[:8])
            folder.mkdir(parents=True, exist_ok=False)
            target = folder / 'rehearsal.dump'
            checked([BIN / 'pg_dump.exe', '--no-password', '--host', HOST, '--port', str(PORT), '--username',
                     'socialone_migrator', '--format=custom', '--file', target, DB],
                    env={**clean, 'PGPASSWORD': password}, timeout=150)
            inventory = checked([BIN / 'pg_restore.exe', '--list', target], env=clean, timeout=30)
            if not all(b'TABLE DATA public ' + t + b' ' in inventory for t in (b'users', b'ledger', b'coupons')):
                raise RuntimeError('Incomplete QA backup')
            print(json.dumps({'verified_dump': folder.name, 'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
                              'database': DB, 'before': current}), flush=True)
            apply_schema_upgrade(REVISION)
            apply_app_role_grants()
            if conn.execute('SELECT count(*) FROM financial_differences').fetchone()[0]:
                raise RuntimeError('QA post-upgrade reconciliation failed')
    if action in ('provision', 'initialize'):
        with admin('postgres', password) as conn:
            if conn.execute('SELECT 1 FROM pg_database WHERE datname=%s', (DB,)).fetchone():
                raise RuntimeError('Refusing existing QA database')
            if hashlib.sha256(BASELINE.read_bytes()).hexdigest() != DIGEST:
                raise RuntimeError('Unexpected baseline')
            conn.execute('CREATE DATABASE socialone_r2_rehearsal')
        with admin(DB, password) as conn:
            if conn.execute("SELECT count(*) FROM pg_tables WHERE schemaname='public'").fetchone()[0]:
                raise RuntimeError('Refusing populated database')
        upgrade = [sys.executable, '-B', '-m', 'alembic', '-c', 'backend/alembic.ini', 'upgrade']
        print('Migrating empty schema', flush=True)
        checked([*upgrade, '0001_sqlite7'])
        imported = json.loads(checked([sys.executable, '-B', 'database/scripts/import_sqlite.py',
                                       BASELINE, '--sha256', DIGEST]))
        if imported['wallet_differences'] != 0 or imported['snapshot_sha256'] != DIGEST:
            raise RuntimeError('Unexpected baseline reconciliation')
        print('Imported verified baseline, wallet differences 0', flush=True)
        checked([*upgrade, 'head'])
        checked([sys.executable, '-B', 'database/scripts/grant_app_role.py'])
    with admin(DB, password) as conn:
        if conn.execute('SELECT version_num FROM alembic_version').fetchall() != [(REVISION,)]:
            raise RuntimeError('Unexpected revision')
        audit_rights = conn.execute("""SELECT
            has_table_privilege('socialone_app','security_login_events','SELECT'),
            has_table_privilege('socialone_app','security_login_events','INSERT'),
            has_table_privilege('socialone_app','security_login_events','UPDATE'),
            has_table_privilege('socialone_app','security_login_events','DELETE'),
            has_table_privilege('socialone_app','security_login_events','TRUNCATE')""").fetchone()
        if audit_rights != (True, True, False, False, False):
            raise RuntimeError('Unexpected security audit privileges')
        print(json.dumps({'database': DB, 'port': PORT, 'native_cluster_verified': True, 'revision': REVISION}))
    if action == 'stop':
        with socket.socket() as sock:
            sock.bind((HOST, 18015))
        checked([BIN / 'pg_ctl.exe', '-D', DATA, '-m', 'smart', '-w', '-t', '20', 'stop'], env=clean)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['provision', 'initialize', 'upgrade', 'snapshot', 'start', 'verify', 'stop'])
    try:
        run(parser.parse_args().action)
    except Exception as error:
        import traceback
        sites = [str(f.lineno) for f in traceback.extract_tb(error.__traceback__) if f.filename == __file__]
        print('QA operation stopped: ' + type(error).__name__ + ' at ' + '/'.join(sites), file=sys.stderr)
        raise SystemExit(1) from error
