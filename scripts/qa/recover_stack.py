"""Rehearse a schema and application rollback on disposable copies of QA 0027.

No external targets, shared database connections, host mounts, API credentials,
published ports or configurable images. Binary snapshots stay in memory.
"""
import hashlib
import json
import os
import re
import secrets
import subprocess
import sys
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE.parent))
from qa_backup_paths import backup_directory  # noqa: E402

LOCAL = 'npipe:////./pipe/dockerDesktopLinuxEngine'
SOURCE = ROOT / 'reports/private/statement-1212'
RECEIPT = 'ea46c30e9f32a013e4bfc215e2cb4bd83ab600d0392c62d610f07d92464ed177'
CANDIDATE = '972fd86d18acf1c74b3c3464217452c47f7c19b7ffd754b6e5e260bfe694b085'
ROLLBACK = '8e1c98045f586f69e880c3f12a463f53d6a41b60c9592586a9ffe927217c2973'
DB = 'socialone_r2_rehearsal'
PG = 'sha256:1eff563f6c868b9b433566e9f3cf6e5c79fbd3b95bf70ec7277d376cdbfc50d7'
REDIS = 'sha256:a786ca7e4e23d74e01a898b52146ae125a2471d6baa9bfadba4e42d7e2bcf713'
LABEL = 'socialone.recovery'
GATEWAY = 'com.docker.network.bridge.gateway_mode_ipv4'
IDENTIFIER = re.compile('[0-9a-f]{64}')
ENV = (
    'SOCIALONE_RECOVERY_PROBE=isolated-0027', 'SOCIALONE_HTTP_PORT=18015',
    'SOCIALONE_REHEARSAL=1', 'SOCIALONE_FIXTURES=1', 'SOCIALONE_DEMO=1',
    'SOCIALONE_REDIS_URL=redis://127.0.0.1:6379/0', 'SOCIAL_API_ENABLED=0',
    'SOCIALONE_24TERM_ENABLED=0', 'SOCIALONE_24TERM_LIVE_ORDER_ENABLED=0',
    'SOCIALONE_24TERM_STATUS_POLL_ENABLED=0', 'PYTHONDONTWRITEBYTECODE=1',
)
PG_BOOT = """
initdb --no-locale -E UTF8 -U "$PGUSER" --auth-local=trust --auth-host=reject >/dev/null
printf '%s\\n' 'local all socialone_migrator trust' \
    'host socialone_r2_rehearsal socialone_app 127.0.0.1/32 scram-sha-256' > "$PGDATA/pg_hba.conf"
exec postgres -D "$PGDATA" -h 127.0.0.1 -p 55433 -k "$PGHOST"
"""
WAIT = 'until test -f /tmp/ready; do sleep 0.1; done; '
EXPORT = 'export SOCIALONE_DATABASE_URL="$(cat /tmp/dsn)"; '
PSQL = ('psql', '-qXAt', '-v', 'ON_ERROR_STOP=1', '-d')
CHECKS = {
    'database': DB, 'revision': '0027_studio_locales', 'tables': 105, 'imports': 1,
    'interest_rows': 500,
    **dict.fromkeys(('differences', 'mismatches', 'unvalidated_constraints', 'invalid_indexes',
                     'invalid_primary_keys', 'invalid_foreign_keys', 'missing_primary_keys', 'missing_foreign_keys',
                     'app_privilege_issues', 'website_issues', 'studio_translation_issues', 'studio_revision_issues'), 0),
    **dict.fromkeys(('pk_valid', 'fk_valid', 'app_role_safe', 'app_read_ledger', 'app_edit_interests',
                     'receipt_column', 'interest_constraints', 'interest_indexes', 'price_review_constraint',
                     'review_alert_index', 'studio_translation_constraint'), True),
    **dict.fromkeys(('app_edit_ledger', 'app_edit_revision', 'app_edit_journal'), False),
}


class Refused(Exception):
    """Only constant stage labels and public metadata may cross this boundary."""


def check(condition, stage):
    if not condition:
        raise Refused(stage)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def now():
    return datetime.now(timezone.utc).isoformat()


def elapsed(start):
    return round(time.monotonic() - start, 3)


def verified_inputs():
    receipt = (SOURCE / 'snapshot27.log').read_bytes()
    candidate = (SOURCE / 'candidate4.json').read_bytes()
    check(sha(receipt) == RECEIPT and sha(candidate) == CANDIDATE, 'receipt_hash')
    info, package = json.loads(receipt), json.loads(candidate)
    earlier = SOURCE.parent / 'buyer-1212'
    rollback = (earlier / 'candidate7.json').read_bytes()
    check(sha(rollback) == ROLLBACK, 'rollback_hash')
    previous = json.loads(rollback)
    check(previous['database_revision'] == package['database_revision'] == CHECKS['revision'], 'image_schema')
    for path, fingerprint in {**package['inputs'], **previous['inputs']}.items():
        check(sha((ROOT / path).read_bytes()) == fingerprint, 'archive_hash')
    check(info['port'] == 55433 and info['database'] == DB and info['revision'] == CHECKS['revision']
          and re.fullmatch(r'qa-18015-\d{8}T\d{6}Z-[a-f0-9]{8}', info['verified_dump']), 'qa_identity')
    archive = backup_directory() / info['verified_dump'] / 'rehearsal.dump'
    check(archive.resolve(strict=True) == archive.absolute() and not archive.parent.is_junction()
          and not archive.parent.is_symlink() and not archive.is_symlink(), 'backup_path')
    data = archive.read_bytes()
    check(data.startswith(b'PGDMP') and sha(data) == info['sha256'], 'qa_dump')
    return ({**package['images'], 'postgres': PG, 'redis': REDIS},
            {**previous['images'], 'postgres': PG, 'redis': REDIS}, data)


def docker(*args, data=None, timeout=90, optional=False):
    result = subprocess.run(['docker', '--host', LOCAL, *args], input=data or b'', capture_output=True, timeout=timeout)
    if result.returncode and not optional:
        # Do not include commands, arbitrary CLI output, SQL or exception arguments.
        causes = (b'permission denied', b'no such image', b'no such container', b'read-only file system',
                  b'invalid mount', b'connection refused', b'could not execute query', b'out of memory',
                  b'not running', b'invalid argument', b'not found', b'conflicting options')
        reason = next((s.decode() for s in causes if s in result.stderr.lower()), 'nonzero_exit')
        raise Refused(f'{args[0]}_{reason}')
    return result.stdout if not result.returncode else None


def owned(item, identity, name, tag, network=False):
    labels = (item if network else item['Config'])['Labels']
    check(IDENTIFIER.fullmatch(identity) and identity == item['Id'] and labels.get(LABEL) == tag
          and item['Name'] == (name if network else '/' + name), 'ownership_mismatch')


def isolated(spec, image, mode):
    cfg = spec['HostConfig']
    check(spec['Image'] == image and cfg['NetworkMode'] == mode and not cfg['PortBindings']
          and not cfg['PublishAllPorts'] and not cfg['Binds'] and not cfg['Privileged']
          and not cfg['CapAdd'] and 'ALL' in cfg['CapDrop'] and cfg['ReadonlyRootfs']
          and all(m['Type'] == 'tmpfs' for m in spec['Mounts']), 'unsafe_container')


def validate_state(row):
    for key, value in CHECKS.items():
        check(type(row.get(key)) is type(value) and row[key] == value, 'invariant_' + key)
    check(len(row['digests']) == 5 and all(IDENTIFIER.fullmatch(v) for v in row['digests'].values()),
          'digest_set')


class Cluster:
    def __init__(self, images, phase, summary):
        self.images = images
        self.info = summary
        self.tag = uuid4().hex
        self.name = f'socialone-recovery-{self.tag}-{phase}'
        self.net = None
        self.ids = {}
        self.password = secrets.token_hex(32)
        self.stage = 'network'

    def open(self):
        self.net = docker('network', 'create', '--internal', '--driver=bridge', '--opt', GATEWAY + '=isolated',
                          '--label', LABEL + '=' + self.tag, self.name).decode().strip()
        network = self.network()
        check(network['Internal'] and not network['Containers'] and network['Driver'] == 'bridge'
              and network['Options'][GATEWAY] == 'isolated' and not network['EnableIPv6'], 'network_isolation')
        self.info.update(internal=True, ipv4_gateway='isolated', network_id=self.net, published_ports=0,
                         host_mounts=0, containers={})

    def network(self):
        check(self.net and IDENTIFIER.fullmatch(self.net), 'network_id')
        spec, = json.loads(docker('network', 'inspect', self.net))
        owned(spec, self.net, self.name, self.tag, True)
        return spec

    def inspect(self, role):
        identity = self.ids[role]
        check(IDENTIFIER.fullmatch(identity), 'container_id')
        spec, = json.loads(docker('container', 'inspect', identity))
        owned(spec, identity, self.name + '-' + role, self.tag)
        return spec

    def start(self, role, *, image=None, shared=False, alias=None, options=(), env=(), shell=None):
        self.stage = 'start_' + role
        image_id = self.images[image or role]
        mode = 'container:' + self.ids['postgres'] if shared else self.name
        args = ['container', 'create', '--name', self.name + '-' + role, '--label', LABEL + '=' + self.tag,
                '--network', mode, '--pull=never', '--read-only', '--cap-drop=ALL', '--security-opt=no-new-privileges',
                '--log-driver=none', '--pids-limit=120', '--memory=1g', '--tmpfs',
                '/tmp:rw,nosuid,nodev,size=96m,mode=1777', *options]
        if not shared:
            args.extend(['--network-alias', alias or role])
        for pair in env:
            args.extend(['--env', pair])
        if shell:
            args.extend(['--entrypoint', '/bin/sh'])
        args.append(image_id)
        if shell:
            args.extend(['-ec', shell])
        identity = self.ids[role] = docker(*args).decode().strip()
        isolated(self.inspect(role), image_id, mode)
        docker('container', 'start', identity)
        spec = self.inspect(role)
        isolated(spec, image_id, mode)
        check(spec['State']['Running'], 'early_exit_' + role)
        self.info['containers'][role] = identity

    def execute(self, role, *args, data=None, optional=False):
        return docker('exec', '-i', self.ids[role], *args, data=data, optional=optional)

    def wait(self, role, *args, expected=None):
        self.stage = 'wait_' + role
        end = time.monotonic() + 32
        while time.monotonic() < end:
            output = self.execute(role, *args, optional=True)
            if output is not None and (expected is None or output.strip() == expected):
                return
            check(self.inspect(role)['State']['Running'], 'stopped_' + role)
            time.sleep(0.45)
        raise Refused('timeout_' + role)

    def sql(self, statement, database=DB):
        return self.execute('postgres', *PSQL, database, data=statement).strip()

    def state(self, cutoff=None):
        self.stage = 'invariants'
        prefix = b''
        if cutoff is not None:
            check(type(cutoff) is int and cutoff > 0, 'invalid_user_cutoff')
            prefix = f"SET socialone.recovery_max_user = '{cutoff}';\n".encode()
        row = json.loads(self.sql(prefix + (HERE / 'recovery_invariants.sql').read_bytes()))
        validate_state(row)
        return row

    def database(self, data):
        self.start('postgres', alias='backend', shell=PG_BOOT,
                   env=('PGHOST=/var/run/postgresql', 'PGPORT=55433', 'PGUSER=socialone_migrator',
                        'PGDATA=/var/lib/postgresql/data'),
                   options=('--user=postgres', '--tmpfs', '/var/lib/postgresql/data:rw,uid=999,gid=999,mode=0700,size=640m',
                            '--tmpfs', '/var/run/postgresql:rw,uid=999,gid=999,mode=0700,size=4m'))
        self.wait('postgres', 'pg_isready', '-d', 'postgres')
        self.stage = 'restore_postgres'
        self.sql(("SET password_encryption='scram-sha-256';\n"
                  f"CREATE ROLE socialone_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD '{self.password}';\n"
                  f"CREATE DATABASE {DB};").encode(), 'postgres')
        self.execute('postgres', 'pg_restore', '--exit-on-error', '--single-transaction', '--dbname=' + DB, data=data)
        check(self.sql(b"SHOW listen_addresses;") == b'127.0.0.1', 'database_listen')
        self.info['postgres_sha256'] = sha(data)
        self.info['state'] = self.state()

    def redis(self, rdb):
        self.start('redis', shared=True, options=('--user=redis', '--tmpfs', '/data:rw,uid=999,gid=1000,mode=0700,size=96m'),
                   shell=WAIT + 'exec redis-server --bind 127.0.0.1 --save "" --appendonly no --dir /data --dbfilename dump.rdb')
        if rdb is not None:
            check(rdb.startswith(b'REDIS'), 'redis_format')
            self.execute('redis', 'sh', '-ec', 'umask 077; cat > /data/dump.rdb', data=rdb)
            check(self.execute('redis', 'cat', '/data/dump.rdb') == rdb, 'redis_transfer')
            self.info['redis_sha256'] = sha(rdb)
        self.execute('redis', 'touch', '/tmp/ready')
        self.wait('redis', 'redis-cli', 'ping', expected=b'PONG')
        check(self.execute('redis', 'redis-cli', 'config', 'get', 'bind').splitlines() == [b'bind', b'127.0.0.1'],
              'redis_bind')

    def app(self, role):
        cmd = ('exec python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --no-proxy-headers --no-access-log'
               if role == 'backend' else 'exec python /tmp/recovery_queue.py ' + role)
        self.start(role, image='backend', shared=True, env=ENV, shell=WAIT + EXPORT + cmd)
        files = ['recovery_queue.py']
        if role == 'backend':
            files.extend(['recovery_delta.py', 'recovery_journey.py'])
        for name in files:
            self.execute(role, 'sh', '-ec', 'umask 077; cat > "$1"', '--', '/tmp/' + name, data=(HERE / name).read_bytes())
        dsn = f'postgresql+psycopg://socialone_app:{self.password}@127.0.0.1:55433/{DB}'
        self.execute(role, 'sh', '-ec', 'umask 077; cat > /tmp/dsn; touch /tmp/ready', data=dsn.encode())

    def web(self):
        self.app('backend')
        self.start('renderer', env=('SOCIALONE_SSR_BIND=0.0.0.0', 'SOCIALONE_V4_PORT=18015'))
        self.start('nginx')
        self.wait('backend', 'python', '-c',
                  "import sys; sys.path.insert(0, '/tmp'); from recovery_journey import new_client, require_ready; "
                  "require_ready(new_client())")
        self.info['ready_at'] = now()

    def probe(self, script, mode=None, payload=None):
        self.stage = mode or 'journey'
        args = ['sh', '-ec', EXPORT + 'exec python "$@"', '--', '/tmp/recovery_' + script + '.py']
        if mode:
            args.append(mode)
        raw = self.execute('backend', *args, data=payload)
        result = json.loads(raw)
        check(result['status'] == 'PASS' and result.get('mode') == mode, 'probe_contract')
        return result

    def preference(self, mode, customer):
        email = customer['email']
        check(re.fullmatch('qa-[0-9a-f]{32}@example[.]test', email), 'synthetic_identity')
        result = self.probe('delta', mode, json.dumps(customer).encode())
        expected = (mode != 'retry', mode == 'prepare', int(mode in ('commit', 'replay')))
        check((result['before'], result['after'], result['writes']) == expected, 'preference_readback')
        audits = self.sql(f"""SELECT count(*) FROM audit_log a JOIN users u ON u.id=a.actor_id
            WHERE a.action='notification_preferences' AND u.email='{email}' AND a.subject=u.id::text;""".encode())
        check(audits == (b'0' if mode == 'prepare' else b'1'), 'preference_audit')
        self.info[mode] = dict(result, audit_entries=int(audits))

    def services(self):
        network = self.network()
        check(set(network['Containers']) == {self.ids[k] for k in ('postgres', 'nginx', 'renderer')},
              'unrecognized_network_member')
        for role in self.ids:
            check(self.inspect(role)['State']['Running'], 'service_stopped_' + role)
        self.info['running'] = sorted(self.ids)

    def freeze(self):
        # Stop only the writer created for this exact, disposable drill.
        self.stage = 'freeze'
        self.inspect('backend')
        docker('container', 'stop', '--time', '12', self.ids['backend'])
        check(not self.inspect('backend')['State']['Running'], 'writer_still_active')
        self.sql(b'ALTER ROLE socialone_app NOLOGIN;')
        check(self.sql(b"""SELECT NOT rolcanlogin AND NOT EXISTS (
            SELECT 1 FROM pg_stat_activity WHERE usename='socialone_app'
        ) FROM pg_roles WHERE rolname='socialone_app';""") == b't', 'sessions_not_drained')
        self.info['write_frozen'] = True

    def upgrade(self, sql):
        self.stage = 'offline_migration'
        check(self.info.get('write_frozen') is True, 'writes_not_frozen')
        self.sql(sql)
        upgraded = json.loads(self.sql(b"""SELECT json_build_object(
            'revision', (SELECT version_num FROM alembic_version),
            'tables', (SELECT count(*) FROM pg_tables WHERE schemaname='public'),
            'triggers', (SELECT count(*) FROM pg_trigger WHERE tgname='record_source_change' AND tgenabled='O'),
            'differences', (SELECT count(*) FROM financial_differences));"""))
        check(upgraded == {'revision': '0028_source_registry', 'tables': 108, 'triggers': 10, 'differences': 0},
              'upgrade_verification')
        self.info.update(migration_sql_sha256=sha(sql), upgraded_state=upgraded)

    def cleanup(self):
        removed = []
        for role in reversed(self.ids):
            try:
                self.inspect(role)
                identity = self.ids[role]
                check(docker('container', 'rm', '--force', identity).decode().strip() == identity, 'remove')
                removed.append(role)
            except Exception:
                continue
        self.info['removed'] = removed
        if self.net:
            check(not self.network()['Containers'], 'network_in_use')
            docker('network', 'rm', self.net)
        check(len(removed) == len(self.ids), 'incomplete_cleanup')
        for kind in ('container', 'network'):
            args = ['-a'] if kind == 'container' else []
            check(not docker(kind, 'ls', *args, '-q', '--filter', 'label=' + LABEL + '=' + self.tag).strip(), 'leftovers')
        self.info['cleanup_verified'] = True


@contextmanager
def phase(images, name, report):
    info = report[name] = {}
    cluster = Cluster(images, name, info)
    try:
        cluster.open()
        yield cluster
    finally:
        info['last_stage'] = cluster.stage
        cluster.cleanup()


def rehearse(report):
    check(not any(os.environ.get(key) for key in ('DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_TLS_VERIFY')),
          'docker_overrides')
    from recovery_migration import migration_sql

    images, rollback, initial = verified_inputs()
    sql = migration_sql()
    report.update(rollback_candidate_sha256=ROLLBACK, rollback_images=rollback)
    report.update(images=images, candidate_sha256=CANDIDATE, snapshot_receipt_sha256=RECEIPT, started_utc=now())
    for image in sorted(set(images.values()) | set(rollback.values())):
        check(docker('image', 'inspect', '--format', '{{.Id}}', image).decode().strip() == image, 'pinned_image')
    customer = {'email': f'qa-{uuid4().hex}@example.test', 'name': 'QA Recovery', 'password': secrets.token_urlsafe(32)}
    with phase(images, 'source', report) as source:
        source.database(initial)
        check(source.info['state']['ledger_rows'] == 5563, 'source_ledger')
        source.redis(None)
        source.web()
        source.preference('prepare', customer)
        source.info['seed'] = source.probe('queue', 'seed')
        source.stage = 'capture'
        source.info['cutoff_state'] = source.state()
        source.info['cutoff_utc'] = now()
        cutoff = time.monotonic()
        backup = source.execute('postgres', 'pg_dump', '--format=custom', '--dbname=' + DB)
        check(backup.startswith(b'PGDMP'), 'dump_format')
        check(source.execute('redis', 'redis-cli', 'SAVE').strip() == b'OK', 'redis_save')
        rdb = source.execute('redis', 'cat', '/data/dump.rdb')
        check(rdb.startswith(b'REDIS'), 'redis_backup')
        source.info.update(backup_sha256=sha(backup), redis_sha256=sha(rdb))
        source.preference('commit', customer)
        source.info['acknowledged_utc'] = now()
        report['tracked_write_seconds_after_cutoff'] = elapsed(cutoff)
        source.services()
        report['freeze_utc'] = now()
        freeze = time.monotonic()
        source.freeze()
        source.info['frozen_state'] = source.state()
        check(source.info['frozen_state'] == source.info['cutoff_state'], 'unexpected_business_delta')
        source.upgrade(sql)
        source.stage = 'controlled_outage'
        report['outage_utc'] = now()
        outage = time.monotonic()

    with phase(rollback, 'restored', report) as target:
        target.database(backup)
        check(target.info['state'] == source.info['cutoff_state'], 'snapshot_comparison')
        target.redis(rdb)
        target.web()
        report['api_ready_seconds'] = elapsed(outage)
        target.preference('replay', customer)
        target.preference('retry', customer)
        target.app('worker')
        target.app('beat')
        verification = target.info['queue'] = target.probe('queue', 'verify')
        check(verification['seed_sha256'] == source.info['seed']['seed_sha256']
              and verification['seed_replayed'] == 1 and verification['beat_tasks_completed'] >= 1
              and verification['worker_ping'] and verification['beat_ping'], 'queue_replay')
        target.info['reconciled_state'] = target.state()
        check(target.info['reconciled_state'] == source.info['frozen_state'], 'reconciled_comparison')
        target.info['journey'] = target.probe('journey')
        baseline = target.info['state']
        final = target.info['final_state'] = target.state(baseline['max_user_id'])
        check(final['users'] == baseline['users'] + 2, 'customer_count')
        check(final['financial_before_journey'] == baseline['digests']['financial'], 'wallet_history')
        check(all(v == final['digests'][k] for k, v in baseline['digests'].items() if k != 'financial'),
              'post_journey_history')
        check(final['ledger_rows'] == baseline['ledger_rows'], 'ledger_changed')
        target.services()
        target.stage = 'business_verified'
        report.update(business_verified_utc=now(), recovery_seconds=elapsed(outage), freeze_to_business_seconds=elapsed(freeze),
                      tracked_preference_writes_lost=0, tracked_preference_duplicates=0)


def main():
    report = {'status': 'FAIL', 'scope': 'isolated-0028-to-0027'}
    try:
        check(len(sys.argv) == 1, 'no_arguments_allowed')
        rehearse(report)
        report['status'] = 'PASS'
    except (Exception, KeyboardInterrupt) as error:
        report['error'] = str(error) if isinstance(error, Refused) else type(error).__name__
    report['finished_utc'] = now()
    print(json.dumps(report, sort_keys=True))
    return 0 if report['status'] == 'PASS' else 1


if __name__ == '__main__':
    raise SystemExit(main())
