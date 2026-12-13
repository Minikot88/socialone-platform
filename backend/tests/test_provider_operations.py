import json
from contextlib import contextmanager

import pytest

from app.api.v1 import provider_operations


class Result:
    def __init__(self, rows=(), scalar=None):
        self.rows = rows
        self.scalar_value = scalar

    def mappings(self):
        return self

    def all(self):
        return self.rows

    def first(self):
        return self.rows[0] if self.rows else None


class FakeDb:
    def __init__(self, term, social, *, qa):
        self.term = term
        self.social = social
        self.qa = qa

    def catalog_attempts(self, social):
        if social:
            origins = {'qa-host-read'} if self.qa else {'cli', 'manual', 'scheduled', 'admin_schedule'}
            attempts = []
            for row in self.social:
                if row['action'] != 'services' or row.get('summary') is None:
                    continue
                try:
                    receipt = json.loads(row['summary'])
                except ValueError:
                    continue
                if isinstance(receipt, dict) and receipt.get('origin') in origins:
                    attempts.append({**row, 'complete': receipt.get('complete')})
            return attempts
        actions = {'qa-host-read'} if self.qa else {'sync', 'scheduled-sync'}
        return [row for row in self.term if row['action'] in actions]

    def execute(self, query, params=None):
        sql = str(query)
        if 'FROM providers p' in sql:
            return Result([
                {'id': '24term', 'name': '24Term', 'mode': 'read_only', 'enabled': None,
                 'interval_minutes': None, 'next_run_at': None, 'last_attempt_at': None, 'last_outcome': None},
                {'id': '24social', 'name': '24Social', 'mode': 'read_only', 'enabled': True,
                 'interval_minutes': 15, 'next_run_at': '2026-12-12T12:00:00Z',
                 'last_attempt_at': '2026-12-12T11:45:00Z', 'last_outcome': 'ok'},
            ])
        if 'FROM game_sync_log' in sql or 'FROM provider_sync_log' in sql:
            social = 'FROM provider_sync_log' in sql
            history = self.social if social else self.term
            if 'AS latest_successful' not in sql:
                return Result([{key: row[key] for key in ('action', 'outcome', 'created')} for row in history[:15]])
            assert params == {'qa': self.qa}
            assert sql.count('ORDER BY id DESC LIMIT 1') == 2
            assert 'WHERE successful' in sql
            if social:
                assert "action='services'" in sql
                document = 'receipt' if ' AS receipt' in sql else 'summary::jsonb'
                assert f"{document}->>'origin'='qa-host-read'" in sql
                assert f"{document}->>'origin' IN ('cli','manual','scheduled','admin_schedule')" in sql
                assert f"{document}->'complete' = 'true'::jsonb" in sql
                if any(row.get('summary') == 'legacy-fixture-summary' for row in history):
                    assert "CASE WHEN pg_input_is_valid(summary, 'jsonb') THEN summary::jsonb END AS receipt" in sql
                    assert "jsonb_typeof(receipt)='object'" in sql
            else:
                assert "action='qa-host-read'" in sql
                assert "action IN ('sync','scheduled-sync')" in sql
            attempts = self.catalog_attempts(social)
            successes = [row['outcome'] == 'ok' and (not social or row.get('complete') is True) for row in attempts]
            return Result([{'latest_successful': successes[0] if successes else None,
                            'last_success': next((row['created'] for row, ok in zip(attempts, successes) if ok), None)}])
        if 'FROM price_history' in sql:
            return Result([{'provider': '24social', 'item': 3, 'previous': 500, 'current': 600,
                            'created': '2026-12-12T11:20:00Z'}])
        raise AssertionError(f'Unexpected query: {sql}')

    def scalar(self, query, params=None):
        sql = str(query)
        if 'provider_allowed' in sql:
            return '1'
        if "action='services'" in sql or 'qa-host-read' in sql:
            social = "action='services'" in sql
            return next((row['created'] for row in self.catalog_attempts(social)
                         if row['outcome'] == 'ok' and (not social or row.get('complete') is True)), None)
        raise AssertionError(f'Unexpected scalar query: {sql}')


def projection(monkeypatch, term, social, *, qa):
    @contextmanager
    def fake_marketplace(*args, **kwargs):
        assert kwargs == {'permission': 'provider'}
        yield FakeDb(term, social, qa=qa), {'id': 1}

    monkeypatch.setattr(provider_operations, 'marketplace', fake_marketplace)
    monkeypatch.setattr(provider_operations.server, 'provider_key', lambda: 'sensitive-fixture')
    monkeypatch.setattr(provider_operations.server, 'provider_enabled', lambda: True)
    monkeypatch.setattr(provider_operations.term24, 'has_key', lambda: True)
    monkeypatch.setattr(provider_operations.term24, 'enabled', lambda: True)
    monkeypatch.setattr(provider_operations, 'sync_interval_seconds', lambda: 300)
    monkeypatch.setattr(provider_operations, 'fixture_mode', lambda: qa)

    return provider_operations.provider_operations(object())


def receipt(action, outcome, minute, **summary):
    return {'action': action, 'outcome': outcome, 'created': f'2026-12-12T11:{minute:02d}:00Z',
            **({'summary': json.dumps(summary)} if summary else {})}


def test_projection_reports_local_status_history_and_omits_provider_summaries(monkeypatch):
    failed = receipt('qa-host-read', 'read_failed', 40)
    term = [failed, receipt('qa-host-read', 'ok', 0)]
    social = [receipt('services', 'ok', 30), receipt('services', 'ok', 20, origin='qa-host-read', complete=True)]
    response = projection(monkeypatch, term, social, qa=True)
    assert response['live_calls'] is False
    assert response['mode'] == 'QA_FIXTURES'
    assert response['providers'][0]['configured'] is True
    assert response['providers'][1]['configured'] is True
    assert response['providers'][0]['last_sync'] == '2026-12-12T11:00:00Z'
    assert response['providers'][1]['last_sync'] == social[1]['created']
    assert response['providers'][0]['last_sync_outcome'] == 'ok'
    assert response['providers'][0]['health'] == 'failed'
    assert response['providers'][1]['health'] == 'ok'
    assert response['errors'] == [dict(failed, provider='24term')]
    assert response['price_changes'][0]['current'] == 600
    assert 'sensitive-fixture' not in repr(response)
    assert all('summary' not in row for row in response['errors'] + response['sync']['24social'])


@pytest.mark.parametrize('qa', [True, False])
def test_newer_unrelated_reads_do_not_mask_failed_catalog_attempt(monkeypatch, qa):
    term_action, other_term_action = ('qa-host-read', 'sync') if qa else ('scheduled-sync', 'qa-host-read')
    origin, other_origin = ('qa-host-read', 'scheduled') if qa else ('admin_schedule', 'qa-host-read')
    term_noise = [receipt(action, 'ok', minute) for minute, action in enumerate(
        ['balance', 'v2-balance', 'legacy', 'v2-services', 'incremental', other_term_action] * 3, 30
    )][::-1]
    social_noise = [receipt('balance' if minute % 2 else 'status', 'ok', minute, origin=origin)
                    for minute in reversed(range(30, 47))]
    social_noise.extend([receipt('services', 'ok', 29, origin=other_origin, complete=True),
                         receipt('services', 'ok', 28)])
    term_success, social_success = receipt(term_action, 'ok', 10), receipt('services', 'ok', 9, origin=origin, complete=True)
    term = [*term_noise, receipt(term_action, 'UPSTREAM_TIMEOUT', 20), term_success]
    social = [*social_noise, receipt('services', 'read_failed', 21, origin=origin), social_success]

    response = projection(monkeypatch, term, social, qa=qa)

    assert [row['health'] for row in response['providers']] == ['failed', 'failed']
    assert [row['last_sync'] for row in response['providers']] == [term_success['created'], social_success['created']]
    assert len(response['sync']['24term']) == len(response['sync']['24social']) == 15


@pytest.mark.parametrize('incomplete', [False, 'true', None])
def test_social_import_requires_boolean_true_to_be_healthy(monkeypatch, incomplete):
    complete = receipt('services', 'ok', 28, origin='cli', complete=True)
    rejected = receipt('services', 'ok', 29, origin='manual', complete=incomplete)
    term, social = projection(monkeypatch, [], [rejected, complete], qa=False)['providers']

    assert term['health'] == 'unknown'
    assert social['health'] == 'failed'
    assert social['last_sync'] == complete['created']


def test_legacy_social_summaries_are_ignored_for_health_and_omitted_from_history(monkeypatch):
    complete = receipt('services', 'ok', 28, origin='manual', complete=True)
    historical = [
        dict(receipt('services', 'read_failed', 32), summary='legacy-fixture-summary'),
        dict(receipt('services', 'read_failed', 31), summary='["manual", true]'),
        dict(receipt('services', 'read_failed', 30), summary='"manual"'),
        dict(receipt('services', 'read_failed', 29), summary='null'),
    ]
    response = projection(monkeypatch, [], [*historical, complete], qa=False)
    social = response['providers'][1]

    assert social['health'] == 'ok'
    assert social['last_sync'] == complete['created']
    assert [row['created'] for row in response['sync']['24social']] == [row['created'] for row in [*historical, complete]]
    assert all('summary' not in row for row in response['errors'] + response['sync']['24social'])
