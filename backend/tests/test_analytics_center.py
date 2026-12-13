import csv
import io
import sqlite3
from contextlib import closing, contextmanager
from datetime import date
from unittest.mock import Mock

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1 import analytics


def test_market_totals_count_the_cancellation_state_for_each_market():
    # Execute the actual aggregate CTE against synthetic data in memory. The
    # report's other CTEs use PostgreSQL date and JSON functions.
    market_totals = str(analytics.OPERATIONS).partition("), market_totals AS (")[2].partition("), popular AS (")[0]
    with closing(sqlite3.connect(":memory:")) as db:
        rows = db.execute(f"""
            WITH filtered(market, status) AS (VALUES
                ('game', 'canceled'), ('game', 'success'), ('game', 'pending'),
                ('social', 'cancelled'), ('social', 'completed'), ('social', 'processing')
            ), market_totals AS ({market_totals})
            SELECT market, total_orders, completed_orders, cancelled_orders
            FROM market_totals ORDER BY market
        """)
        assert list(rows) == [('game', 3, 1, 1), ('social', 3, 1, 1)]


@pytest.fixture
def analytics_api(monkeypatch):
    db = Mock()
    db.execute.return_value.mappings.return_value.one.return_value = {
        "markets": [
            {"market": "game", "orders": 4, "completed_orders": 3, "cancelled_orders": 1,
             "popular_items": [{"name": "Sample game", "completed_orders": 3}]},
        ],
        "total_orders": 4,
    }
    permissions = []

    @contextmanager
    def finance_session(request, *, permission):
        permissions.append(permission)
        yield db, {}

    monkeypatch.setattr(analytics, "marketplace", finance_session)
    monkeypatch.setattr(analytics, "test_financial_data_class", lambda: "QA_FIXTURE")
    app = FastAPI()
    app.include_router(analytics.router)
    with TestClient(app) as client:
        yield client, db, permissions


def test_operations_analytics_returns_only_scoped_aggregates(analytics_api):
    client, db, permissions = analytics_api
    response = client.get("/api/v1/analytics/operations", params={
        "start_date": "2026-12-01", "end_date": "2026-12-12", "market": "game",
    })
    assert response.status_code == 200
    body = response.json()
    assert body["source_class"] == "QA_FIXTURE"
    assert body["metrics_scope"] == "order_counts_only"
    assert body["market_filter"] == "game"
    assert body["markets"][0]["popular_items"][0]["name"] == "Sample game"
    assert "confirmed_affiliate_conversions" in body["unavailable_metrics"]
    assert "shop_order_metrics" in body["unavailable_metrics"]
    assert body["excluded_sources"] == ["shop_orders_unclassified"]
    assert body["financial_source"] == "/api/v1/finance/report"
    assert permissions == ["reports"]
    query, params = db.execute.call_args.args
    sql = str(query)
    assert "mode='TEST'" in sql and "mode='MOCK'" in sql
    assert "shop_orders" not in sql
    assert "user_id" not in sql and "target" not in sql and "reference" not in sql
    assert params == {"start_date": date(2026, 12, 1), "end_date": date(2026, 12, 12), "market": "game"}


def test_operations_analytics_accepts_comparison_and_csv_export(analytics_api):
    client, db, _ = analytics_api
    response = client.get("/api/v1/analytics/operations", params={
        "start_date": "2026-12-01", "end_date": "2026-12-12",
        "compare_start_date": "2026-11-19", "compare_end_date": "2026-11-30",
    })
    assert response.status_code == 200
    assert response.json()["comparison"]["total_orders"] == 4
    assert db.execute.call_count == 2

    db.reset_mock()
    db.execute.return_value.mappings.return_value.one.return_value["markets"][0]["popular_items"][0]["name"] = "=SUM(A1:A2)"
    exported = client.get("/api/v1/analytics/operations", params={
        "start_date": "2026-12-01", "end_date": "2026-12-12", "format": "csv",
    })
    assert exported.status_code == 200
    assert "text/csv" in exported.headers["content-type"]
    assert "unavailable:confirmed_affiliate_conversions" in exported.text
    assert "'=SUM(A1:A2)" in exported.text


@pytest.mark.parametrize("source_class", ["QA_FIXTURE", "SIMULATED"])
def test_downloaded_analytics_csv_retains_data_classification(analytics_api, monkeypatch, source_class):
    client, _, _ = analytics_api
    monkeypatch.setattr(analytics, "test_financial_data_class", lambda: source_class)
    exported = client.get("/api/v1/analytics/operations", params={
        "start_date": "2026-12-01", "end_date": "2026-12-12", "market": "game", "format": "csv",
    })
    assert exported.status_code == 200
    assert exported.headers["X-SocialOne-Data-Class"] == source_class
    report = csv.DictReader(io.StringIO(exported.text))
    assert report.fieldnames == ["period", "start_date", "end_date", "market", "metric", "value", "item"]
    assert [row for row in report if row["metric"] == "source_class"] == [{
        "period": "all", "start_date": "2026-12-01", "end_date": "2026-12-12",
        "market": "game", "metric": "source_class", "value": source_class, "item": "",
    }]


@pytest.mark.parametrize("params", [
    {"start_date": "2026-12-13", "end_date": "2026-12-12"},
    {"start_date": "2025-12-11", "end_date": "2026-12-12"},
    {"start_date": "9999-12-30", "end_date": "9999-12-31"},
    {"start_date": "2026-12-01", "end_date": "2026-12-12", "compare_start_date": "2026-11-01"},
    {"start_date": "2026-12-01", "end_date": "2026-12-12", "compare_start_date": "2025-11-01",
     "compare_end_date": "2026-11-30"},
])
def test_invalid_analytics_range_is_rejected_before_database_query(analytics_api, params):
    client, db, _ = analytics_api
    response = client.get("/api/v1/analytics/operations", params=params)
    assert response.status_code == 422
    db.execute.assert_not_called()
