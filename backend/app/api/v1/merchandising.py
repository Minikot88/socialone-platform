"""Audited presentation controls for already eligible marketplace entries."""
import json
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, Field, StrictBool
from sqlalchemy import text

from app.api.v1.market_access import marketplace
from app.merchandising import ENTITY_TYPES

router = APIRouter(prefix='/api/v1/merchandising', tags=['Marketplace management'])

SOURCES = {
    'game': ("SELECT id::text AS id,name,category,CASE WHEN available=1 AND source='live' THEN 'eligible' ELSE 'held' END AS gate FROM game_products", "id"),
    'package': ("SELECT id::text AS id,name,game_id::text AS category,CASE WHEN available=1 AND published=1 THEN 'eligible' ELSE 'held' END AS gate FROM game_packages", "id"),
    'social_service': ("SELECT d.external_id AS id,COALESCE(c.name,d.name) AS name,COALESCE(c.category,d.category) AS category,CASE WHEN d.available=1 AND c.state='Published' AND c.reviewer IS NOT NULL AND c.reviewed_at IS NOT NULL AND c.policy_url IS NOT NULL AND length(trim(c.review_note))>=10 THEN 'eligible' ELSE 'held' END AS gate FROM provider_drafts d LEFT JOIN social_catalog c USING(external_id)", "external_id"),
    'product': ("SELECT id::text AS id,name,category,CASE WHEN state='published' AND content_origin='admin' AND publication_verified THEN 'eligible' ELSE 'held' END AS gate FROM shop_products", "id"),
    'game_account': ("SELECT id::text AS id,title AS name,game_id::text AS category,CASE WHEN state='published' THEN 'eligible' ELSE 'held' END AS gate FROM game_account_listings", "id"),
    'affiliate_gear': ("SELECT id::text AS id,title AS name,category,CASE WHEN type='gear' AND state='published' THEN 'eligible' ELSE 'held' END AS gate FROM affiliate_offers WHERE type='gear'", "id"),
    'affiliate_membership': ("SELECT id::text AS id,title AS name,category,CASE WHEN type='membership' AND state='published' THEN 'eligible' ELSE 'held' END AS gate FROM affiliate_offers WHERE type='membership'", "id"),
}


class MerchUpdate(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    entity_type: Literal['game','package','social_service','product','game_account','affiliate_gear','affiliate_membership']
    entity_id: str = Field(min_length=1, max_length=100)
    expected_version: int = Field(strict=True, ge=0)
    visible: StrictBool
    category: str | None = Field(default=None, min_length=1, max_length=100)
    sort_order: int = Field(strict=True, ge=-100000, le=100000)
    featured: StrictBool
    visible_from: datetime | None = None
    reason: str = Field(min_length=10, max_length=1000)
    confirm: StrictBool


def validate_visible_from(value: datetime | None, previous: datetime | None, *, now: datetime | None = None) -> None:
    if value is None:
        return
    if value.tzinfo is None or value.utcoffset() is None:
        raise HTTPException(422, 'กำหนดเวลาเผยแพร่พร้อมเขตเวลา')
    now = now or datetime.now(timezone.utc)
    scheduled = value.astimezone(timezone.utc)
    prior = previous.astimezone(timezone.utc) if previous is not None and previous.tzinfo is not None else None
    if scheduled < now.astimezone(timezone.utc) and scheduled != prior:
        raise HTTPException(422, 'กำหนดเวลาในอนาคตเท่านั้น')


@router.get('/items')
def list_items(request: Request, entity_type: str, q: str = Query(default='', max_length=120),
               page: int = Query(default=1, ge=1), page_size: int = Query(default=50, ge=1, le=100)):
    if entity_type not in ENTITY_TYPES:
        raise HTTPException(422, 'ประเภทตลาดไม่ถูกต้อง')
    source, _ = SOURCES[entity_type]
    with marketplace(request, staff=True) as (db, actor):
        if not {'catalog', 'publish'}.issubset(set(actor['permissions'])):
            raise HTTPException(403, 'ต้องมีสิทธิ์แค็ตตาล็อกและเผยแพร่')
        params = {'kind': entity_type, 'q': q.strip(), 'pattern': f'%{q.strip()}%',
                  'limit': page_size, 'offset': (page - 1) * page_size}
        where = "(:q='' OR src.name ILIKE :pattern OR src.id ILIKE :pattern OR COALESCE(src.category,'') ILIKE :pattern)"
        total = db.execute(text(f"SELECT count(*) FROM ({source}) src WHERE {where}"), params).scalar_one()
        rows = db.execute(text(f"""SELECT src.*,COALESCE(mm.visible,true) AS visible,mm.category AS override_category,
                COALESCE(mm.sort_order,0) AS sort_order,COALESCE(mm.featured,false) AS featured,
                mm.visible_from,COALESCE(mm.version,0) AS version
            FROM ({source}) src LEFT JOIN market_merchandising mm
              ON mm.entity_type=:kind AND mm.entity_id=src.id
            WHERE {where} ORDER BY COALESCE(mm.sort_order,0),src.name,src.id LIMIT :limit OFFSET :offset"""), params).mappings()
        return {'items': [dict(row) for row in rows], 'total': total, 'page': page, 'page_size': page_size}


@router.post('/items')
def update_item(request: Request, body: MerchUpdate):
    if not body.confirm:
        raise HTTPException(422, 'ยืนยันการเปลี่ยนแปลงก่อนบันทึก')
    if body.visible_from and (body.visible_from.tzinfo is None or body.visible_from.utcoffset() is None):
        raise HTTPException(422, 'กำหนดเวลาเผยแพร่พร้อมเขตเวลา')
    source, _ = SOURCES[body.entity_type]
    with marketplace(request, staff=True) as (db, actor):
        if not {'catalog', 'publish'}.issubset(set(actor['permissions'])):
            raise HTTPException(403, 'ต้องมีสิทธิ์แค็ตตาล็อกและเผยแพร่')
        # Serializes first writes too; version zero means no prior override.
        db.execute(text('SELECT pg_advisory_xact_lock(hashtextextended(:key,0))'),
                   {'key': f'merch:{body.entity_type}:{body.entity_id}'})
        item = db.execute(text(f"SELECT src.* FROM ({source}) src WHERE src.id=:id"),
                          {'id': body.entity_id}).mappings().first()
        if item is None:
            raise HTTPException(404, 'ไม่พบรายการตลาด')
        prior = db.execute(text('SELECT * FROM market_merchandising WHERE entity_type=:kind AND entity_id=:id FOR UPDATE'),
                           {'kind': body.entity_type, 'id': body.entity_id}).mappings().first()
        current = prior['version'] if prior else 0
        if current != body.expected_version:
            raise HTTPException(409, 'รายการเปลี่ยนแล้ว กรุณาโหลดใหม่')
        validate_visible_from(body.visible_from, prior['visible_from'] if prior else None)
        if (body.visible or body.visible_from) and item['gate'] != 'eligible':
            raise HTTPException(409, 'รายการยังไม่ผ่านการเผยแพร่หรือการตรวจอนุมัติ')
        db.execute(text("""INSERT INTO market_merchandising(entity_type,entity_id,visible,category,sort_order,featured,visible_from,version,updated_by,updated_at)
            VALUES(:kind,:id,:visible,:category,:position,:featured,:visible_from,1,:actor,now())
            ON CONFLICT(entity_type,entity_id) DO UPDATE SET visible=excluded.visible,category=excluded.category,
            sort_order=excluded.sort_order,featured=excluded.featured,visible_from=excluded.visible_from,
            version=market_merchandising.version+1,updated_by=excluded.updated_by,updated_at=now()"""), {
                'kind': body.entity_type, 'id': body.entity_id, 'visible': body.visible,
                'category': body.category, 'position': body.sort_order, 'featured': body.featured,
                'visible_from': body.visible_from, 'actor': actor['id'],
            })
        before = ({'visible': prior['visible'], 'category': prior['category'], 'sort_order': prior['sort_order'],
                   'featured': prior['featured'], 'visible_from': prior['visible_from'].isoformat() if prior['visible_from'] else None,
                   'version': prior['version']} if prior else None)
        after = {'visible': body.visible, 'category': body.category, 'sort_order': body.sort_order,
                 'featured': body.featured, 'visible_from': body.visible_from.isoformat() if body.visible_from else None,
                 'version': current + 1}
        db.execute(text("INSERT INTO audit_log(actor_id,action,subject) VALUES(:actor,'market_merchandising_updated',:subject)"),
                   {'actor': actor['id'], 'subject': json.dumps({'entity_type': body.entity_type, 'entity_id': body.entity_id,
                      'reason': body.reason, 'before': before, 'after': after}, ensure_ascii=False, separators=(',', ':'))})
        row = db.execute(text('SELECT version FROM market_merchandising WHERE entity_type=:kind AND entity_id=:id'),
                         {'kind': body.entity_type, 'id': body.entity_id}).scalar_one()
        return {'entity_type': body.entity_type, 'entity_id': body.entity_id, 'version': row}
