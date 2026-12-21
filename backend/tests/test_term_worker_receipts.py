from unittest.mock import Mock, call

import pytest

import term24
from app.workers import celery_app as worker


def test_schedule_remains_successful_when_balance_read_fails(monkeypatch):
    db = object()
    process = Mock(side_effect=[{'games': 62, 'packages': 660}, term24.ProviderError('PROVIDER_UNAVAILABLE')])
    monkeypatch.setattr(worker.game_topup, 'process_provider', process)

    assert worker.run_term_snapshot(db) == 'ok'
    assert process.call_args_list == [call(db, 'scheduled-sync'), call(db, 'balance')]


@pytest.mark.parametrize(('code', 'outcome'), [('SYNC_IN_PROGRESS', 'busy'), ('INCOMPLETE_SNAPSHOT', 'read_failed')])
def test_failed_catalog_read_does_not_start_balance_read(monkeypatch, code, outcome):
    db = object()
    process = Mock(side_effect=term24.ProviderError(code))
    monkeypatch.setattr(worker.game_topup, 'process_provider', process)

    assert worker.run_term_snapshot(db) == outcome
    process.assert_called_once_with(db, 'scheduled-sync')
