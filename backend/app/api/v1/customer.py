"""Owner-scoped dashboard, transaction history, statements and tracking."""
import csv
from datetime import date
from io import StringIO
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Path, Query, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import text

from app.api.v1.market_access import marketplace

router = APIRouter(prefix='/api/v1/customer', tags=['Customer portal'])
History = Literal['orders', 'payments', 'refunds', 'wallet']
OrderKind = Literal['social', 'game', 'shop']
OrderId = Annotated[int, Path(ge=1, le=2**63-1)]
PAGE_SIZE = 25
EXPORT_LIMIT = 10000

# Every source is bound to the authenticated account before filtering and pagination.
ORDERS = {
    'social': """SELECT id::text AS reference,'social' AS kind,service_name AS name,
        CASE WHEN EXISTS(SELECT 1 FROM refunded_orders r WHERE r.order_id=o.id)
            THEN 'refunded' ELSE o.status END AS status,total AS amount,created
        FROM orders o WHERE user_id=:user""",
    'game': """SELECT id::text AS reference,'game' AS kind,game_name || ' · ' || package_name AS name,
        status,retail AS amount,created FROM game_orders WHERE user_id=:user AND mode='MOCK'""",
    'shop': """SELECT id::text AS reference,'shop' AS kind,product_name AS name,
        state AS status,total AS amount,created FROM shop_orders WHERE user_id=:user""",
}
SOURCES = {
    'orders': ' UNION ALL '.join(ORDERS.values()),
    'payments': """SELECT reference,channel AS kind,'' AS name,'paid' AS status,amount,created
        FROM demo_payments WHERE user_id=:user
        UNION ALL SELECT reference,kind,'' AS name,'paid' AS status,amount,created
        FROM ledger l WHERE user_id=:user AND kind='demo_topup' AND NOT EXISTS (
            SELECT 1 FROM demo_payments p WHERE p.user_id=l.user_id AND p.reference=l.reference)
        UNION ALL SELECT reference,kind,'' AS name,'paid' AS status,-amount,created
        FROM ledger WHERE user_id=:user AND kind IN ('order','game_order','shop_order')
        UNION ALL SELECT reference::text,'test_deposit','',status,amount,created_at
        FROM test_deposits WHERE user_id=:user""",
    'refunds': """SELECT reference,kind,'' AS name,'refunded' AS status,amount,created
        FROM ledger WHERE user_id=:user AND kind IN ('refund','game_refund','shop_refund')
        UNION ALL SELECT o.id::text,'shop_refund',o.product_name,'pending',o.total,r.created
        FROM shop_refund_requests r JOIN shop_orders o ON o.id=r.order_id
        WHERE o.user_id=:user AND o.state='delivered'
        UNION ALL SELECT d.reference::text,'test_deposit_refund','',
            CASE WHEN r.confirmed_at IS NULL THEN 'pending' ELSE 'refunded' END,
            d.amount,r.requested_at FROM test_deposit_refunds r JOIN test_deposits d USING(reference)
        WHERE d.user_id=:user""",
    'wallet': """SELECT reference,kind,'' AS name,'posted' AS status,amount,created
        FROM ledger WHERE user_id=:user""",
}
EVENTS = {
    'social': 'SELECT status,created FROM order_events WHERE order_id=:id ORDER BY id',
    'game': 'SELECT status,created FROM game_order_events WHERE order_id=:id ORDER BY id',
    'shop': """SELECT 'delivered' AS status,created FROM shop_orders WHERE id=:id
        UNION ALL SELECT 'pending',created FROM shop_refund_requests WHERE order_id=:id
        UNION ALL SELECT 'refunded',created FROM shop_refunds WHERE order_id=:id ORDER BY created""",
}


class Filters(BaseModel):
    q: str = Field(default='', max_length=120)
    reference: str = Field(default='', max_length=120)
    kind: str = Field(default='', max_length=40)
    status: str = Field(default='', max_length=40, description='Status or comma-separated statuses')
    start: date | None = None
    end: date | None = None
    page: int = Field(default=1, ge=1, le=100000)


def history_rows(db, user_id, category: History, filters: Filters, limit: int, offset: int = 0):
    if filters.start and filters.end and filters.start > filters.end:
        raise HTTPException(422, 'ช่วงวันที่ไม่ถูกต้อง')
    params = {**filters.model_dump(), 'user': user_id, 'limit': limit, 'offset': offset}
    params['q'] = filters.q.strip()
    return db.execute(text(f'''SELECT reference,kind,name,status,amount,created FROM ({SOURCES[category]}) records
        WHERE (:q='' OR strpos(lower(concat_ws(' ',reference,name,kind,status)),lower(:q))>0)
        AND (:reference='' OR reference=:reference)
        AND (:kind='' OR kind=:kind) AND (:status='' OR status=ANY(string_to_array(:status, ',')))
        AND (CAST(:start AS date) IS NULL OR (created AT TIME ZONE 'Asia/Bangkok')::date>=:start)
        AND (CAST(:end AS date) IS NULL OR (created AT TIME ZONE 'Asia/Bangkok')::date<=:end)
        ORDER BY created DESC,kind,reference LIMIT :limit OFFSET :offset'''), params).mappings()


@router.get('/history/{category}')
def history(request: Request, category: History, filters: Annotated[Filters, Query()]):
    with marketplace(request) as (db, user):
        records = list(history_rows(db, user['id'], category, filters, PAGE_SIZE + 1,
                                    (filters.page - 1) * PAGE_SIZE))
        return {'items': [dict(row) for row in records[:PAGE_SIZE]], 'more': len(records) > PAGE_SIZE}


def csv_cell(value):
    if isinstance(value, str) and value.lstrip().startswith(('=', '+', '-', '@')):
        return "'" + value
    return value


@router.get('/history/{category}/statement')
def statement(request: Request, category: History, filters: Annotated[Filters, Query()]):
    with marketplace(request) as (db, user):
        records = list(history_rows(db, user['id'], category, filters, EXPORT_LIMIT + 1))
        if len(records) > EXPORT_LIMIT:
            raise HTTPException(422, 'กรุณาจำกัดช่วงวันที่ให้เหลือไม่เกิน 10,000 รายการ')
        output = StringIO(newline='')
        writer = csv.writer(output)
        writer.writerow(('Reference', 'Type', 'Item', 'Status', 'Amount (satang)', 'Created (UTC)'))
        for row in records:
            writer.writerow([csv_cell(value) for value in row.values()])
        return Response('\ufeff' + output.getvalue(), media_type='text/csv', headers={
            'Content-Disposition': f'attachment; filename="socialone-{category}.csv"',
        })


@router.get('/orders/{kind}/{order_id}')
def order(request: Request, kind: OrderKind, order_id: OrderId):
    with marketplace(request) as (db, user):
        params = {'user': user['id'], 'reference': str(order_id), 'id': order_id}
        result = db.execute(text(f'''SELECT * FROM ({ORDERS[kind]}) owned
            WHERE reference=:reference'''), params).mappings().first()
        if result is None:
            raise HTTPException(404, 'ไม่พบคำสั่งซื้อ')
        controls = None
        if kind == 'social':
            controls = db.execute(text('''SELECT o.quantity,o.target,s.cancel,s.refill,
                (SELECT status FROM refills WHERE order_id=o.id) AS refill_status
                FROM orders o JOIN services s ON s.id=o.service_id
                WHERE o.user_id=:user AND o.id=:id'''), params).mappings().one()
        elif kind == 'game':
            controls = db.execute(text('SELECT uid FROM game_orders WHERE id=:id AND user_id=:user'),
                                  params).mappings().one()
        events = db.execute(text(EVENTS[kind]), params).mappings()
        return {'order': dict(result), 'details': dict(controls) if controls is not None else {},
                'events': [dict(row) for row in events]}


@router.get('/dashboard')
def dashboard(request: Request):
    with marketplace(request) as (db, user):
        params = {'user': user['id']}
        metrics = db.execute(text('''SELECT u.name,u.balance,m.label AS membership,
            (SELECT count(*) FROM orders WHERE user_id=u.id)
              + (SELECT count(*) FROM game_orders WHERE user_id=u.id AND mode='MOCK')
              + (SELECT count(*) FROM shop_orders WHERE user_id=u.id) AS orders,
            (SELECT -coalesce(sum(amount),0) FROM ledger WHERE user_id=u.id
                AND kind IN ('order','refund','game_order','game_refund','shop_order','shop_refund')) AS spent,
            (SELECT count(*) FROM market_notifications WHERE user_id=u.id AND read_at IS NULL) AS unread
            FROM users u LEFT JOIN memberships m ON m.id=u.membership WHERE u.id=:user'''), params).mappings().one()
        announcements = db.execute(text('''SELECT title,message,created FROM announcements
            ORDER BY id DESC LIMIT 5''')).mappings()
        recent = history_rows(db, user['id'], 'wallet', Filters(), 5)
        return {'metrics': dict(metrics), 'announcements': [dict(row) for row in announcements],
                'recent': [dict(row) for row in recent]}
