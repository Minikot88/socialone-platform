"""Worker behavior on the real isolated database; outbound provider reads are fixtures."""
import json
import time
from contextlib import contextmanager
from uuid import uuid4

import pytest
from sqlalchemy import text
from test_postgres_runtime import create_customer

import server
import term24
from app.database.legacy_contract import DomainConnection
from app.main import app
from app.workers import celery_app as worker
from app.workers.celery_app import (
    expire_auth_records,
    market_notifications,
    poll_existing,
    reconcile_wallet,
    sync_catalog,
    sync_social_catalog,
)


class SavepointDomainConnection(DomainConnection):
    def __init__(self, connection):
        super().__init__(connection)
        self.savepoint = connection.begin_nested()

    def commit(self):
        self.savepoint.commit()
        self.savepoint = self.connection.begin_nested()

    def rollback(self):
        self.savepoint.rollback()
        self.savepoint = self.connection.begin_nested()


def catalog_fingerprints(db):
    tables = ('game_products', 'game_packages', 'provider_drafts', 'provider_balance_snapshots',
              'game_sync_log', 'provider_sync_log')
    return tuple(db.scalar(text(f"""SELECT md5(COALESCE(string_agg(row_data, ',' ORDER BY row_data), ''))
        FROM (SELECT to_jsonb(entry)::text AS row_data FROM {table} AS entry) AS rows""")) for table in tables)


@pytest.fixture
def worker_catalog_transaction(client, monkeypatch):
    engine = app.state.engine
    real_domain = worker.domain
    with engine.connect() as connection:
        transaction = connection.begin()
        before = catalog_fingerprints(connection)

        @contextmanager
        def connect():
            db = SavepointDomainConnection(connection)
            try:
                yield db
            except BaseException:
                db.savepoint.rollback()
                raise
            else:
                db.savepoint.commit()

        @contextmanager
        def domain():
            with real_domain() as api:
                api.db = connect
                yield api

        monkeypatch.setattr(worker, 'domain', domain)
        try:
            yield connection
        finally:
            transaction.rollback()
            if catalog_fingerprints(connection) != before:
                pytest.fail('Worker fixtures changed persistent provider catalogs or receipts', pytrace=False)


def test_read_only_workers_commit_snapshots_and_failures(worker_catalog_transaction, monkeypatch):
    db = worker_catalog_transaction
    code = 'WORKER-' + uuid4().hex[:8]
    # This test's rollback transaction owns a synthetic provider snapshot.
    db.execute(text("UPDATE game_products SET available=0 WHERE provider_id='24term' AND source='live'"))
    monkeypatch.setattr(term24.Term24ReadOnly, 'catalog', lambda _: [{'code': code, 'name': 'Synthetic worker game',
        'description': 'Fixture', 'image': None, 'kind': 'gtopup', 'packages': [{'id': '1', 'name': 'Fixture', 'cost': '1.00001'}]}])
    sync_catalog(force=True)
    assert db.scalar(text('SELECT available FROM game_products WHERE code=:code'), {'code': code}) == 1
    monkeypatch.setenv('SOCIALONE_24TERM_SYNC_MINUTES', '0')
    sync_catalog(force=False)
    poll_existing()
    monkeypatch.setenv('SOCIAL_API_ENABLED', '0')
    assert sync_social_catalog(origin='scheduled') is None
    with pytest.raises(RuntimeError, match='worker is unconfigured'):
        sync_social_catalog()
    assert db.scalar(text("SELECT outcome FROM provider_sync_log WHERE action='services' ORDER BY id DESC LIMIT 1")) == 'read_failed'
    monkeypatch.setenv('SOCIAL_API_ENABLED', '1')
    monkeypatch.setenv('SOCIAL_API_KEY', 'fixture-worker-key')
    external = str(uuid4().int % 10**15 + 1)
    def read(action):
        if action == 'balance':
            return {'balance': '12.345', 'currency': 'THB'}
        return {'services': [{'service': external, 'name': 'Synthetic worker service', 'category': 'Fixture', 'rate': '0.1'}],
                'received': 1, 'duplicates': 0, 'rejected': 0, 'truncated': False}
    monkeypatch.setattr(server, 'provider_read', read)
    # Rehearsal keeps prior receipts. Advance the worker clock so this is an
    # actually due scheduled import under the new durable freshness guard.
    due = time.time() + worker.social_sync_seconds + 1
    monkeypatch.setattr(worker.time, 'time', lambda: due)
    custom_schedule = db.scalar(text("SELECT 1 FROM admin_provider_schedules WHERE provider='24social'"))
    origin = 'scheduled'
    if custom_schedule:
        assert sync_social_catalog(origin='scheduled') is None
        origin = 'manual'
    result = sync_social_catalog(origin=origin)
    assert result['services'] == 1
    summary = db.scalar(text("SELECT summary FROM provider_sync_log WHERE action='services' AND outcome='ok' ORDER BY id DESC LIMIT 1"))
    assert json.loads(summary)['origin'] == origin
    def failure(_):
        raise server.ApiError(502, 'Fixture upstream unavailable')
    monkeypatch.setattr(server, 'provider_read', failure)
    with pytest.raises(RuntimeError, match='read-only sync failed'):
        sync_social_catalog()
    assert db.scalar(text("SELECT outcome FROM provider_sync_log ORDER BY id DESC LIMIT 1")) == 'read_failed'


def test_worker_reconciliation_detects_and_recovers_difference(client):
    user = create_customer(client)
    reconcile_wallet()
    with app.state.engine.begin() as db:
        db.execute(text('UPDATE users SET balance=balance+1 WHERE id=:id'), {'id': user['id']})
    try:
        with pytest.raises(RuntimeError, match='inconsistent test wallets'):
            reconcile_wallet()
    finally:
        with app.state.engine.begin() as db:
            db.execute(text('UPDATE users SET balance=balance-1 WHERE id=:id'), {'id': user['id']})
    reconcile_wallet()


def test_expire_auth_records_removes_only_expired_rows_and_is_scheduled(client):
    expired = create_customer(client)['id']
    valid = create_customer(client)['id']
    expired_session, valid_session = 'expired-' + uuid4().hex, 'valid-' + uuid4().hex
    expired_reset, valid_reset = 'expired-' + uuid4().hex, 'valid-' + uuid4().hex
    with app.state.engine.begin() as db:
        db.execute(text("""INSERT INTO sessions(token,user_id,csrf,expires)
            VALUES(:expired_session,:expired_user,'expired-csrf',:past),
                  (:valid_session,:valid_user,'valid-csrf',:future)"""), {
            'expired_session': expired_session,
            'expired_user': expired,
            'valid_session': valid_session,
            'valid_user': valid,
            'past': int(time.time()) - 60,
            'future': int(time.time()) + 3600,
        })
        db.execute(text("""INSERT INTO customer_password_resets(user_id,digest,expires_at)
            VALUES(:expired_user,:expired_reset,clock_timestamp()-interval '1 minute'),
                  (:valid_user,:valid_reset,clock_timestamp()+interval '1 hour')"""), {
            'expired_user': expired, 'expired_reset': expired_reset,
            'valid_user': valid, 'valid_reset': valid_reset,
        })
    try:
        first_sweep = expire_auth_records()
        # The worker sweeps all expired auth rows in the shared QA database,
        # so aggregate row counts can include unrelated expired records.
        assert first_sweep['sessions'] >= 1
        assert first_sweep['password_resets'] >= 1
        expire_auth_records()
        with app.state.engine.connect() as db:
            assert db.scalar(text('SELECT count(*) FROM sessions WHERE token=:token'), {'token': expired_session}) == 0
            assert db.scalar(text('SELECT count(*) FROM sessions WHERE token=:token'), {'token': valid_session}) == 1
            assert db.scalar(text('SELECT count(*) FROM customer_password_resets WHERE digest=:digest'), {'digest': expired_reset}) == 0
            assert db.scalar(text('SELECT count(*) FROM customer_password_resets WHERE digest=:digest'), {'digest': valid_reset}) == 1
        assert 'expire-auth-records' in worker.celery_app.conf.beat_schedule
    finally:
        with app.state.engine.begin() as db:
            db.execute(text('DELETE FROM sessions WHERE token=ANY(:tokens)'), {
                'tokens': [expired_session, valid_session],
            })
            db.execute(text('DELETE FROM customer_password_resets WHERE digest=ANY(:digests)'), {
                'digests': [expired_reset, valid_reset],
            })


def test_event_reminder_delivery_is_idempotent_and_respects_preferences(client):
    first = create_customer(client)
    second = create_customer(client)
    game = 'worker-game-' + uuid4().hex[:8]
    slug = 'worker-event-' + uuid4().hex[:8]
    with app.state.engine.begin() as db:
        for user in [first, second]:
            db.execute(text('INSERT INTO market_game_follows(user_id,game) VALUES(:id,:game)'), {'id': user['id'], 'game': game})
        db.execute(text('INSERT INTO market_preferences(user_id,game_updates,restock) VALUES(:id,false,true)'), {'id': second['id']})
        db.execute(text("""INSERT INTO market_articles(slug,title,summary,body,category,game,region,source_url,verified,
            starts_at,author_id,state,publish_at) VALUES(:slug,'Synthetic event','Fixture','Fixture','event',:game,'Test',
            'https://example.test/official',true,now()+interval '1 hour',:author,'published',now())"""),
            {'slug': slug, 'game': game, 'author': first['id']})
    market_notifications()
    market_notifications()
    with app.state.engine.connect() as db:
        rows = db.execute(text("""SELECT n.user_id FROM market_notifications n JOIN market_outbox e ON e.id=n.event_id
            WHERE e.kind='GAME_REMINDER' AND e.reference=:slug"""), {'slug': slug}).scalars().all()
        assert rows == [first['id']]
