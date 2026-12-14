"""Exercise QA snapshot and restore gates with synthetic bytes and mocked I/O."""

import hashlib
import json
from datetime import UTC, datetime
from unittest.mock import MagicMock, Mock

import pytest
from app.database.connection import REVISION as SNAPSHOT_REVISION

from scripts import native_rehearsal as qa
from scripts import verify_qa_snapshot as restore

ARCHIVE = b'PGDMP synthetic'
CATALOG = (b';     dbname: socialone_r2_rehearsal\n'
           b'1; 0 1 TABLE DATA public users synthetic\n'
           b'2; 0 2 TABLE DATA public ledger synthetic\n'
           b'3; 0 3 TABLE DATA public coupons synthetic\n'
           b'4; 0 4 TABLE DATA public affiliate_interests synthetic\n')
FOLDER = 'qa-18015-20261212T094627Z-84a38da6'
CAPTURED = datetime(2026, 12, 12, 9, 46, 27, tzinfo=UTC)


@pytest.fixture
def private_backups(tmp_path, monkeypatch):
    profile = tmp_path / 'profile'
    directory = profile / 'AppData/Local/SocialOne/private-backups'
    directory.mkdir(parents=True)
    monkeypatch.setenv('USERPROFILE', str(profile))
    monkeypatch.setenv('LOCALAPPDATA', str(profile / 'AppData/Local'))
    return directory


def test_snapshot_writes_a_new_archive_from_a_single_read_only_snapshot(monkeypatch, private_backups):
    retained = private_backups / FOLDER
    retained.mkdir()
    old_archive = retained / 'rehearsal.dump'
    old_archive.write_bytes(b'earlier synthetic archive')
    admin = MagicMock()
    conn = admin.return_value.__enter__.return_value
    conn.execute.side_effect = [None, Mock(fetchall=Mock(return_value=[(SNAPSHOT_REVISION,)])),
                                Mock(fetchone=Mock(return_value=('SNAPSHOT-ID', CAPTURED, 1, 0, 0, 4, 8, 0)))]
    monkeypatch.setattr(qa, 'admin', admin)
    checked = Mock(side_effect=[ARCHIVE, CATALOG])
    monkeypatch.setattr(qa, 'checked', checked)

    receipt = qa.snapshot('synthetic-only', SNAPSHOT_REVISION)

    statements = [call.args[0] for call in conn.execute.call_args_list]
    assert statements[0] == 'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY'
    assert statements[1].startswith('SELECT version_num')
    assert 'pg_export_snapshot()' in statements[2]
    dump, catalog = checked.call_args_list
    assert dump.args[0][-7:] == [
        '--username', 'socialone_migrator', '--format=custom', '--snapshot', 'SNAPSHOT-ID', '--lock-wait-timeout=5s', qa.DB,
    ]
    assert dump.kwargs['env']['PGPASSWORD'] == 'synthetic-only'
    assert catalog.args[0] == [qa.BIN / 'pg_restore.exe', '--list']
    assert catalog.kwargs['input'] == ARCHIVE
    assert 'PGPASSWORD' not in catalog.kwargs['env']
    assert receipt['verified_dump'] != FOLDER
    assert (private_backups / receipt['verified_dump'] / 'rehearsal.dump').read_bytes() == ARCHIVE
    assert old_archive.read_bytes() == b'earlier synthetic archive'
    assert receipt == {
        'verified_dump': receipt['verified_dump'], 'sha256': hashlib.sha256(ARCHIVE).hexdigest(),
        'database': qa.DB, 'revision': SNAPSHOT_REVISION, 'port': qa.PORT,
        'snapshot_utc': CAPTURED.isoformat(), 'tables': 4, 'ledger_rows': 8, 'interest_rows': 0,
    }


@pytest.mark.parametrize(('revision', 'differences', 'catalog', 'error'), [
    (restore.PRE_UPGRADE, 0, CATALOG, 'Unexpected QA snapshot revision'),
    (SNAPSHOT_REVISION, 1, CATALOG, 'QA snapshot reconciliation failed'),
    (SNAPSHOT_REVISION, 0, CATALOG.replace(b'affiliate_interests', b'unsupported'), 'Incomplete QA snapshot'),
])
def test_invalid_source_never_creates_a_backup(monkeypatch, private_backups, revision, differences, catalog, error):
    admin = MagicMock()
    conn = admin.return_value.__enter__.return_value
    conn.execute.side_effect = [None, Mock(fetchall=Mock(return_value=[(revision,)])),
                                Mock(fetchone=Mock(return_value=('ID', CAPTURED, 1, differences, 0, 4, 8, 0)))]
    monkeypatch.setattr(qa, 'admin', admin)
    checked = Mock(side_effect=[ARCHIVE, catalog])
    monkeypatch.setattr(qa, 'checked', checked)

    with pytest.raises(RuntimeError, match=error):
        qa.snapshot('synthetic-only', SNAPSHOT_REVISION)

    assert not list(private_backups.iterdir())
    assert checked.call_count == (2 if revision == SNAPSHOT_REVISION and differences == 0 else 0)


@pytest.mark.parametrize('local_suffix,accepted', [
    ('AppData/Local', True),
    ('AppData/Local/Packages/OpenAI.Codex_2p2nqsd0c76g0/LocalCache/Local', True),
    ('outside-profile', False),
])
def test_backup_directory_is_bound_to_the_profile(monkeypatch, private_backups, local_suffix, accepted):
    from scripts.qa_backup_paths import backup_directory

    profile = private_backups.parents[3]
    local = profile / local_suffix
    local.mkdir(parents=True, exist_ok=True)
    monkeypatch.setenv('LOCALAPPDATA', str(local))
    if accepted:
        assert backup_directory() == private_backups
    else:
        with pytest.raises(ValueError, match='Unexpected local application data directory'):
            backup_directory()


def test_redirected_backup_root_is_rejected_before_source_io(monkeypatch, private_backups):
    from scripts import qa_backup_paths

    admin = Mock()
    monkeypatch.setattr(qa, 'admin', admin)
    monkeypatch.setattr(qa_backup_paths, 'backup_directory', Mock(side_effect=ValueError('redirected path')))

    with pytest.raises(RuntimeError, match='Unexpected QA backup directory'):
        qa.snapshot('synthetic-only', SNAPSHOT_REVISION)

    admin.assert_not_called()


@pytest.fixture
def verification(private_backups, monkeypatch):
    backup = private_backups / FOLDER
    backup.mkdir()
    (backup / 'rehearsal.dump').write_bytes(ARCHIVE)
    reports = private_backups.parent / 'reports'
    reports.mkdir()
    monkeypatch.setattr(restore, 'REPORTS', reports)
    for name in ('DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_TLS_VERIFY'):
        monkeypatch.delenv(name, raising=False)
    return reports / 'snapshot.log'


@pytest.mark.parametrize(('revision', 'interest_rows', 'expected_error'), [
    (restore.PRE_UPGRADE, 0, False),
    (restore.POST_UPGRADE, 6, False),
    (restore.POST_UPGRADE, 7, True),
])
def test_restore_separates_receipt_versions_and_requires_0025_counts(
        monkeypatch, verification, revision, interest_rows, expected_error):
    proof = {'verified_dump': FOLDER, 'sha256': hashlib.sha256(ARCHIVE).hexdigest(), 'database': qa.DB}
    post_upgrade = revision == restore.POST_UPGRADE
    toc = CATALOG if post_upgrade else b'\n'.join(CATALOG.splitlines()[:-1]) + b'\n'
    tables = 4 if post_upgrade else 3
    summary = {'database': qa.DB, 'revision': revision, 'tcp_disabled': True, 'tables': tables,
               'unvalidated_constraints': 0, 'invalid_indexes': 0, 'imports': 1, 'ledger_rows': 8,
               'mismatches': 0, 'differences': 0, 'app_read_ledger': True, 'app_edit_ledger': False,
               'app_edit_revision': False, 'receipt_column': True}
    rows = [summary]
    if post_upgrade:
        proof.update(revision=revision, port=qa.PORT, snapshot_utc=CAPTURED.isoformat(), tables=tables,
                     ledger_rows=8, interest_rows=6)
        rows.append({'interest_rows': interest_rows, 'interest_constraints': True, 'interest_indexes': True,
                     'price_review_constraint': True, 'review_alert_index': True, 'app_edit_interests': True,
                     'app_edit_journal': False})
    else:
        proof['before'] = revision
    verification.write_text(json.dumps(proof), encoding='utf-8')
    run = Mock(side_effect=[toc, restore.LOCAL.encode(), '\n'.join(map(json.dumps, rows)).encode()])
    monkeypatch.setattr(restore, 'run', run)

    if expected_error:
        with pytest.raises(ValueError, match='Rehearsal reconciliation or permissions failed'):
            restore.verify(verification)
    else:
        result = restore.verify(verification)
        assert result['restore']['revision'] == revision
        assert ('interest_rows' in result['restore']) == post_upgrade
        assert ('snapshot_utc' in result) == post_upgrade

    command, archive = run.call_args.args
    assert archive == ARCHIVE
    assert '--network=none' in command
    assert '--user=postgres' in command
    assert '--pull=never' in command
    assert "-h '' -k $PGHOST" in command[-1]
    assert ('app_edit_interests' in command[-1]) == post_upgrade
