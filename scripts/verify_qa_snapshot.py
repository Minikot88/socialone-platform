"""Rehearse a native QA custom-format snapshot on disposable, offline PostgreSQL."""
import argparse
import hashlib
import json
import os
import re
import subprocess
from pathlib import Path
from time import monotonic

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / 'reports/private'
IMAGE = 'sha256:1eff563f6c868b9b433566e9f3cf6e5c79fbd3b95bf70ec7277d376cdbfc50d7'
LOCAL = 'npipe:////./pipe/dockerDesktopLinuxEngine'
PRE_UPGRADE = '0024_order_coupon_receipts'
POST_UPGRADE = '0025_affiliate_interests'
CONTROL_CENTER = '0026_control_center'
STUDIO_LOCALES = '0027_studio_locales'
SOURCE_REGISTRY = '0028_source_registry'
# No host mounts, Docker socket, published ports, TCP listener or credential transfer.
# The server, dump and temporary log all reside in the container's memory filesystems.
RESTORE = r"""
set -eu
export PGHOST=/var/run/postgresql PGUSER=socialone_migrator PGDATA=/var/lib/postgresql/data
cat > /tmp/qa.dump
initdb --no-locale -E UTF8 -U "$PGUSER" --auth-local=trust --auth-host=reject >/dev/null
pg_ctl -w -D "$PGDATA" -l /tmp/postgres.log -o "-h '' -k $PGHOST" start >/dev/null
trap 'pg_ctl -D "$PGDATA" -m fast stop >/dev/null' EXIT
psql -qX -v ON_ERROR_STOP=1 -d postgres -c 'CREATE ROLE socialone_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE'
createdb socialone_r2_rehearsal
export PGDATABASE=socialone_r2_rehearsal
pg_restore --exit-on-error --single-transaction --dbname="$PGDATABASE" /tmp/qa.dump
psql -qtAX -v ON_ERROR_STOP=1 <<'VERIFY'
SELECT json_build_object(
    'database', current_database(),
    'revision', (SELECT version_num FROM alembic_version),
    'tcp_disabled', current_setting('listen_addresses')='',
    'tables', (SELECT count(*) FROM pg_tables WHERE schemaname='public'),
    'unvalidated_constraints', (SELECT count(*) FROM pg_constraint WHERE connamespace='public'::regnamespace AND NOT convalidated),
    'invalid_indexes', (SELECT count(*) FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid
                        WHERE c.relnamespace='public'::regnamespace AND NOT i.indisvalid),
    'imports', (SELECT count(*) FROM sqlite_imports),
    'ledger_rows', (SELECT count(*) FROM ledger),
    'mismatches', (SELECT count(*) FROM users u WHERE balance<>coalesce(
                    (SELECT sum(amount) FROM ledger l WHERE l.user_id=u.id),0)),
    'differences', (SELECT count(*) FROM financial_differences),
    'app_read_ledger', has_table_privilege('socialone_app','ledger','SELECT'),
    'app_edit_ledger', has_table_privilege('socialone_app','ledger','UPDATE,DELETE'),
    'app_edit_revision', has_table_privilege('socialone_app','alembic_version','UPDATE,DELETE,INSERT'),
    'receipt_column', EXISTS(SELECT 1 FROM information_schema.columns
                       WHERE table_schema='public' AND table_name='orders' AND column_name='coupon_recorded')
);
VERIFY
"""
VERIFY_INTERESTS = r"""
psql -qtAX -v ON_ERROR_STOP=1 <<'VERIFY'
SELECT json_build_object(
    'interest_rows', (SELECT count(*) FROM affiliate_interests),
    'interest_constraints', (
        SELECT string_agg(contype::text, '' ORDER BY contype) = 'cffp'
        FROM pg_constraint WHERE conrelid='public.affiliate_interests'::regclass AND convalidated
    ),
    'interest_indexes', (
        SELECT count(*) = 2 FROM pg_index
        WHERE indrelid='public.affiliate_interests'::regclass AND indisvalid
          AND indexrelid IN ('public.affiliate_recent_by_user'::regclass, 'public.affiliate_subscribed'::regclass)
    ),
    'price_review_constraint', EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid='public.affiliate_offer_reviews'::regclass
          AND conname='affiliate_review_prices' AND contype='c' AND convalidated
    ),
    'review_alert_index', EXISTS (
        SELECT 1 FROM pg_index WHERE indrelid='public.market_outbox'::regclass
          AND indexrelid='public.affiliate_alert_per_review'::regclass AND indisunique AND indisvalid
    ),
    'app_edit_interests', (
        SELECT bool_and(has_table_privilege('socialone_app','public.affiliate_interests',p.privilege))
        FROM (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) AS p(privilege)
    ),
    'app_edit_journal', has_table_privilege('socialone_app','public.financial_journal','INSERT,UPDATE,DELETE')
);
VERIFY
"""


def run(args, data=None):
    result = subprocess.run(args, input=data, capture_output=True, timeout=180, check=False)
    if result.returncode:
        # Only a phase identifier. SQL and dump diagnostics can contain row values.
        raise RuntimeError('Local verification failed at ' + Path(args[0]).name + ' ' + args[1])
    return result.stdout


def verify(receipt: Path) -> dict:
    if (receipt.resolve() != receipt.absolute() or not receipt.is_relative_to(REPORTS)
            or receipt.suffix != '.log'):
        raise ValueError('Use an original QA backup receipt')
    proof = json.loads(receipt.read_text(encoding='utf-8-sig').splitlines()[0])
    folder = proof['verified_dump']
    if (proof['database'] != 'socialone_r2_rehearsal'
            or not re.fullmatch(r'qa-18015-\d{8}T\d{6}Z-[a-f0-9]{8}', folder)):
        raise ValueError('Unexpected backup identity')
    post_upgrade = proof.get('revision') in (POST_UPGRADE, CONTROL_CENTER, STUDIO_LOCALES, SOURCE_REGISTRY) and 'before' not in proof
    if post_upgrade:
        if (proof.get('port') != 55433 or not proof.get('snapshot_utc')
                or any(type(proof.get(k)) is not int or proof[k] < 0
                       for k in ('tables', 'ledger_rows', 'interest_rows'))):
            raise ValueError('Incomplete post-upgrade receipt')
        revision = proof['revision']
    elif proof.get('before') in (PRE_UPGRADE, POST_UPGRADE, CONTROL_CENTER, STUDIO_LOCALES) and 'revision' not in proof:
        revision = proof['before']
    else:
        raise ValueError('Unsupported QA backup revision')
    if __package__:
        from .qa_backup_paths import backup_directory
    else:
        from qa_backup_paths import backup_directory
    root = backup_directory()
    archive = root / folder / 'rehearsal.dump'
    if archive.resolve(strict=True) != archive.absolute():
        raise ValueError('Redirected archive')
    data = archive.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if digest != proof['sha256'] or not data.startswith(b'PGDMP'):
        raise ValueError('Backup digest or format mismatch')
    tool = ROOT / '.local-tools/v4-postgres/pgsql/bin/pg_restore.exe'
    toc = run([str(tool), '--list'], data)
    tables = len(re.findall(rb' TABLE DATA public ', toc))
    if (not re.search(rb'; +dbname: socialone_r2_rehearsal\r?\n', toc) or not tables
            or post_upgrade and (tables != proof['tables'] or b'TABLE DATA public affiliate_interests ' not in toc)):
        raise ValueError('Wrong database in archive')
    if any(os.environ.get(k) for k in ('DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_TLS_VERIFY')):
        raise ValueError('Refuse Docker overrides')
    host = run(['docker', 'context', 'inspect', '--format', '{{.Endpoints.docker.Host}}']).decode().strip()
    if host != LOCAL:
        raise ValueError('Local Windows Docker Desktop required')
    started = monotonic()
    output = run(['docker', 'run', '--rm', '--pull=never', '--network=none', '--read-only', '--cap-drop=ALL',
                  '--security-opt=no-new-privileges', '--user=postgres', '--memory=1g', '--pids-limit=120',
                  '--tmpfs', '/var/lib/postgresql/data:rw,uid=999,gid=999,mode=0700,size=640m',
                  '--tmpfs', '/var/run/postgresql:rw,uid=999,gid=999,mode=0700,size=4m',
                  '--tmpfs', '/tmp:rw,uid=999,gid=999,mode=0700,size=96m',
                  '--entrypoint', '/bin/sh', '-i', IMAGE, '-ec',
                  RESTORE + VERIFY_INTERESTS if post_upgrade else RESTORE], data)
    results = output.splitlines()
    summary = json.loads(results[0])
    expected = {'database': proof['database'], 'revision': revision, 'tcp_disabled': True,
                    'tables': tables, 'unvalidated_constraints': 0, 'invalid_indexes': 0, 'imports': 1,
                    'mismatches': 0, 'differences': 0, 'app_read_ledger': True, 'app_edit_ledger': False,
                    'app_edit_revision': False, 'receipt_column': True}
    if post_upgrade:
        summary.update(json.loads(results[1]))
        expected.update(ledger_rows=proof['ledger_rows'], interest_rows=proof['interest_rows'],
                        interest_constraints=True, interest_indexes=True, price_review_constraint=True,
                        review_alert_index=True, app_edit_interests=True, app_edit_journal=False)
    if any(summary.get(k) != v for k, v in expected.items()) or summary.get('ledger_rows', 0) <= 0:
        raise ValueError('Rehearsal reconciliation or permissions failed')
    result = {'restore': summary, 'sha256': digest, 'seconds': round(monotonic()-started, 2),
              'image': IMAGE, 'network': 'none', 'scope': 'QA database snapshot only'}
    if post_upgrade:
        result['snapshot_utc'] = proof['snapshot_utc']
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('receipt', type=Path)
    options = parser.parse_args()
    print(json.dumps(verify(options.receipt.absolute())))
