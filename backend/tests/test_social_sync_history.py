"""The read-only worker keeps rate provenance in its private sync receipts."""
import json
import sqlite3
from contextlib import closing

import provider_payload
import provider_sync
import pytest

import server
from app.providers import social_sync


def test_sync_receipts_record_rate_deltas_without_guessing_or_leaking(monkeypatch):
    service = {'service': '123', 'name': 'Video editing', 'category': 'YouTube - Editing', 'rate': '1.0123'}
    confirmed = {**service, 'rate': '1.0124', 'currency': 'THB', 'rate_unit': '1000'}
    monkeypatch.setattr(social_sync.socialone, 'provider_allowed', lambda db: True)

    def sync(db, item):
        snapshot = provider_payload.validate('services', [item], 'fixture-key')
        def provider_read(action):
            assert action == 'services'
            return snapshot

        monkeypatch.setattr(social_sync.server, 'provider_read', provider_read)
        return social_sync.sync_social(db, origin='contract_fixture')

    with closing(sqlite3.connect(':memory:')) as db:
        db.row_factory = sqlite3.Row
        db.executescript('''CREATE TABLE users(id INTEGER PRIMARY KEY);
            CREATE TABLE providers(id TEXT PRIMARY KEY);
            CREATE TABLE provider_drafts(external_id TEXT PRIMARY KEY, name TEXT, category TEXT, payload TEXT,
                imported TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
            CREATE TABLE provider_sync_log(id INTEGER PRIMARY KEY, action TEXT, outcome TEXT);''')
        provider_sync.migrate(db)
        provider_sync.store_balance(db, {'currency': 'THB', 'balance': '17.25'})
        db.commit()
        balance = tuple(db.execute('SELECT * FROM provider_balance_snapshots').fetchone())
        first = sync(db, service)
        second = sync(db, confirmed)
        repeat = sync(db, confirmed)
        descriptive_edit = sync(db, {**confirmed, 'description': 'Editing source files'})
        receipts = [json.loads(row['summary']) for row in db.execute(
            "SELECT summary FROM provider_sync_log WHERE action='services' AND outcome='ok' ORDER BY id")]
        assert tuple(db.execute('SELECT * FROM provider_balance_snapshots').fetchone()) == balance

    assert all('rate_changes' not in response for response in (first, second, repeat, descriptive_edit))
    assert all(receipt['origin'] == 'contract_fixture' for receipt in receipts)
    assert [receipt['source_hashes'] for receipt in receipts] == [
        provider_sync.source_fingerprints([service]),
        provider_sync.source_fingerprints([confirmed]),
        provider_sync.source_fingerprints([confirmed]),
        provider_sync.source_fingerprints([{**confirmed, 'description': 'Editing source files'}]),
    ]
    assert [receipt['rate_changes'] for receipt in receipts if 'rate_changes' in receipt] == [
        {'123': {'previous': None, 'current': {'rate': '1.0123'}}},
        {'123': {'previous': {'rate': '1.0123'}, 'current': {'rate': '1.0124', 'currency': 'THB', 'rate_unit': '1000'}}},
    ]


def test_partial_snapshot_fails_before_balance_read_or_any_catalog_mutation(monkeypatch):
    service = {'service': '123', 'name': 'Video editing', 'category': 'Editing', 'rate': '1.0123'}
    partial = provider_payload.validate('services', [service, None], 'fixture-key')
    monkeypatch.setattr(social_sync.socialone, 'provider_allowed', lambda db: True)
    calls = []

    def provider_read(action):
        calls.append(action)
        return partial

    monkeypatch.setattr(social_sync.server, 'provider_read', provider_read)
    with closing(sqlite3.connect(':memory:')) as db:
        db.row_factory = sqlite3.Row
        db.executescript('''CREATE TABLE users(id INTEGER PRIMARY KEY);
            CREATE TABLE providers(id TEXT PRIMARY KEY);
            CREATE TABLE provider_drafts(external_id TEXT PRIMARY KEY, name TEXT, category TEXT, payload TEXT,
                imported TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
            CREATE TABLE provider_sync_log(id INTEGER PRIMARY KEY, action TEXT, outcome TEXT);''')
        provider_sync.migrate(db)
        db.execute("INSERT INTO provider_drafts(external_id,name,category,payload,review_status,review_note,reviewed_at,imported) VALUES('123','Saved','Saved','{}','approved','manual','2026-02-01','2026-01-01')")
        before = tuple(db.execute('SELECT * FROM provider_drafts').fetchone())

        with pytest.raises(server.ApiError):
            social_sync.sync_social(db)

        assert calls == ['services']
        assert tuple(db.execute('SELECT * FROM provider_drafts').fetchone()) == before
        assert db.execute('SELECT COUNT(*) FROM provider_sync_log').fetchone()[0] == 0
