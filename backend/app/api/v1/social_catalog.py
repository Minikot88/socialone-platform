"""Staff review and an allowlisted public projection of imported 24Social services."""
import hashlib
import json
import re
import unicodedata
from collections import Counter
from fractions import Fraction
from html import unescape
from math import ceil
from typing import Literal
from urllib.parse import urlsplit

import provider_payload
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, model_validator
from sqlalchemy import text
from sqlalchemy.engine import Connection, RowMapping

import server
from app.api.v1.business_settings import read_values
from app.api.v1.market_access import marketplace
from app.api.v1.shop import _audit
from app.database.connection import SOCIAL_REJECTION_REVISION
from app.merchandising import visibility_predicate
from app.publication import fixture_mode, native_preview, synthetic
from app.site_policy import market_enabled

router = APIRouter(prefix='/api/v1/market/staff/social-catalog', tags=['Social catalog'])

PLATFORM_ALIASES = {
    'facebook': 'Facebook', 'แอปฟ้า': 'Facebook', 'instagram': 'Instagram', 'แอปชมพู': 'Instagram',
    'youtube': 'YouTube', 'tiktok': 'TikTok', 'ติ๊กต็อก': 'TikTok', '(x) twitter': 'X', 'twitter': 'X',
    'x': 'X', 'twitch': 'Twitch', 'shopee': 'Shopee', 'kick.com': 'Kick', 'kick': 'Kick',
    'line': 'LINE', 'roblox': 'Roblox', 'zepeto': 'Zepeto', 'joylada': 'Joylada', 'cookie run': 'Cookie Run',
    'seo': 'Web', 'all-in-one traffic': 'Web',
}
POLICY_HOSTS = {
    'Facebook': {'facebook.com', 'www.facebook.com', 'transparency.meta.com'},
    'Instagram': {'help.instagram.com', 'transparency.meta.com'},
    'YouTube': {'support.google.com', 'www.youtube.com'}, 'TikTok': {'www.tiktok.com', 'support.tiktok.com'},
    'X': {'help.x.com'}, 'Twitch': {'safety.twitch.tv', 'help.twitch.tv'},
    'Shopee': {'help.shopee.co.th', 'seller.shopee.co.th'}, 'Kick': {'kick.com', 'help.kick.com'},
    'LINE': {'terms.line.me', 'help.line.me'}, 'Roblox': {'en.help.roblox.com', 'about.roblox.com'},
    'Zepeto': {'support.zepeto.me'}, 'Joylada': {'www.joylada.com'},
}
ENGAGEMENT = re.compile(
    r'เพิ่ม\s*(?:ยอด|วิว|คอมเมนต์|(?:ผู้)?ติดตาม|คนเข้า|บันทึก|ไล[ค์ก์]+|แชร์|ซับ|รี(?:ทวีต|โพส[ต์]*))|'
    r'ป[ั๊้]+ม|โคลน/บอท|ห้ามสั่งซื้อ|เอาไว้ทดสอบ|กดที่นี่!\s*เพื่อเลือก(?:หมวดหมู่)?บริการ|'
    r'\b(?:likes?|followers?|subscribers?|views?|comments?|shares?|saves?|bookmarks?|reactions?|retweets?|'
    r'watch[ -]?time|web traffic|bot traffic|fake engagement|engagement boost|impressions?)\b', re.I,
)
SOURCE_FIELDS = ('type', 'rate', 'currency', 'description', 'unit', 'rate_unit', 'min', 'max', 'refill', 'cancel')
SELECT_ROWS = """SELECT d.external_id, d.name AS source_name, d.category AS source_category,
    d.imported, d.payload, d.available, c.state, c.version, c.name, c.platform, c.category,
    c.description, c.price, c.rate_unit, c.policy_url, c.review_note, c.reviewed_at, c.reviewer, c.is_fixture
    FROM provider_drafts d LEFT JOIN social_catalog c USING (external_id)"""


class CatalogEdit(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    version: str = Field(pattern=r'^[0-9a-f]{64}$')
    name: str = Field(min_length=1, max_length=160)
    category: str = Field(min_length=1, max_length=100)
    platform: str = Field(min_length=1, max_length=30)
    description: str = Field(min_length=1, max_length=1000)
    price: int | None = Field(default=None, strict=True, ge=1, le=10000000)
    markup_bps: int | None = Field(default=None, strict=True, ge=0, le=100000)
    rate_unit: int | None = Field(default=None, strict=True, ge=1, le=1000000)

    @model_validator(mode='after')
    def validate_price_input(self):
        if (self.price is not None or self.markup_bps is not None) != (self.rate_unit is not None):
            raise ValueError('A selling price or markup requires a rate unit')
        return self


class StatusChange(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    version: str = Field(pattern=r'^[0-9a-f]{64}$')
    action: Literal['approve', 'publish', 'disable', 'restrict', 'reject', 'draft']
    policy_url: HttpUrl | None = None
    note: str | None = Field(default=None, min_length=10, max_length=1000)


def source_platform(category: str) -> str:
    label = unicodedata.normalize('NFKC', category.split(' - ', 1)[0]).casefold().removeprefix('new ').strip()
    return PLATFORM_ALIASES.get(label, 'Other')


def valid_policy_url(value: object, platform: str) -> bool:
    if not value or platform not in POLICY_HOSTS:
        return False
    try:
        parsed = urlsplit(str(value))
        port = parsed.port
    except ValueError:
        return False
    return (parsed.scheme == 'https' and parsed.hostname in POLICY_HOSTS[platform]
            and parsed.username is None and parsed.password is None and port in (None, 443)
            and bool(parsed.path and parsed.path != '/'))


def has_publication_evidence(row: RowMapping) -> bool:
    note = row.get('review_note')
    return (bool(row.get('reviewer')) and row.get('reviewed_at') is not None
            and isinstance(note, str) and len(note.strip()) >= 10
            and source_platform(row['source_category']) == row['platform']
            and valid_policy_url(row.get('policy_url'), row['platform']))


def restricted_engagement_text(*values: object) -> bool:
    text = ' '.join(str(value or '') for value in values)
    return bool(ENGAGEMENT.search(unicodedata.normalize('NFKC', unescape(text))))


def restriction(row: RowMapping, fields: dict) -> str | None:
    if restricted_engagement_text(
        row['source_name'], row['source_category'], fields.get('description'), fields.get('type'),
    ):
        return 'สัญญาณการเพิ่มตัวชี้วัดหรือรายการสำหรับทดสอบ'
    return None


def provider_cost_satang(fields: dict, retail_unit: int | None) -> Fraction | None:
    source_unit = str(fields.get('rate_unit'))
    # A denomination on the balance is independent of a catalog rate. Match the
    # service's explicit pricing quantity without interpreting free-form unit text.
    if (fields.get('currency') != 'THB' or not re.fullmatch(r'[0-9]{1,7}', source_unit)
            or int(source_unit) != retail_unit):
        return None
    try:
        return Fraction(provider_payload.decimal_text(fields.get('rate'))) * 100
    except ValueError:
        return None


def verified_price(fields: dict, price: int | None, rate_unit: int | None) -> bool:
    cost = provider_cost_satang(fields, rate_unit)
    return price is not None and cost is not None and price >= cost


def quantity_range(fields: dict) -> tuple[int, int] | None:
    if fields.get('type') != 'Default':
        return None
    bounds = [str(fields.get(key)) for key in ('min', 'max')]
    if not all(re.fullmatch(r'[0-9]{1,10}', bound) for bound in bounds):
        return None
    minimum, maximum = map(int, bounds)
    return (minimum, maximum) if 1 <= minimum <= maximum <= 2147483647 else None


def version_for(row: RowMapping) -> str:
    return hashlib.sha256(json.dumps([row['external_id'], row['payload'], row['available'],
                                     row['imported'].isoformat(), row['version']]).encode()).hexdigest()


def staff_view(row: RowMapping) -> dict:
    fields = json.loads(row['payload'])
    blocked = restriction(row, fields)
    state = 'Restricted' if blocked else row['state'] or 'Draft'
    compliance = 'Unreviewed'
    if state == 'Restricted':
        compliance = 'Restricted'
    elif state in ('Approved', 'Published') and has_publication_evidence(row):
        compliance = 'Compliant'
    return {
        'external_id': row['external_id'], 'source_name': row['source_name'], 'source_category': row['source_category'],
        'suggested_platform': source_platform(row['source_category']), 'available': bool(row['available']),
        'imported': row['imported'], 'state': state, 'restriction': blocked, 'version': version_for(row),
        'compliance': compliance,
        'pricing_verified': verified_price(fields, row['price'], row['rate_unit']),
        'fields': {key: fields[key] for key in SOURCE_FIELDS if key in fields},
        **{key: row[key] for key in ('name', 'category', 'platform', 'description', 'price', 'rate_unit',
                                     'policy_url', 'review_note', 'reviewed_at', 'reviewer', 'is_fixture')},
    }


def catalog_row(db: Connection, service_id: str, *, lock=False) -> RowMapping:
    query = SELECT_ROWS + ' WHERE d.external_id=:id' + (' FOR UPDATE OF d' if lock else '')
    row = db.execute(text(query), {'id': service_id}).mappings().first()
    if row is None:
        raise HTTPException(404, 'ไม่พบรหัสบริการในข้อมูลนำเข้า')
    # Read the overlay again after acquiring the common import/edit lock.
    return catalog_row(db, service_id) if lock else row


def detail(db: Connection, row: RowMapping) -> dict:
    params = {'id': row['external_id']}
    history = db.execute(text('''SELECT price,rate_unit,actor_id,created FROM social_catalog_prices
        WHERE external_id=:id ORDER BY id DESC'''), params).mappings()
    source_history = db.execute(text('''WITH changes AS (
            SELECT id AS sync_id,created,jsonb_extract_path(
                CASE WHEN pg_input_is_valid(summary,'jsonb') THEN CAST(summary AS jsonb) END,
                'rate_changes',:id
            ) AS change
            FROM provider_sync_log WHERE action='services' AND outcome='ok' AND summary IS NOT NULL
        )
        SELECT sync_id,created,change FROM changes WHERE change IS NOT NULL ORDER BY sync_id DESC LIMIT 50'''),
        params).mappings()
    return {**staff_view(row), 'history': [dict(entry) for entry in history],
            'source_price_history': [dict(entry) for entry in source_history]}


def rejection_enabled(db: Connection) -> bool:
    return db.scalar(text('SELECT version_num FROM alembic_version')) == SOCIAL_REJECTION_REVISION


@router.get('')
def list_catalog(request: Request):
    with marketplace(request, staff=True) as (db, actor):
        if not {'catalog', 'publish'}.intersection(actor['permissions']):
            raise HTTPException(403, 'บัญชีนี้ไม่มีสิทธิ์ดูแค็ตตาล็อก')
        rows = db.execute(text(SELECT_ROWS + ' ORDER BY d.category,d.name,d.external_id')).mappings()
        services = [staff_view(row) for row in rows]
        active = [row for row in services if row['available']]
        counts = Counter(row['state'] for row in active)
        eligible = sum(row['compliance'] == 'Compliant' for row in active)
        catalog_visible = len(public_services(db, request=request))
        return {'services': services, 'summary': {'imported': len(services), 'available': len(active),
                'rejection_enabled': rejection_enabled(db),
                'categories': len({row['source_category'] for row in active}),
                'screened': len(active), 'reviewed': sum(row['reviewer'] is not None for row in active),
                'eligible': eligible,
                'catalog_visible': catalog_visible,
                'pending': counts['Draft'], 'approved': counts['Approved'],
                'published': counts['Published'], 'rejected': counts['Rejected'],
                # Disabled rows can also be unavailable at the provider. Keep
                # their workflow count independent of the active-only buckets.
                'disabled': sum(row['state'] == 'Disabled' for row in services),
                'restricted': counts['Restricted'], 'held': len(active) - eligible,
                'states': dict(counts)}}


@router.get('/{service_id}')
def get_catalog_service(request: Request, service_id: str):
    with marketplace(request, staff=True) as (db, actor):
        if not {'catalog', 'publish'}.intersection(actor['permissions']):
            raise HTTPException(403, 'บัญชีนี้ไม่มีสิทธิ์ดูแค็ตตาล็อก')
        return detail(db, catalog_row(db, service_id))


@router.post('/{service_id}')
def edit_catalog(request: Request, service_id: str, body: CatalogEdit):
    with marketplace(request, permission='catalog') as (db, user):
        if body.markup_bps is not None and body.markup_bps < read_values(db)['minimum_markup_bps']:
            raise HTTPException(422, 'Markup ต่ำกว่าค่าขั้นต่ำของร้าน')
        row = catalog_row(db, service_id, lock=True)
        if body.version != version_for(row):
            raise HTTPException(409, 'ข้อมูลเปลี่ยนแล้ว กรุณาเปิดบริการใหม่ก่อนบันทึก')
        if body.platform not in {*PLATFORM_ALIASES.values(), 'Other'}:
            raise HTTPException(422, 'เลือกแพลตฟอร์มจากรายการ')
        fields = json.loads(row['payload'])
        price = body.price
        if body.markup_bps is not None:
            cost = provider_cost_satang(fields, body.rate_unit)
            if cost is None:
                raise HTTPException(409, 'ต้องยืนยันต้นทุนเป็น THB และใช้หน่วยราคาตรงกับ Provider ก่อนคำนวณ Markup')
            price = ceil(cost * (10000 + body.markup_bps) / 10000)
            if not 1 <= price <= 10_000_000:
                raise HTTPException(422, 'ราคาที่คำนวณเกินช่วงที่รองรับ')
        content_changed = any(getattr(body, key) != row[key] for key in ('name', 'platform', 'category', 'description'))
        priced = (price, body.rate_unit) != (row['price'], row['rate_unit'])
        if not content_changed and not priced:
            return detail(db, row)
        if priced and price is not None and not verified_price(fields, price, body.rate_unit):
            raise HTTPException(409, 'ราคาขายต้องอ้างอิงต้นทุน THB และหน่วยที่ยืนยันแล้ว และไม่ต่ำกว่าต้นทุน')
        state = row['state'] or 'Draft'
        reset_review = state in ('Approved', 'Published')
        state = 'Draft' if reset_review else state
        db.execute(text('INSERT INTO social_catalog(external_id) VALUES(:id) ON CONFLICT DO NOTHING'), {'id': service_id})
        db.execute(text('''UPDATE social_catalog SET state=:state,name=:name,platform=:platform,category=:category,
                description=:description,price=:price,rate_unit=:rate_unit,version=version+1,
                policy_url=CASE WHEN :reset THEN NULL ELSE policy_url END,
                review_note=CASE WHEN :reset THEN NULL ELSE review_note END,
                reviewer=CASE WHEN :reset THEN NULL ELSE reviewer END,
                reviewed_at=CASE WHEN :reset THEN NULL ELSE reviewed_at END WHERE external_id=:id'''),
                   {**body.model_dump(), 'price': price, 'id': service_id, 'state': state, 'reset': reset_review})
        updated = catalog_row(db, service_id)
        if priced and price is not None:
            db.execute(text('''INSERT INTO social_catalog_prices(external_id,price,rate_unit,actor_id)
                VALUES(:id,:price,:unit,:actor)'''), {'id': service_id, 'price': price, 'unit': body.rate_unit, 'actor': user['id']})
        _audit(db, user['id'], 'social_catalog_edit', service_id)
        return detail(db, updated)


def ensure_eligible(row: RowMapping):
    fields = json.loads(row['payload'])
    if not row['available'] or restriction(row, fields) or row['state'] == 'Restricted':
        raise HTTPException(409, 'รายการถูกจำกัดหรือไม่อยู่ในข้อมูล Provider ล่าสุด')
    if any(row[key] is None for key in ('name', 'platform', 'category', 'description')):
        raise HTTPException(409, 'บันทึกข้อมูลสาธารณะก่อนตรวจ')
    inferred = source_platform(row['source_category'])
    if inferred != row['platform'] or inferred not in POLICY_HOSTS:
        raise HTTPException(409, 'ยังยืนยันแพลตฟอร์มจากแหล่งต้นทางไม่ได้')
    content = ' '.join(row[key] for key in ('name', 'category', 'description'))
    key = server.provider_key()
    if (key and key in content) or ENGAGEMENT.search(unicodedata.normalize('NFKC', unescape(content))) or (
        not fixture_mode() and synthetic(content, row['source_name'], row['source_category'])
    ):
        raise HTTPException(409, 'รายละเอียดมีสัญญาณของบริการจำกัดหรือข้อมูลทดสอบ')
    if quantity_range(fields) is None:
        raise HTTPException(409, 'ข้อมูลประเภทหรือช่วงจำนวนยังไม่รองรับการเผยแพร่')


@router.post('/{service_id}/status')
def change_status(request: Request, service_id: str, body: StatusChange):
    with marketplace(request, permission='publish' if body.action in ('approve', 'publish') else 'catalog') as (db, user):
        row = catalog_row(db, service_id, lock=True)
        if body.version != version_for(row):
            raise HTTPException(409, 'ข้อมูลเปลี่ยนแล้ว กรุณาเปิดบริการใหม่ก่อนบันทึก')
        states = {'approve': 'Approved', 'publish': 'Published', 'disable': 'Disabled', 'restrict': 'Restricted',
                  'reject': 'Rejected', 'draft': 'Draft'}
        state = states[body.action]
        policy = row['policy_url'] if state == 'Published' else None
        note = row['review_note'] if state == 'Published' else body.note
        reviewer = row['reviewer'] if state == 'Published' else user['id'] if state in ('Approved', 'Restricted', 'Rejected') else None
        if state in ('Approved', 'Published'):
            ensure_eligible(row)
            editor = db.scalar(text("""SELECT actor_id FROM audit_log WHERE action='social_catalog_edit'
                AND subject=:id ORDER BY id DESC LIMIT 1"""), {'id': service_id})
            if editor == user['id'] and not (fixture_mode() and not native_preview() and user['is_owner']):
                raise HTTPException(403, 'ผู้แก้ไขฉบับร่างและผู้อนุมัติต้องเป็นคนละบัญชี')
        if state == 'Approved':
            url = body.policy_url
            if row['state'] != 'Draft' or not body.note or not url or not valid_policy_url(url, row['platform']):
                raise HTTPException(409, 'อนุมัติได้จาก Draft พร้อมลิงก์นโยบายโดยตรงและหลักฐานวิธีส่งมอบ')
            policy = str(url)
        if state == 'Published' and (row['state'] != 'Approved' or (row['is_fixture'] and not fixture_mode())):
            raise HTTPException(409, 'ต้องผ่านการอนุมัติก่อนเผยแพร่')
        if state == 'Restricted' and not body.note:
            raise HTTPException(409, 'ระบุเหตุผลที่จำกัดบริการ')
        if state == 'Rejected':
            if not rejection_enabled(db):
                raise HTTPException(409, 'ยังใช้การปฏิเสธบริการไม่ได้จนกว่า Migration จะเสร็จ')
            if row['state'] not in ('Draft', 'Approved') or not body.note:
                raise HTTPException(409, 'ปฏิเสธได้เฉพาะรายการรอตรวจหรืออนุมัติแล้ว พร้อมระบุเหตุผล')
        db.execute(text('INSERT INTO social_catalog(external_id) VALUES(:id) ON CONFLICT DO NOTHING'), {'id': service_id})
        db.execute(text('''UPDATE social_catalog SET state=:state,policy_url=:policy,review_note=:note,reviewer=:reviewer,
            reviewed_at=CASE WHEN :state='Published' THEN reviewed_at
                WHEN CAST(:reviewer AS bigint) IS NOT NULL THEN now() ELSE NULL END,
            is_fixture=is_fixture OR :fixture,version=version+1 WHERE external_id=:id'''),
                   {'id': service_id, 'state': state, 'policy': policy, 'note': note, 'reviewer': reviewer,
                    'fixture': fixture_mode() and state == 'Approved'})
        _audit(db, user['id'], 'social_catalog_' + body.action, service_id)
        return detail(db, catalog_row(db, service_id))


def matches_host_source(fields: dict, external_id: str, hashes: dict) -> bool:
    return fields.get('service') == external_id and hashes.get(external_id) == hashlib.sha256(
        json.dumps(fields, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def public_services(db: Connection, *, request=None) -> list[dict]:
    if not market_enabled(db, 'social'):
        return []
    preview = native_preview(request)
    fixtures = fixture_mode() and not preview
    # Even an approved QA entry must match the exact validated source payload.
    # QA review never removes the fixture flag or grants publication outside QA.
    hashes = db.scalar(text("""SELECT summary::jsonb->'source_hashes' FROM provider_sync_log
        WHERE action='services' AND outcome='ok' AND ((:qa AND summary::jsonb->>'origin'='qa-host-read')
           OR (NOT :qa AND summary::jsonb->>'origin' IN ('cli','manual','scheduled','admin_schedule')))
        AND summary::jsonb->>'complete'='true' ORDER BY id DESC LIMIT 1"""), {'qa':preview}) if not fixtures else None
    if not fixtures and (not isinstance(hashes, dict) or not hashes):
        return []
    published = db.execute(text("""SELECT d.external_id,d.name AS source_name,d.category AS source_category,d.imported,d.payload,d.available,
        c.state,c.version,c.name,c.platform,COALESCE(mm.category,c.category) AS category,c.description,c.price,c.rate_unit,
        c.policy_url,c.review_note,c.reviewed_at,c.reviewer,c.is_fixture,
        COALESCE(mm.featured,false) AS merchandising_featured
        FROM provider_drafts d LEFT JOIN social_catalog c USING(external_id)
        LEFT JOIN market_merchandising mm ON mm.entity_type='social_service' AND mm.entity_id=d.external_id
        WHERE d.available=1 AND c.state='Published' AND (:fixture OR NOT c.is_fixture) AND """ + visibility_predicate('social_service', 'd.external_id') +
        " ORDER BY mm.sort_order NULLS FIRST,c.platform,COALESCE(mm.category,c.category),c.name,d.external_id"),
                           {'fixture': fixtures or preview}).mappings()
    services = []
    key = server.provider_key()
    for row in published:
        if not (fixtures and row['is_fixture']) and not has_publication_evidence(row):
            continue
        try:
            fields = json.loads(row['payload'])
        except (TypeError, ValueError):
            continue
        if not isinstance(fields, dict):
            continue
        if not fixtures and not matches_host_source(fields, row['external_id'], hashes):
            continue
        quantities = quantity_range(fields)
        if (quantities is None or restriction(row, fields)
                or restricted_engagement_text(row['name'], row['category'], row['description'])
                or (not fixtures and synthetic(row['name'], row['category'], row['description']))
                or (key and any(key in row[field] for field in ('name', 'category', 'description')))):
            continue
        minimum, maximum = quantities
        priced = verified_price(fields, row['price'], row['rate_unit'])
        services.append({'id': row['external_id'], 'service_id': row['external_id'], 'source': '24social',
                         'available': True, 'minimum': minimum, 'maximum': maximum, 'service_type': fields['type'],
                         'catalog_visible': True, 'pricing_verified': priced, 'purchasable': False,
                         'price': row['price'] if priced else None, 'rate_unit': row['rate_unit'] if priced else None,
                         'unit': str(row['rate_unit']) + ' หน่วย' if priced else None,
                         'featured': bool(row['merchandising_featured']),
                         **{key: row[key] for key in ('name', 'category', 'platform', 'description')}})
    return services
