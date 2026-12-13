from contextlib import closing
import json
import sqlite3

import pytest

import provider_payload
import provider_sync


PRESENT_SERVICE = {'service': '101', 'name': 'Fixture A', 'category': 'Test', 'rate': '1.25'}
ABSENT_SERVICE = {'service': '202', 'name': 'Fixture B', 'category': 'Test', 'rate': '2.345'}
HISTORICAL_OFFER = (202, '2.345', 1000, 300)


def snapshot(services):
    return provider_payload.validate('services', services, 'fixture-secret')


@pytest.fixture
def catalog():
    with closing(sqlite3.connect(':memory:')) as db:
        db.row_factory = sqlite3.Row
        db.executescript('''
            PRAGMA foreign_keys = ON;
            CREATE TABLE users (id INTEGER PRIMARY KEY);
            CREATE TABLE providers (id TEXT PRIMARY KEY);
            CREATE TABLE provider_drafts (
                external_id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
                payload TEXT NOT NULL, imported TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE provider_sync_log (id INTEGER PRIMARY KEY);
            CREATE TABLE services (id INTEGER PRIMARY KEY, external_id TEXT NOT NULL);
            CREATE TABLE social_offer_history (
                service_id INTEGER NOT NULL REFERENCES services(id), provider_rate TEXT NOT NULL,
                rate_unit INTEGER NOT NULL, retail_rate INTEGER NOT NULL
            );
        ''')
        provider_sync.migrate(db)
        provider_sync.sync_catalog(db, snapshot([PRESENT_SERVICE, ABSENT_SERVICE]))
        db.execute("INSERT INTO services(id,external_id) VALUES(202,'202')")
        db.execute('INSERT INTO social_offer_history VALUES(?,?,?,?)', HISTORICAL_OFFER)
        db.execute("UPDATE provider_drafts SET review_status='approved' WHERE external_id='202'")
        db.execute("UPDATE provider_drafts SET review_note='keep note',reviewed_at='2026-01-02T03:04:05Z',imported='2026-01-01T00:00:00Z' WHERE external_id='202'")
        yield db


def assert_absent_service_retained(db, available, review_status):
    draft = db.execute("SELECT * FROM provider_drafts WHERE external_id='202'").fetchone()
    assert draft['available'] == available
    assert draft['review_status'] == review_status
    assert json.loads(draft['payload']) == ABSENT_SERVICE
    assert db.execute('SELECT external_id FROM services WHERE id=202').fetchone()[0] == '202'
    assert tuple(db.execute('SELECT * FROM social_offer_history').fetchone()) == HISTORICAL_OFFER


@pytest.mark.parametrize('incoming', [
    pytest.param(snapshot([PRESENT_SERVICE, {**PRESENT_SERVICE, 'rate': '1.5'}]), id='duplicate'),
    pytest.param(snapshot([PRESENT_SERVICE, None]), id='rejected'),
    pytest.param({**snapshot([PRESENT_SERVICE]), 'truncated': True}, id='truncated'),
    pytest.param(snapshot([]), id='empty'),
])
def test_incomplete_snapshot_does_not_retire_absent_service(catalog, incoming):
    result = provider_sync.sync_catalog(catalog, incoming)

    assert_absent_service_retained(catalog, 1, 'approved')
    assert result['complete'] is False
    assert result['removed'] == 0


def test_complete_snapshot_retires_absent_service_without_erasing_history(catalog):
    result = provider_sync.sync_catalog(catalog, snapshot([PRESENT_SERVICE]))

    assert_absent_service_retained(catalog, 0, 'pending')
    assert result['complete'] is True
    assert result['removed'] == 1


def test_partial_snapshot_changes_nothing_including_rates_approvals_and_timestamps(catalog):
    before_drafts = [tuple(row) for row in catalog.execute(
        'SELECT * FROM provider_drafts ORDER BY external_id')]
    before_services = [tuple(row) for row in catalog.execute('SELECT * FROM services')]
    before_history = [tuple(row) for row in catalog.execute('SELECT * FROM social_offer_history')]
    rate_changes = {'sentinel': {'previous': None, 'current': {'rate': 'unchanged'}}}
    partial = snapshot([
        {**PRESENT_SERVICE, 'rate': '9.99'},
        {'service': '303', 'name': 'New service', 'category': 'Test', 'rate': '4.5'},
        {**ABSENT_SERVICE, 'rate': '7.77'},
        None,
    ])

    result = provider_sync.sync_catalog(catalog, partial, rate_changes=rate_changes)

    assert result['complete'] is False
    assert result['failure_code'] in {'received_mismatch', 'rejected_rows', 'duplicate_rows'}
    assert all(result[key] == 0 for key in ('new', 'changed', 'removed', 'unchanged'))
    assert [tuple(row) for row in catalog.execute(
        'SELECT * FROM provider_drafts ORDER BY external_id')] == before_drafts
    assert [tuple(row) for row in catalog.execute('SELECT * FROM services')] == before_services
    assert [tuple(row) for row in catalog.execute('SELECT * FROM social_offer_history')] == before_history
    assert rate_changes == {'sentinel': {'previous': None, 'current': {'rate': 'unchanged'}}}


@pytest.mark.parametrize('incoming', [
    pytest.param({'services': [{'service': '1'}], 'received': 2, 'truncated': False,
                  'rejected': 0, 'duplicates': 0}, id='received-mismatch'),
    pytest.param({'services': [{'service': '01'}], 'received': 1, 'truncated': False,
                  'rejected': 0, 'duplicates': 0}, id='noncanonical-id'),
    pytest.param({'services': [{'service': '1'}, {'service': '1'}], 'received': 2,
                  'truncated': False, 'rejected': 0, 'duplicates': 0}, id='duplicate-id'),
])
def test_snapshot_preflight_rejects_invalid_completeness_metadata(incoming):
    assert provider_sync.snapshot_completeness(incoming)[0] is False
