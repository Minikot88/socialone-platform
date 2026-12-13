import csv
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from io import StringIO
from unittest.mock import Mock
from uuid import uuid4

import pytest
from conftest import CatalogTestEngine
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import text
from test_marketplace_runtime import admin_login

from app.api.v1 import finance
from app.main import app as socialone_app

REPORT_PATH = '/api/v1/finance/report'


@pytest.fixture
def finance_api(monkeypatch):
    monkeypatch.delenv('SOCIALONE_REHEARSAL', raising=False)
    db = Mock()
    db.execute.return_value.mappings.return_value.one.return_value = {'journal': []}

    @contextmanager
    def finance_session(request, *, permission):
        assert permission == 'finance'
        yield db, {}

    monkeypatch.setattr(finance, 'marketplace', finance_session)
    app = FastAPI()
    app.include_router(finance.router)
    with TestClient(app) as browser:
        yield browser, db


@pytest.mark.parametrize('params', [
    {'period': 'day', 'as_of': '9999-12-31'},
    {'period': 'month', 'as_of': '9999-12-01'},
    {'period': 'week', 'as_of': '9999-12-27'},
    {'period': 'year', 'as_of': '9999-01-01'},
    {'period': 'quarter', 'as_of': '2026-05-01'},
    {'offset': str(2**63)},
])
def test_finance_report_rejects_unrepresentable_filters_before_sql(finance_api, params):
    browser, db = finance_api
    response = browser.get(REPORT_PATH, params=params)
    assert response.status_code == 422
    db.execute.assert_not_called()


@pytest.mark.parametrize(('period', 'as_of'), [
    ('day', date(9999, 12, 30)),
    ('month', date(9999, 11, 30)),
    ('week', date(9999, 12, 26)),
    ('year', date(9998, 12, 31)),
])
def test_finance_report_accepts_representable_boundary_filters(finance_api, period, as_of):
    browser, db = finance_api
    offset = 2**63 - 1
    response = browser.get(REPORT_PATH, params={'period': period, 'as_of': as_of.isoformat(), 'offset': offset})
    assert response.status_code == 200
    db.execute.assert_called_once_with(finance.REPORT, {
        'period': period, 'as_of': as_of, 'start_date': None, 'end_date': None, 'offset': offset, 'allow_actual': True,
    })


@pytest.mark.parametrize(('period', 'as_of', 'first_day', 'next_day'), [
    ('week', '2026-01-01', '2025-12-29', '2026-01-05'),
    ('year', '2026-07-01', '2026-01-01', '2027-01-01'),
])
def test_finance_report_period_metadata_uses_iso_week_and_calendar_year(finance_api, period, as_of, first_day, next_day):
    browser, db = finance_api
    db.execute.return_value.mappings.return_value.one.return_value = {
        'first_day': first_day, 'next_day': next_day, 'journal': [],
    }
    response = browser.get(REPORT_PATH, params={'period': period, 'as_of': as_of})
    assert response.status_code == 200
    assert response.json()['period'] == period
    assert (response.json()['first_day'], response.json()['next_day']) == (first_day, next_day)
    assert db.execute.call_args.args[1]['period'] == period
    assert db.execute.call_args.args[1]['start_date'] is None
    assert db.execute.call_args.args[1]['end_date'] is None


@pytest.mark.parametrize(('start', 'end', 'next_day'), [
    (date(2024, 2, 29), date(2024, 3, 1), date(2024, 3, 2)),
    (date(2024, 1, 1), date(2024, 12, 31), date(2025, 1, 1)),
])
def test_finance_report_accepts_custom_inclusive_range(finance_api, start, end, next_day):
    browser, db = finance_api
    db.execute.return_value.mappings.return_value.one.return_value = {
        'first_day': start.isoformat(), 'next_day': next_day.isoformat(), 'journal': [],
    }
    response = browser.get(REPORT_PATH, params={
        'period': 'custom', 'start_date': start.isoformat(), 'end_date': end.isoformat(),
    })
    assert response.status_code == 200
    assert response.json()['period'] == 'custom'
    assert (response.json()['first_day'], response.json()['next_day']) == (start.isoformat(), next_day.isoformat())
    assert db.execute.call_args.args[1] == {
        'period': 'custom', 'as_of': None, 'start_date': start, 'end_date': end, 'offset': 0, 'allow_actual': True,
    }


@pytest.mark.parametrize('params', [
    {'period': 'custom'},
    {'period': 'custom', 'start_date': '2026-04-02'},
    {'period': 'custom', 'start_date': '2026-04-03', 'end_date': '2026-04-02'},
    {'period': 'custom', 'start_date': '2026-01-01', 'end_date': '2027-01-02'},
    {'period': 'custom', 'start_date': '9999-12-30', 'end_date': '9999-12-31'},
    {'period': 'custom', 'start_date': '2026-01-01', 'end_date': '2026-01-02', 'as_of': '2026-01-01'},
    {'period': 'month', 'start_date': '2026-01-01', 'end_date': '2026-01-02'},
])
def test_finance_report_rejects_invalid_custom_ranges_before_sql(finance_api, params):
    browser, db = finance_api
    response = browser.get(REPORT_PATH, params=params)
    assert response.status_code == 422
    db.execute.assert_not_called()


def test_custom_range_contract_is_described_in_openapi(finance_api):
    browser, _ = finance_api
    query = browser.get('/openapi.json').json()['paths'][REPORT_PATH]['get']['parameters']
    parameters = {item['name']: item for item in query}
    assert 'custom' in parameters['period']['schema']['enum']
    assert '366 days' in parameters['period']['description']
    assert 'Inclusive' in parameters['start_date']['description']
    assert 'Inclusive' in parameters['end_date']['description']
    assert '366 days' in parameters['end_date']['description']


def test_rehearsal_report_never_enables_actual_totals(finance_api, monkeypatch):
    browser, db = finance_api
    monkeypatch.setenv('SOCIALONE_REHEARSAL', '1')
    monkeypatch.setenv('SOCIALONE_FIXTURES', '0')
    response = browser.get(REPORT_PATH)
    assert response.status_code == 200
    assert response.json()['actuals_included'] is False
    assert db.execute.call_args.args[1]['allow_actual'] is False


def test_finance_monthly_report_reconciles_to_source_records(client):
    admin_login(client)
    response = client.get(REPORT_PATH, params={'period': 'month'})
    assert response.status_code == 200, response.text
    report = response.json()
    assert report['actuals_included'] is False
    bangkok = timezone(timedelta(hours=7))
    bounds = {
        'start': datetime.fromisoformat(report['first_day']).replace(tzinfo=bangkok),
        'end': datetime.fromisoformat(report['next_day']).replace(tzinfo=bangkok),
    }
    with socialone_app.state.engine.connect() as db:
        ledger = dict(db.execute(text('''
            SELECT kind,sum(amount) FROM ledger
            WHERE created >= :start AND created < :end GROUP BY kind
        '''), bounds).tuples().all())
        source = db.execute(text('''
            SELECT coalesce((SELECT sum(cost) FROM shop_orders WHERE created >= :start AND created < :end),0)
                        / 100 AS inventory_cost,
                   coalesce((SELECT sum(cost) FROM orders o
                       CROSS JOIN LATERAL (SELECT min(created) AS completed_at FROM order_events
                                           WHERE order_id=o.id AND status='completed') e
                       WHERE o.mode='TEST' AND e.completed_at >= :start AND e.completed_at < :end),0)/100
                   + coalesce((SELECT sum(expected_cost::numeric) FROM game_orders o
                       CROSS JOIN LATERAL (SELECT min(created) AS completed_at FROM game_order_events
                                           WHERE order_id=o.id AND status='success') e
                       WHERE mode='MOCK' AND e.completed_at >= :start AND e.completed_at < :end),0)
                        AS estimated_test_cost,
                   coalesce((SELECT sum(amount) FROM financial_actual_payments
                       WHERE occurred_at >= :start AND occurred_at < :end),0) AS actual_payments,
                   coalesce((SELECT sum(amount) FROM financial_actual_refunds
                       WHERE occurred_at >= :start AND occurred_at < :end),0) AS actual_refunds,
                   coalesce((SELECT sum(p.amount::numeric) FROM game_provider_ledger p
                       JOIN game_orders o ON o.id=p.order_id WHERE o.mode='OBSERVED' AND o.provider_order_id IS NOT NULL
                         AND p.kind='debit' AND p.created >= :start AND p.created < :end),0) AS actual_provider_charges,
                   coalesce((SELECT sum(p.amount::numeric) FROM game_provider_ledger p
                       JOIN game_orders o ON o.id=p.order_id WHERE o.mode='OBSERVED' AND o.provider_order_id IS NOT NULL
                         AND p.kind='refund' AND p.created >= :start AND p.created < :end),0) AS actual_provider_refunds
        '''), bounds).mappings().one()
        accounting = db.execute(finance.REPORT, {
            'period': 'month', 'as_of': date.fromisoformat(report['first_day']),
            'start_date': None, 'end_date': None, 'offset': 0, 'allow_actual': True,
        }).mappings().one()
    sales = -sum(ledger.get(kind, 0) for kind in ('order', 'game_order', 'shop_order')) / Decimal(100)
    refunds = sum(ledger.get(kind, 0) for kind in ('refund', 'game_refund', 'shop_refund')) / Decimal(100)
    expected = {
        **source, 'test_sales': sales, 'test_refunds': refunds, 'test_revenue': sales - refunds,
        'test_gross_profit': sales - refunds - source['inventory_cost'] - source['estimated_test_cost'],
        'net_actual_payments': source['actual_payments'] - source['actual_refunds'],
        'actual_provider_cost': source['actual_provider_charges'] - source['actual_provider_refunds'],
    }
    assert {key: Decimal(accounting[key]) for key in expected} == expected
    display = {key: (0 if 'actual' in key else value) for key, value in expected.items()}
    assert {key: Decimal(report[key]) for key in display} == display
    assert all(row['book'] in ('test_wallet', 'inventory_cost') for row in report['journal'])
    next_page = client.get(REPORT_PATH, params={'period': 'month', 'as_of': report['first_day'],
                                               'offset': report['journal_count']})
    assert next_page.status_code == 200, next_page.text
    assert next_page.json()['journal'] == []
    assert {key: next_page.json()[key] for key in expected} == {key: report[key] for key in expected}


def test_rehearsal_synthetic_actual_entries_are_available_only_to_accounting_fixture(
    client, rehearsal_migration_engine, monkeypatch,
):
    admin_login(client)
    sample = datetime(2050, 5, 12, 4, tzinfo=timezone.utc)
    filters = {'period': 'day', 'as_of': sample.date(), 'start_date': None, 'end_date': None,
               'offset': 0, 'allow_actual': True}
    with rehearsal_migration_engine.connect() as db, db.begin() as txn:
        before = db.execute(finance.REPORT, filters).mappings().one()
        fixture = {'merchant': f'synthetic-finance-{uuid4().hex}', 'amount': Decimal('25.00'), 'occurred_at': sample}
        assert db.scalar(text("SELECT financial_record_payment(:merchant,'sample-payment',:amount,:occurred_at)"),
                         fixture)
        assert db.scalar(text("""SELECT financial_record_refund(:merchant,'sample-refund','sample-payment',
            :amount,:occurred_at)"""), {**fixture, 'amount': Decimal('5.00')})
        accounting = db.execute(finance.REPORT, filters).mappings().one()
        assert Decimal(accounting['actual_payments']) - Decimal(before['actual_payments']) == 25
        assert Decimal(accounting['actual_refunds']) - Decimal(before['actual_refunds']) == 5
        with monkeypatch.context() as patch:
            patch.setattr(socialone_app.state, 'engine', CatalogTestEngine(db))
            response = client.get(REPORT_PATH, params={'period': 'day', 'as_of': sample.date().isoformat()})
        assert response.status_code == 200
        report = response.json()
        assert report['actuals_included'] is False
        assert report['actual_payments'] == report['actual_refunds'] == report['net_actual_payments'] == '0'
        assert all(row['book'] != 'actual_payment' for row in report['journal'])
        txn.rollback()


def test_admin_csv_exports_only_filtered_aggregates(client):
    export_path = '/api/v1/admin-center/reports/export'
    admin_login(client)
    exports = client.get(export_path, params={'q': 'SHOP', 'status': 'refunded', 'page': 99, 'size': 1})
    assert exports.status_code == 200
    assert exports.headers['X-SocialOne-Data-Class'] == 'QA_FIXTURE'
    assert exports.headers['Content-Disposition'].endswith('"socialone-test-summary.csv"')
    header, row = csv.reader(StringIO(exports.text))
    assert header == ['scope', 'metric', 'count', 'amount_satang']
    assert row[:2] == ['shop', 'refunded']
    assert row[2].isdigit()
    if int(row[2]) < 5:
        assert row[3] == ''
    else:
        assert Decimal(row[3]) >= 0

    no_matches = client.get(export_path, params={'q': '=1+1'})
    assert no_matches.status_code == 200
    assert list(csv.reader(StringIO(no_matches.text))) == [header]
