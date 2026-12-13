"""Privacy-preserving operational aggregates for the staff analytics center.

This endpoint reports order counts and item popularity from first-party order
records only. Financial values stay in ``/api/v1/finance/report`` so there is
one accounting projection and reconciliation path.
"""
import csv
import io
from datetime import date
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import Response
from sqlalchemy import text

from app.api.v1.market_access import marketplace
from app.publication import test_financial_data_class

router = APIRouter(prefix="/api/v1/analytics", tags=["Business analytics"])

OPERATIONS = text("""
WITH bounds AS (
    SELECT CAST(:start_date AS date)::timestamp AT TIME ZONE 'Asia/Bangkok' AS starts,
           (CAST(:end_date AS date) + 1)::timestamp AT TIME ZONE 'Asia/Bangkok' AS ends
), market_orders AS (
    SELECT 'social'::text AS market, service_name AS item, status, created AS occurred_at
      FROM orders WHERE mode='TEST'
    UNION ALL
    SELECT 'game', game_name, status, created
      FROM game_orders WHERE mode='MOCK'
), filtered AS (
    SELECT o.* FROM market_orders o CROSS JOIN bounds b
     WHERE o.occurred_at >= b.starts AND o.occurred_at < b.ends
       AND (:market='all' OR o.market=:market)
), market_totals AS (
    SELECT market, count(*) AS total_orders,
           count(*) FILTER (WHERE
               (market='social' AND status='completed') OR
               (market='game' AND status='success') OR
               (market='shop' AND status='delivered')) AS completed_orders,
           count(*) FILTER (WHERE
               (market='social' AND status='cancelled') OR
               (market='game' AND status='canceled')) AS cancelled_orders
      FROM filtered GROUP BY market
), popular AS (
    SELECT market, item, count(*) AS completed_orders
      FROM filtered
     WHERE (market='social' AND status='completed') OR
           (market='game' AND status='success') OR
           (market='shop' AND status='delivered')
     GROUP BY market,item
), top_items AS (
    SELECT market, jsonb_agg(jsonb_build_object('name',item,'completed_orders',completed_orders)
                              ORDER BY completed_orders DESC,item ASC) AS items
      FROM (SELECT market,item,completed_orders,
                   row_number() OVER (PARTITION BY market ORDER BY completed_orders DESC,item ASC) AS rank
              FROM popular) ranked
     WHERE rank <= 10 GROUP BY market
)
SELECT coalesce((SELECT jsonb_agg(jsonb_build_object(
           'market',m.market,'orders',m.total_orders,'completed_orders',m.completed_orders,
           'cancelled_orders',m.cancelled_orders,'popular_items',coalesce(t.items,'[]'::jsonb))
           ORDER BY m.market) FROM market_totals m LEFT JOIN top_items t USING(market)), '[]'::jsonb) AS markets,
       coalesce((SELECT sum(total_orders) FROM market_totals),0) AS total_orders
""")

UNAVAILABLE_METRICS = (
    "customer_growth", "active_customers", "search_keywords", "conversion_funnel",
    "failed_checkout_events", "content_views_or_conversion", "affiliate_clicks",
    "confirmed_affiliate_conversions", "affiliate_commission", "shop_order_metrics",
)


def _valid_range(start_date: date, end_date: date) -> None:
    if start_date > end_date:
        raise HTTPException(422, "วันเริ่มต้นต้องไม่อยู่หลังวันสิ้นสุด")
    if end_date > date(9999, 12, 30) or (end_date - start_date).days > 365:
        raise HTTPException(422, "ช่วงวันที่รายงานต้องไม่เกิน 366 วัน")


def _analytics_result(db, start_date: date, end_date: date, market: str):
    result = db.execute(OPERATIONS, {
        "start_date": start_date, "end_date": end_date, "market": market,
    }).mappings().one()
    return {"total_orders": result["total_orders"], "markets": result["markets"]}


def _csv_value(value):
    if isinstance(value, str) and value.lstrip().startswith(("=", "+", "-", "@")):
        return "'" + value
    return value


@router.get("/operations", summary="Order volume and completed-item popularity")
def operations_analytics(
    request: Request,
    start_date: date = Query(..., description="Inclusive Bangkok calendar start."),
    end_date: date = Query(..., description="Inclusive Bangkok calendar end; at most 366 days."),
    market: Literal["all", "game", "social", "shop"] = Query("all"),
    compare_start_date: date | None = Query(None, description="Optional inclusive comparison range start."),
    compare_end_date: date | None = Query(None, description="Optional inclusive comparison range end."),
    format: Literal["json", "csv"] = Query("json"),
):
    _valid_range(start_date, end_date)
    if (compare_start_date is None) != (compare_end_date is None):
        raise HTTPException(422, "กรุณาระบุวันเริ่มต้นและวันสิ้นสุดของช่วงเปรียบเทียบให้ครบ")
    if compare_start_date is not None and compare_end_date is not None:
        _valid_range(compare_start_date, compare_end_date)

    with marketplace(request, permission="reports") as (db, _):
        result = _analytics_result(db, start_date, end_date, market)
        comparison = None
        if compare_start_date is not None and compare_end_date is not None:
            comparison = _analytics_result(db, compare_start_date, compare_end_date, market)

    source_class = test_financial_data_class()
    body = {
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),
        "timezone": "Asia/Bangkok",
        "market_filter": market,
        "source_class": source_class,
        "metrics_scope": "order_counts_only",
        "total_orders": result["total_orders"],
        "markets": result["markets"],
        "comparison": ({
            "start_date": compare_start_date.isoformat(),
            "end_date": compare_end_date.isoformat(),
            **comparison,
        } if comparison is not None else None),
        "status_semantics": "current_order_state_for_orders_created_in_selected_range",
        "unavailable_metrics": list(UNAVAILABLE_METRICS),
        "excluded_sources": ["shop_orders_unclassified"],
        "financial_source": "/api/v1/finance/report",
        "affiliate_conversions": "unavailable_without_provider_receipts",
    }
    if format == "json":
        return body

    output = io.StringIO(newline="")
    writer = csv.writer(output)
    writer.writerow(["period", "start_date", "end_date", "market", "metric", "value", "item"])
    ranges = [("current", start_date, end_date, result)]
    if comparison is not None:
        ranges.append(("comparison", compare_start_date, compare_end_date, comparison))
    for period_name, range_start, range_end, range_result in ranges:
        for market_row in range_result["markets"]:
            for key in ("orders", "completed_orders", "cancelled_orders"):
                writer.writerow([period_name, range_start, range_end, market_row["market"], key,
                                 market_row[key], ""])
            for item in market_row["popular_items"]:
                writer.writerow([period_name, range_start, range_end, market_row["market"],
                                 "popular_item_completed_orders", item["completed_orders"],
                                 _csv_value(item["name"])])
    for metric in UNAVAILABLE_METRICS:
        writer.writerow(["all", start_date, end_date, market, "unavailable:" + metric, "", ""])
    writer.writerow(["all", start_date, end_date, market, "source_class", source_class, ""])
    return Response(output.getvalue(), media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": "attachment; filename=\"socialone-operations-analytics.csv\"",
                             "X-SocialOne-Data-Class": source_class})
