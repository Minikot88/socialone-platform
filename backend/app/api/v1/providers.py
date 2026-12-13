"""Administrative read-only provider visibility; no provider order submission."""
import json
from decimal import ROUND_CEILING, Decimal, localcontext
from typing import Literal

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import text

import server
from app.api.v1.business_settings import read_values
from app.api.v1.market_access import marketplace
from app.api.v1.shop import _audit
from app.providers.social_sync import sync_interval_seconds
from app.publication import fixture_mode
from app.workers.celery_app import celery_app

router = APIRouter(prefix='/api/v1/market/staff/social-provider', tags=['Read-only providers'])


class OfferReview(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    external_id: str = Field(pattern=r'^[0-9]{1,20}$')
    platform: str = Field(min_length=1, max_length=50)
    rate_unit: int = Field(strict=True, ge=1, le=1000000)
    markup_bps: int = Field(strict=True, ge=0, le=100000)
    note: str = Field(min_length=10, max_length=500)
    mode: Literal['MOCK_ONLY']


class AuthorizedOrder(BaseModel):
    model_config = ConfigDict(extra='forbid')
    order_id: str = Field(pattern=r'^[1-9][0-9]{0,19}$')
    authorized: Literal[True]

    @field_validator('authorized', mode='before')
    @classmethod
    def require_explicit_confirmation(cls, value):
        if value is not True:
            raise ValueError('Confirm authorization for this order using true')
        return value


@router.post('/order-status')
def read_authorized_status(request: Request, body: AuthorizedOrder):
    with marketplace(request, permission='provider') as (db, user):
        if not user['is_owner']:
            raise HTTPException(403, 'ต้องใช้บัญชีเจ้าของเพื่อยืนยันสิทธิ์ตรวจรายการนี้')
        if db.scalar(text("SELECT value FROM application_settings WHERE key='provider_allowed'")) != '1':
            raise HTTPException(400, 'Provider ถูกปิดจากการตั้งค่า Local')
        try:
            result = server.provider_read('status', order_id=body.order_id)
        except server.ApiError as error:
            _audit(db, user['id'], 'social_authorized_order_status_failed', body.order_id)
            failure = HTTPException(error.code, error.message)
        else:
            _audit(db, user['id'], 'social_authorized_order_status', body.order_id)
            return {'order_id': body.order_id, 'mode': 'LIVE_READ_ONLY', 'result': result}
    raise failure


@router.post('/review')
def review_offer(request: Request, body: OfferReview):
    with marketplace(request, permission='catalog') as (db, user):
        if not fixture_mode():
            raise HTTPException(409, 'การจำลองคำสั่งซื้อเปิดเฉพาะฐานทดสอบแยก')
        if body.markup_bps < read_values(db)['minimum_markup_bps']:
            raise HTTPException(422, 'Markup ต่ำกว่าค่าขั้นต่ำของร้าน')
        draft = db.execute(text('SELECT * FROM provider_drafts WHERE external_id=:id AND available=1 FOR UPDATE'),
                           {'id': body.external_id}).mappings().first()
        if not draft:
            raise HTTPException(404, 'ไม่พบ Draft ที่พร้อมใช้งาน')
        fields = json.loads(draft['payload'])
        if fields.get('type') != 'Default' or not all(k in fields for k in ('rate', 'min', 'max')):
            raise HTTPException(409, 'แบบฟอร์มนี้รองรับเฉพาะ Default ที่มี rate/min/max ครบ')
        if not 1 <= int(fields['min']) <= int(fields['max']) <= 2147483647:
            raise HTTPException(409, 'ช่วงจำนวนของ Provider ยังไม่รองรับในแบบฟอร์มนี้')
        currency = fields.get('currency') or db.scalar(text("SELECT currency FROM provider_balance_snapshots WHERE provider_id='24social'"))
        if currency != 'THB':
            raise HTTPException(409, 'ต้องยืนยันสกุลเงิน THB ก่อนเผยแพร่')
        with localcontext() as ctx:
            ctx.prec = 60
            cost_rate = int((Decimal(fields['rate']) * 100).to_integral_value(rounding=ROUND_CEILING))
            retail = max(1, int((Decimal(fields['rate']) * 100 * (10000 + body.markup_bps) / 10000).to_integral_value(rounding=ROUND_CEILING)))
        if cost_rate > 10000000 or retail > 10000000:
            raise HTTPException(409, 'ราคาต่อหน่วยที่ระบุเกินขอบเขตที่ระบบรองรับ')
        params = {'external': body.external_id, 'platform': body.platform, 'category': draft['category'][:80] or body.platform,
                  'name': draft['name'][:120], 'description': 'ข้อมูล Catalog จาก 24Social · คำสั่งซื้อจำลองเท่านั้น',
                  'unit': str(body.rate_unit) + ' หน่วย', 'cost': cost_rate, 'retail': retail,
                  'minimum': int(fields['min']), 'maximum': int(fields['max']),
                  'rate_unit': body.rate_unit, 'rate_cost': fields['rate'], 'markup': body.markup_bps,
                  'active': int(fixture_mode() and user['is_owner'])}
        existing = db.scalar(text('SELECT id FROM services WHERE external_id=:external ORDER BY id LIMIT 1 FOR UPDATE'), params)
        previous_price = db.scalar(text('SELECT price FROM services WHERE id=:id'), {'id': existing}) if existing else retail
        if existing:
            db.execute(text("""UPDATE services SET platform=:platform,category=:category,name=:name,
                description=:description,unit=:unit,cost=:cost,price=:retail,minimum=:minimum,maximum=:maximum,
                active=:active,refill=0,cancel=0,review='approved',rate_unit=:rate_unit,rate_cost_thb=:rate_cost,markup_bps=:markup
                WHERE id=:id"""), {**params, 'id': existing})
            sid = existing
        else:
            sid = db.scalar(text("""INSERT INTO services(platform,category,name,description,unit,cost,price,
                minimum,maximum,active,refill,cancel,review,external_id,rate_unit,rate_cost_thb,markup_bps)
                VALUES(:platform,:category,:name,:description,:unit,:cost,:retail,:minimum,:maximum,
                       :active,0,0,'approved',:external,:rate_unit,:rate_cost,:markup) RETURNING id"""), params)
        db.execute(text("""UPDATE provider_drafts SET review_status='approved',review_note=:note,
            reviewed_by=:actor,reviewed_at=now() WHERE external_id=:external"""),
            {'note': body.note, 'actor': user['id'], 'external': body.external_id})
        db.execute(text("""INSERT INTO social_offer_history(service_id,provider_rate,rate_unit,retail_rate,
            markup_bps,actor_id,review_note) VALUES(:id,:rate,:unit,:retail,:markup,:actor,:note)"""),
            {'id': sid, 'rate': fields['rate'], 'unit': body.rate_unit, 'retail': retail,
             'markup': body.markup_bps, 'actor': user['id'], 'note': body.note})
        db.execute(text('INSERT INTO price_history(service_id,previous,current) VALUES(:id,:previous,:current)'),
                   {'id': sid, 'previous': previous_price, 'current': retail})
        _audit(db, user['id'], 'social_offer_reviewed_mock_only', sid)
        return {'id': sid, 'mode': 'MOCK_ONLY', 'rate_unit': body.rate_unit, 'retail_rate': retail}


@router.get('')
def social_status(request: Request):
    with marketplace(request, permission='provider') as (db, _):
        drafts = db.execute(text('SELECT external_id,name,category,available,review_status,payload FROM provider_drafts ORDER BY external_id')).mappings()
        rows = [{**{k: r[k] for k in ('external_id', 'name', 'category', 'available', 'review_status')},
                 'fields': json.loads(r['payload'])} for r in drafts]
        balance = db.execute(text("SELECT balance,currency,checked FROM provider_balance_snapshots WHERE provider_id='24social'")).mappings().all()
        logs = db.execute(text('SELECT id,action,outcome,created,summary FROM provider_sync_log ORDER BY id DESC LIMIT 20')).mappings().all()
        allowed = db.scalar(text("SELECT value FROM application_settings WHERE key='provider_allowed'")) == '1'
        return {'read_enabled': server.provider_enabled() and allowed, 'key_configured': bool(server.provider_key()),
                'sync_seconds': sync_interval_seconds(),
                'live_dispatch': False, 'services': rows, 'count': len(rows),
                'categories': len({r['category'] for r in rows}),
                'balance': [dict(r) for r in balance], 'sync': [dict(r) for r in logs]}


@router.post('')
def sync(request: Request):
    with marketplace(request, permission='provider') as (db, user):
        if db.scalar(text("SELECT value FROM application_settings WHERE key='provider_allowed'")) != '1':
            raise HTTPException(400, 'Provider ถูกปิดจากการตั้งค่า Local')
        if not server.provider_enabled():
            raise HTTPException(409, 'ตั้งค่า 24Social Key และเปิด Read-Only ก่อน')
        task = celery_app.send_task('socialone.sync_social')
        _audit(db, user['id'], 'social_sync_queued', task.id)
        return {'queued': True, 'task_id': task.id}
