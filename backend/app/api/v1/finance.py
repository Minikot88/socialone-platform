"""Read-only accounting and reconciliation for finance staff."""
from datetime import date
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Request
from sqlalchemy import text

from app.api.v1.market_access import marketplace
from app.publication import rehearsal_requested

router = APIRouter(prefix='/api/v1/finance', tags=['Financial journal'])
LATEST_REPORT_DATE = {
    'day': date(9999, 12, 30),
    'week': date(9999, 12, 26),
    'month': date(9999, 11, 30),
    'year': date(9998, 12, 31),
}

REPORT = text("""
WITH requested AS (
    SELECT COALESCE(CAST(:as_of AS date),(now() AT TIME ZONE 'Asia/Bangkok')::date) AS day
), local_bounds AS (
    SELECT CASE WHEN :period='custom' THEN CAST(:start_date AS date)
                ELSE CAST(date_trunc(:period,day::timestamp) AS date) END AS first_day,
           CASE WHEN :period='custom' THEN CAST(:end_date AS date)+1
                ELSE date_trunc(:period,day::timestamp) + CASE :period
                    WHEN 'day' THEN interval '1 day'
                    WHEN 'week' THEN interval '1 week'
                    WHEN 'year' THEN interval '1 year'
                    ELSE interval '1 month' END END AS next_day
    FROM requested
), bounds AS (
    SELECT first_day,next_day::date AS next_day,first_day::timestamp AT TIME ZONE 'Asia/Bangkok' AS starts,
           next_day AT TIME ZONE 'Asia/Bangkok' AS ends FROM local_bounds
), entries AS (
    SELECT j.* FROM financial_journal j CROSS JOIN bounds b
    WHERE j.occurred_at>=b.starts AND j.occurred_at<b.ends AND (
        (j.book='test_wallet' AND j.source_table='ledger')
        OR (j.book='inventory_cost' AND j.source_table='shop_orders')
        OR (:allow_actual AND (
            (j.book='actual_payment' AND (
                (j.source_table='financial_actual_payments' AND j.kind='payment')
                OR (j.source_table='financial_actual_refunds' AND j.kind='payment_refund')
            ))
            OR (j.book='actual_provider_cost' AND j.source_table='game_provider_ledger'
                AND j.kind IN ('debit','refund') AND EXISTS (
                    SELECT 1 FROM game_orders o
                    WHERE o.provider_order_id=substr(j.reference,8) AND o.mode='OBSERVED'
                      AND j.reference='24term:'||o.provider_order_id
                      AND j.source_id=o.id::text||':'||j.kind
                )
            )
        ))
    )
), totals AS (
    SELECT
        coalesce(sum(amount) FILTER (WHERE book='test_wallet' AND credit_account='test_sales'),0) AS test_sales,
        coalesce(sum(amount) FILTER (WHERE book='test_wallet' AND debit_account='test_sales_returns'),0) AS test_refunds,
        coalesce(sum(amount) FILTER (WHERE book='inventory_cost'),0) AS inventory_cost,
        coalesce(sum(amount) FILTER (WHERE book='actual_payment' AND kind='payment' AND credit_account='actual_sales'),0) AS actual_sales,
        coalesce(sum(amount) FILTER (WHERE book='actual_payment' AND kind='payment_refund' AND debit_account='actual_sales_returns'),0) AS actual_refunds,
        coalesce(sum(amount) FILTER (WHERE book='actual_provider_cost' AND kind='debit' AND debit_account='provider_expense'),0) AS provider_charges,
        coalesce(sum(amount) FILTER (WHERE book='actual_provider_cost' AND kind='refund' AND credit_account='provider_expense'),0) AS provider_refunds
    FROM entries
), estimates AS (
    SELECT coalesce(sum(estimated_cost),0) AS simulated_cost FROM (
        SELECT o.cost::numeric/100 AS estimated_cost
        FROM orders o JOIN (
            SELECT order_id,min(created) AS completed_at FROM order_events
            WHERE status='completed' GROUP BY order_id
        ) e ON e.order_id=o.id CROSS JOIN bounds b
        WHERE o.mode='TEST' AND e.completed_at>=b.starts AND e.completed_at<b.ends
        UNION ALL
        SELECT o.expected_cost::numeric FROM game_orders o JOIN (
            SELECT order_id,min(created) AS completed_at FROM game_order_events
            WHERE status='success' GROUP BY order_id
        ) e ON e.order_id=o.id CROSS JOIN bounds b
        WHERE o.mode='MOCK' AND e.completed_at>=b.starts AND e.completed_at<b.ends
    ) costs
), journal_page AS (
    SELECT book,source_table,source_id,kind,reference,user_id,currency,trim_scale(amount)::text AS amount,
           debit_account,credit_account,occurred_at FROM entries
    ORDER BY occurred_at DESC,source_table,source_id OFFSET :offset LIMIT 100
), balances AS (
    SELECT DISTINCT ON (provider_id) provider_id,currency,trim_scale(amount)::text AS amount,checked
    FROM financial_balance_observations CROSS JOIN bounds b WHERE checked<b.ends
    ORDER BY provider_id,checked DESC,currency,amount
), reservation_counts AS (
    SELECT event,count(*) AS count FROM financial_stock_events CROSS JOIN bounds b
    WHERE occurred_at>=b.starts AND occurred_at<b.ends GROUP BY event
), issues AS (
    SELECT 'difference' AS severity,d.* FROM financial_differences d
    UNION ALL SELECT 'review',r.* FROM financial_review_items r
), issue_sample AS (
    SELECT * FROM issues ORDER BY severity,issue,reference,user_id LIMIT 100
)
SELECT b.first_day,b.next_day,
       trim_scale(test_sales)::text AS test_sales,
       trim_scale(test_refunds)::text AS test_refunds,
       trim_scale(test_sales-test_refunds)::text AS test_revenue,
       trim_scale(inventory_cost)::text AS inventory_cost,
       trim_scale(simulated_cost)::text AS estimated_test_cost,
       trim_scale(test_sales-test_refunds-inventory_cost-simulated_cost)::text AS test_gross_profit,
       trim_scale(actual_sales)::text AS actual_payments,
       trim_scale(actual_refunds)::text AS actual_refunds,
       trim_scale(actual_sales-actual_refunds)::text AS net_actual_payments,
       trim_scale(provider_charges)::text AS actual_provider_charges,
       trim_scale(provider_refunds)::text AS actual_provider_refunds,
       trim_scale(provider_charges-provider_refunds)::text AS actual_provider_cost,
       (SELECT count(*) FROM entries) AS journal_count,
       (SELECT count(*) FROM issues WHERE severity='difference') AS ledger_differences,
       (SELECT count(*) FROM issues WHERE severity='review') AS review_count,
       trim_scale(coalesce((SELECT sum(signed_amount) FROM financial_postings CROSS JOIN bounds b
           WHERE book='test_wallet' AND source_table='ledger' AND account='wallet_reserved' AND occurred_at<b.ends),0)*-1)::text AS reserved_test_wallet,
       coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY occurred_at DESC,source_table,source_id)
           FROM journal_page p),'[]'::jsonb) AS journal,
       coalesce((SELECT jsonb_object_agg(provider_id,to_jsonb(p)-'provider_id') FROM balances p),'{}'::jsonb)
           AS provider_balances,
       coalesce((SELECT jsonb_object_agg(event,count) FROM reservation_counts),'{}'::jsonb) AS stock_reservations,
       coalesce((SELECT jsonb_agg(to_jsonb(i) ORDER BY severity,issue,reference,user_id)
           FROM issue_sample i),'[]'::jsonb) AS anomalies
FROM bounds b CROSS JOIN totals CROSS JOIN estimates
""")


@router.get('/report', summary='Period or custom-range journal and open reconciliation issues')
def financial_report(request: Request,
                     period: Literal['day', 'week', 'month', 'year', 'custom'] = Query(
                         'day', description='Use custom with inclusive start_date/end_date, limited to 366 days.'),
                     as_of: date | None = Query(None, description='Reference date for preset periods; conflicts with custom.'),
                     start_date: date | None = Query(None, description='Inclusive Bangkok calendar start; custom only.'),
                     end_date: date | None = Query(None, description='Inclusive Bangkok calendar end; custom only, at most 366 days.'),
                     offset: int = Query(0, ge=0, le=2**63 - 1)):
    if period == 'custom':
        if start_date is None or end_date is None or as_of is not None:
            raise HTTPException(422, 'กรุณาระบุวันเริ่มต้นและวันสิ้นสุด โดยไม่ส่งวันที่อ้างอิง')
        if start_date > end_date:
            raise HTTPException(422, 'วันเริ่มต้นต้องไม่อยู่หลังวันสิ้นสุด')
        if end_date > date(9999, 12, 30):
            raise HTTPException(422, 'วันสิ้นสุดทำให้วันขอบเขตถัดไปเกินช่วงวันที่ที่รองรับ')
        # Bound custom scans to at most 366 inclusive calendar days.
        if (end_date - start_date).days > 365:
            raise HTTPException(422, 'ช่วงวันที่รายงานต้องไม่เกิน 366 วัน')
    elif start_date is not None or end_date is not None:
        raise HTTPException(422, 'ใช้วันเริ่มต้นและวันสิ้นสุดได้เฉพาะรอบกำหนดเอง')
    # Both dates in the response must be representable, including the exclusive end.
    if period != 'custom' and as_of is not None and as_of > LATEST_REPORT_DATE[period]:
        raise HTTPException(422, 'วันสิ้นสุดรอบรายงานเกินช่วงวันที่ที่รองรับ')
    allow_actual = not rehearsal_requested()
    with marketplace(request, permission='finance') as (db, _):
        results = db.execute(REPORT, {
            'period': period, 'as_of': as_of, 'start_date': start_date, 'end_date': end_date, 'offset': offset,
            'allow_actual': allow_actual,
        }).mappings().one()
        return {'period': period, 'timezone': 'Asia/Bangkok', 'currency': 'THB',
                'actuals_included': allow_actual, **results}
