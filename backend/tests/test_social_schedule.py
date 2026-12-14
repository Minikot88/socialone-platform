"""Read-only schedules and polling gates without a database, broker, or provider."""
import json
from contextlib import contextmanager, nullcontext
from types import SimpleNamespace

import pytest
from celery.exceptions import Retry

from app.providers import social_sync
from app.workers import celery_app as worker


def test_beat_interval_matches_configured_social_sync_interval():
    entry = worker.celery_app.conf.beat_schedule["sync-social-read-only"]
    assert entry["schedule"] == worker.social_sync_seconds


def test_scheduled_sync_respects_durable_receipt_but_manual_sync_remains_explicit(monkeypatch):
    receipt_at = 6000
    calls = []
    schedule = None
    allowed = True

    def execute(query, params=()):
        if 'admin_provider_schedules' in query:
            return SimpleNamespace(fetchone=lambda: schedule)
        assert 'provider_sync_log' in query and "outcome='ok'" not in query
        return SimpleNamespace(fetchone=lambda: (1,) if receipt_at > params[0] else None)

    @contextmanager
    def connect():
        yield SimpleNamespace(execute=execute)

    @contextmanager
    def domain():
        yield SimpleNamespace(db=connect)

    monkeypatch.setattr(worker, 'domain', domain)
    monkeypatch.setattr(worker.legacy, 'provider_enabled', lambda: True)
    monkeypatch.setattr(worker.legacy.socialone, 'provider_allowed', lambda db: allowed)
    monkeypatch.setattr(worker, 'social_sync_seconds', 3600)
    monkeypatch.setattr(social_sync, 'sync_social', lambda db, origin: calls.append(origin))
    monkeypatch.setattr(worker.time, 'time', lambda: receipt_at + 3599)
    worker.sync_social_catalog(origin='scheduled')
    assert calls == []
    worker.sync_social_catalog(origin='manual')
    assert calls == ['manual']
    monkeypatch.setattr(worker.time, 'time', lambda: receipt_at + 3600)
    schedule = (1,)
    worker.sync_social_catalog(origin='scheduled')
    schedule = None
    allowed = False
    worker.sync_social_catalog(origin='scheduled')
    assert calls == ['manual']
    allowed = True
    worker.sync_social_catalog(origin='scheduled')
    assert calls == ['manual', 'scheduled']


@pytest.mark.parametrize(('value', 'seconds'), [('invalid', 3600), ('1', 60), ('600', 600), ('90000', 86400)])
def test_social_interval_returns_the_same_safe_value_for_worker_and_api(monkeypatch, value, seconds):
    monkeypatch.setenv('SOCIALONE_SOCIAL_SYNC_SECONDS', value)
    assert social_sync.sync_interval_seconds() == seconds


def test_term_fallback_and_admin_schedules_refresh_catalog_and_balance(monkeypatch):
    schedule = None
    recent = None
    calls = []

    def execute(query, params=()):
        if 'admin_provider_schedules' in query:
            return SimpleNamespace(fetchone=lambda: schedule)
        assert 'game_sync_log' in query and params == ('-60 minutes',)
        return SimpleNamespace(fetchone=lambda: recent)

    @contextmanager
    def connect():
        yield SimpleNamespace(execute=execute)

    @contextmanager
    def domain():
        yield SimpleNamespace(db=connect)

    monkeypatch.setattr(worker, 'domain', domain)
    monkeypatch.setattr(worker.term24, 'enabled', lambda: True)
    monkeypatch.setattr(worker.game_topup, 'sync_interval', lambda: 60)
    monkeypatch.setattr(worker.game_topup, 'process_provider', lambda db, action: calls.append(action))

    schedule = (1,)
    worker.sync_catalog()
    schedule = None
    recent = (1,)
    worker.sync_catalog()
    assert calls == []

    recent = None
    worker.sync_catalog()
    assert calls == ['scheduled-sync', 'balance']
    assert worker.read_provider_snapshot('24term') == 'ok'
    assert calls == ['scheduled-sync', 'balance', 'scheduled-sync', 'balance']


def test_term_snapshot_does_not_query_balance_after_catalog_rate_limit(monkeypatch):
    calls = []

    def process(db, action):
        calls.append(action)
        raise worker.term24.ProviderError('RATE_LIMITED', 429)

    monkeypatch.setattr(worker.game_topup, 'process_provider', process)
    assert worker.run_term_snapshot(object()) == 'read_failed'
    assert calls == ['scheduled-sync']


@pytest.mark.parametrize(('task_name', 'kwargs', 'delay'), [
    ('sync_catalog', {'force': True}, 60),
    ('sync_social_catalog', {'origin': 'manual'}, 30),
])
def test_busy_manual_sync_retries_and_records_terminal_failure(monkeypatch, task_name, kwargs, delay):
    failures = []
    db = SimpleNamespace(try_catalog_sync=lambda _provider: False, rollback=lambda: None,
                         commit=lambda: None, execute=lambda _query, params: failures.append(json.loads(params[0])))
    monkeypatch.setattr(worker, 'domain', lambda: nullcontext(SimpleNamespace(db=lambda: nullcontext(db))))
    monkeypatch.setattr(worker.legacy, 'provider_enabled', lambda: True)
    monkeypatch.setattr(worker.legacy.socialone, 'provider_allowed', lambda _db: True)
    monkeypatch.setattr(worker.game_topup, 'record_sync',
                        lambda _db, action, outcome, _started: failures.append((action, outcome)))
    task = getattr(worker, task_name)
    retries = []

    def retry(*, countdown):
        retries.append(countdown)
        return Retry()

    monkeypatch.setattr(task, 'retry', retry)
    with pytest.raises(Retry):
        task(**kwargs)
    assert retries == [delay] and failures == []

    task.push_request(retries=task.max_retries)
    try:
        with pytest.raises(RuntimeError):
            task.run(**kwargs)
    finally:
        task.pop_request()
    expected = ('sync', 'SYNC_IN_PROGRESS') if task_name == 'sync_catalog' else {'origin': 'manual', 'http_status': 409}
    assert retries == [delay] and failures == [expected]


def test_admin_social_schedule_records_a_redacted_failure_once(monkeypatch):
    calls = []
    db = SimpleNamespace(rollback=lambda: calls.append('rollback'), commit=lambda: calls.append('commit'),
                         execute=lambda query, params: calls.append((query, json.loads(params[0]))))

    def fail(db, origin):
        calls.append(origin)
        raise worker.legacy.ApiError(429, 'upstream response fixture')

    monkeypatch.setattr(worker, 'domain', lambda: nullcontext(SimpleNamespace(db=lambda: nullcontext(db))))
    monkeypatch.setattr(worker.legacy, 'provider_enabled', lambda: True)
    monkeypatch.setattr(worker.legacy.socialone, 'provider_allowed', lambda db: True)
    monkeypatch.setattr(social_sync, 'sync_social', fail)

    assert worker.read_provider_snapshot('24social') == 'read_failed'
    assert len(calls) == 4
    assert calls[:2] == ['admin_schedule', 'rollback'] and calls[3] == 'commit'
    assert "VALUES('services','read_failed',?)" in calls[2][0]
    assert calls[2][1] == {'origin': 'admin_schedule', 'http_status': 429}


def test_catalog_credentials_do_not_opt_in_to_existing_order_polling(monkeypatch):
    calls = []

    @contextmanager
    def domain():
        yield 'mock domain'

    monkeypatch.setattr(worker, 'domain', domain)
    monkeypatch.setattr(worker.time, 'time', lambda: 6000)
    monkeypatch.setattr(worker.game_topup, 'poll_once', lambda api, now: calls.append((api, now)))
    monkeypatch.setenv('SOCIALONE_24TERM_ENABLED', '1')
    monkeypatch.delenv('SOCIALONE_24TERM_STATUS_POLL_ENABLED', raising=False)

    worker.poll_existing()
    assert calls == []
    monkeypatch.setenv('SOCIALONE_24TERM_STATUS_POLL_ENABLED', '1')
    worker.poll_existing()
    assert calls == [('mock domain', 6000)]
