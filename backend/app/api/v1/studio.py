"""Permission checked CMS for editorial pages and campaign banners."""
import json
from contextlib import contextmanager
from datetime import UTC, datetime
from typing import Literal, get_args

from fastapi import APIRouter, HTTPException, Request
from psycopg.errors import UniqueViolation
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, HttpUrl
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.api.v1.market_access import marketplace
from app.game_content import asset_url, manual_reference

router = APIRouter(prefix='/api/v1/studio', tags=['Content studio'])
Kind = Literal['news', 'skin', 'event', 'promotion', 'faq', 'help', 'page', 'banner']
DataSource = Literal['MANUAL', 'SIMULATED']
LOCALES = {'th','en','zh-hans','zh-hant','ja','ko','id','ms','vi','es','pt','fr','de','ar'}


class StudioItem(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    id: int | None = Field(default=None, ge=1)
    slug: str = Field(min_length=1, max_length=100, pattern=r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
    kind: Kind
    title: str = Field(min_length=2, max_length=180)
    summary: str = Field(default='', max_length=500)
    body: str = Field(min_length=1, max_length=50000)
    image_url: HttpUrl | None = None
    image_alt: str = Field(default='', max_length=180)
    source_url: HttpUrl
    source_owner: str = Field(min_length=2, max_length=180)
    license_note: str = Field(min_length=10, max_length=1000)
    data_source: DataSource | None = None
    translations: dict[str, dict[str, str]] = Field(default_factory=dict)
    region: str = Field(default='', max_length=80)
    starts_at: AwareDatetime | None = None
    ends_at: AwareDatetime | None = None
    publish_at: AwareDatetime | None = None


class Transition(BaseModel):
    model_config = ConfigDict(extra='forbid')
    action: Literal['preview', 'review', 'approve_rights', 'publish', 'schedule', 'archive', 'rollback', 'promote']
    proof: str | None = Field(default=None, max_length=1000)


CONTENT_FIELDS = ('id','slug','kind','title','summary','body','image_url','image_alt','source_url','source_owner',
    'license_note','data_source','source_evidence','translations','region','starts_at','ends_at','publish_at','status','rights_verified','author_id',
                  'rights_reviewer_id','created_at','updated_at')


def _permission(account, name):
    if account['role'] != 'admin' or name not in account['permissions']:
        raise HTTPException(403, 'บัญชีนี้ไม่มีสิทธิ์จัดการเนื้อหา')


def _kind_permission(kind):
    return 'support' if kind in ('faq', 'help') else 'catalog'


def _content_permission(account, kind):
    _permission(account, _kind_permission(kind))


def _audit(db, actor, action, item_id):
    db.execute(text('INSERT INTO audit_log(actor_id,action,subject) VALUES (:actor,:action,:subject)'),
               {'actor': actor['id'], 'action': 'studio_' + action, 'subject': str(item_id)})


def _is_contributor(db, actor, item):
    if item['author_id'] == actor['id']:
        return True
    # Every successful draft save records its actor in the same transaction as the edit.
    return db.scalar(text("""SELECT EXISTS (SELECT 1 FROM audit_log
        WHERE actor_id=:actor AND action='studio_saved' AND subject=:item)"""),
        {'actor': actor['id'], 'item': str(item['id'])})


def _public_clause():
    return "status IN ('published','scheduled') AND rights_verified AND rights_reviewer_id IS NOT NULL AND content_origin='admin' AND data_source IN ('MANUAL','SIMULATED','VERIFIED_IMPORT') AND source_url LIKE 'https://%' AND length(trim(source_owner))>=2 AND length(trim(license_note))>=10 AND (data_source<>'VERIFIED_IMPORT' OR source_evidence LIKE 'https://%') AND publish_at<=now() AND (starts_at IS NULL OR starts_at<=now()) AND (ends_at IS NULL OR ends_at>now())"


@contextmanager
def _slug_conflict():
    try:
        yield
    except IntegrityError as error:
        if not isinstance(error.orig, UniqueViolation) or error.orig.diag.constraint_name != 'studio_items_slug_key':
            raise
        raise HTTPException(409, 'ชื่อ URL ของเนื้อหานี้ถูกใช้แล้ว') from None


@router.get('/items')
def list_items(request: Request):
    with marketplace(request, staff=True) as (db, account):
        kinds = [kind for kind in get_args(Kind) if _kind_permission(kind) in account['permissions']]
        if not kinds:
            raise HTTPException(403, 'ไม่มีสิทธิ์ดูแลเนื้อหา')
        rows = db.execute(text('SELECT * FROM studio_items WHERE kind=ANY(:kinds) ORDER BY updated_at DESC,id DESC LIMIT 300'),
                          {'kinds': kinds}).mappings()
        return {'items': [dict(row) for row in rows]}


@router.post('/items')
def save_item(request: Request, body: StudioItem):
    with marketplace(request, staff=True) as (db, account), _slug_conflict():
        _content_permission(account, body.kind)
        if not manual_reference(str(body.source_url)):
            raise HTTPException(422, 'URL แหล่งที่มาต้องเป็น HTTPS จากโดเมนสาธารณะ')
        if body.image_url and not asset_url(str(body.image_url)):
            raise HTTPException(422, 'ภาพต้องมาจาก CDN ทางการที่อนุญาต')
        if set(body.translations) - LOCALES or any(set(fields) - {'title','summary','body','image_alt'} for fields in body.translations.values()):
            raise HTTPException(422, 'ภาษา/ฟิลด์คำแปลไม่รองรับ')
        if any(len(value) > 50000 for fields in body.translations.values() for value in fields.values()):
            raise HTTPException(422, 'ข้อความคำแปลยาวเกินกำหนด')
        if body.ends_at and body.starts_at and body.ends_at <= body.starts_at:
            raise HTTPException(422, 'เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม')
        values = body.model_dump(mode='json', exclude={'id'})
        values['translations'] = json.dumps(body.translations, ensure_ascii=False)
        if body.id:
            existing = db.execute(text('SELECT * FROM studio_items WHERE id=:id FOR UPDATE'), {'id': body.id}).mappings().first()
            if existing is None:
                raise HTTPException(404, 'ไม่พบเนื้อหา')
            _content_permission(account, existing['kind'])
            if existing['kind'] != body.kind:
                raise HTTPException(403, 'เปลี่ยนประเภทเนื้อหาหลังสร้างไม่ได้')
            if body.data_source is not None and existing['data_source'] != body.data_source:
                raise HTTPException(409, 'เปลี่ยนที่มาผ่านการบันทึกร่างไม่ได้; ใช้ขั้นตอนส่งเสริมพร้อมหลักฐาน')
            if existing['source_evidence'] and str(body.source_url) != existing['source_url']:
                raise HTTPException(409, 'เปลี่ยนแหล่งที่มาหลังรับหลักฐานแล้วไม่ได้; สร้างฉบับร่างใหม่')
            snapshot = {field: existing[field] for field in CONTENT_FIELDS}
            db.execute(text("INSERT INTO studio_item_revisions(item_id,actor_id,action,snapshot) VALUES(:id,:actor,'save',CAST(:snapshot AS jsonb))"),
                       {'id': body.id, 'actor': account['id'], 'snapshot': json.dumps(snapshot, default=str)})
            values['data_source'] = existing['data_source']
            values['source_evidence'] = existing['source_evidence']
            result = db.execute(text("""UPDATE studio_items SET slug=:slug,kind=:kind,title=:title,summary=:summary,body=:body,
                image_url=:image_url,image_alt=:image_alt,source_url=:source_url,source_owner=:source_owner,license_note=:license_note,
                data_source=:data_source,source_evidence=:source_evidence,rights_verified=false,rights_reviewer_id=NULL,
                translations=CAST(:translations AS jsonb),region=:region,starts_at=:starts_at,ends_at=:ends_at,publish_at=:publish_at,updated_at=now()
                WHERE id=:id AND status='draft' RETURNING id"""), {**values, 'id': body.id}).scalar_one_or_none()
            if result is None:
                raise HTTPException(409, 'แก้ไขได้เฉพาะฉบับร่างที่ยังไม่ส่งตรวจ')
            item_id = result
        else:
            values['data_source'] = body.data_source or 'MANUAL'
            item_id = db.execute(text("""INSERT INTO studio_items(slug,kind,title,summary,body,image_url,image_alt,source_url,
                source_owner,license_note,data_source,translations,region,starts_at,ends_at,publish_at,author_id)
                VALUES(:slug,:kind,:title,:summary,:body,:image_url,:image_alt,:source_url,:source_owner,:license_note,
                :data_source,CAST(:translations AS jsonb),:region,:starts_at,:ends_at,:publish_at,:author) RETURNING id"""),
                {**values, 'author': account['id']}).scalar_one()
        _audit(db, account, 'saved', item_id)
        return {'id': item_id}


@router.get('/items/{item_id}/preview')
def preview_item(request: Request, item_id: int):
    with marketplace(request, staff=True) as (db, account):
        if not any(p in account['permissions'] for p in ('catalog','support')):
            raise HTTPException(403, 'ไม่มีสิทธิ์ดูแลเนื้อหา')
        row = db.execute(text('SELECT * FROM studio_items WHERE id=:id'), {'id': item_id}).mappings().first()
        if row is None:
            raise HTTPException(404, 'ไม่พบเนื้อหา')
        _content_permission(account, row['kind'])
        return {'item': dict(row), 'preview': True}


@router.get('/items/{item_id}/revisions')
def item_revisions(request: Request, item_id: int):
    """Return the assigned editor's version history for one CMS item."""
    with marketplace(request, staff=True) as (db, account):
        item = db.execute(text('SELECT id,kind FROM studio_items WHERE id=:id'), {'id': item_id}).mappings().first()
        if item is None:
            raise HTTPException(404, 'ไม่พบเนื้อหา')
        _content_permission(account, item['kind'])
        rows = db.execute(text("""SELECT actor_id,action,snapshot,created_at
            FROM studio_item_revisions WHERE item_id=:id ORDER BY id DESC LIMIT 50"""),
            {'id': item_id}).mappings()
        return {'revisions': [dict(row) for row in rows]}


@router.post('/items/{item_id}/transition')
def transition_item(request: Request, item_id: int, body: Transition):
    with marketplace(request, staff=True) as (db, account):
        row = db.execute(text('SELECT * FROM studio_items WHERE id=:id FOR UPDATE'), {'id': item_id}).mappings().first()
        if row is None:
            raise HTTPException(404, 'ไม่พบเนื้อหา')
        _content_permission(account, row['kind'])
        action = body.action
        if action == 'preview':
            return {'item': dict(row), 'preview': True}
        if action == 'review':
            if row['status'] != 'draft':
                raise HTTPException(409, 'ส่งตรวจได้เฉพาะฉบับร่าง')
            db.execute(text("UPDATE studio_items SET status='review',updated_at=now() WHERE id=:id"), {'id': item_id})
        elif action == 'approve_rights':
            _permission(account, 'publish')
            if row['status'] != 'review' or _is_contributor(db, account, row):
                raise HTTPException(409, 'ผู้ตรวจสิทธิ์ต้องเป็นผู้ดูแลอีกคนและรายการต้องอยู่ระหว่างตรวจ')
            db.execute(text('UPDATE studio_items SET rights_verified=true,rights_reviewer_id=:actor,updated_at=now() WHERE id=:id'),
                       {'actor': account['id'], 'id': item_id})
        elif action in ('publish', 'schedule'):
            _permission(account, 'publish')
            if row['status'] != 'review' or not row['rights_verified'] or _is_contributor(db, account, row):
                raise HTTPException(409, 'ต้องผ่านการตรวจเนื้อหาและสิทธิ์โดยผู้ตรวจคนอื่นก่อนเผยแพร่')
            if action == 'schedule' and (not row['publish_at'] or row['publish_at'] <= datetime.now(UTC)):
                raise HTTPException(422, 'กำหนดเวลาเผยแพร่ในอนาคต')
            status = 'scheduled' if action == 'schedule' else 'published'
            db.execute(text("""UPDATE studio_items SET status=:status,updated_at=now(),
                publish_at=CASE WHEN :immediate THEN now() ELSE publish_at END
                WHERE id=:id"""), {'status': status, 'immediate': action == 'publish', 'id': item_id})
        elif action == 'archive':
            _permission(account, 'publish')
            if row['status'] == 'archived':
                raise HTTPException(409, 'เนื้อหานี้ถูกเก็บถาวรแล้ว')
            db.execute(text("UPDATE studio_items SET status='archived',updated_at=now() WHERE id=:id"), {'id': item_id})
        elif action == 'promote':
            _permission(account, 'publish')
            proof = (body.proof or '').strip()
            if row['status'] != 'draft' or row['data_source'] != 'SIMULATED' or _is_contributor(db, account, row):
                raise HTTPException(409, 'ส่งเสริมจากข้อมูลจำลองได้เฉพาะฉบับร่างโดยผู้ตรวจคนอื่น')
            if not manual_reference(proof):
                raise HTTPException(422, 'ระบุ URL HTTPS สาธารณะที่เป็นหลักฐานต้นทาง')
            db.execute(text("""UPDATE studio_items SET data_source='MANUAL',source_evidence=:proof,
                status='draft',rights_verified=false,rights_reviewer_id=NULL,updated_at=now() WHERE id=:id"""),
                {'proof': proof, 'id': item_id})
        elif action == 'rollback':
            _permission(account, 'publish')
            if row['status'] != 'archived':
                raise HTTPException(409, 'กู้คืนได้เฉพาะเนื้อหาที่เก็บถาวร')
            revision = db.execute(text("""SELECT snapshot FROM studio_item_revisions
                WHERE item_id=:id AND action='archive' AND snapshot->>'status' <> 'archived'
                ORDER BY id DESC LIMIT 1"""), {'id': item_id}).scalar_one_or_none()
            if not revision or revision.get('status') not in ('published', 'scheduled') or not revision.get('rights_verified'):
                raise HTTPException(409, 'ไม่มีฉบับเผยแพร่ก่อนหน้าให้กู้คืน')
            db.execute(text("UPDATE studio_items SET status=:status,rights_verified=:rights,updated_at=now() WHERE id=:id"),
                       {'status': revision['status'], 'rights': revision['rights_verified'], 'id': item_id})
        snapshot = {field: row[field] for field in CONTENT_FIELDS}
        db.execute(text('INSERT INTO studio_item_revisions(item_id,actor_id,action,snapshot) VALUES(:id,:actor,:action,CAST(:snapshot AS jsonb))'),
                   {'id': item_id, 'actor': account['id'], 'action': action,
                    'snapshot': json.dumps(snapshot, default=str)})
        _audit(db, account, action, item_id)
        return {'ok': True, 'action': action}


def _localized(row, locale):
    item = dict(row)
    translations = item.pop('translations', {}) or {}
    translated = translations.get(locale if locale in LOCALES else 'th', {})
    for field in ('title','summary','body','image_alt'):
        if field in item and translated.get(field):
            item[field] = translated[field]
    return item


@router.get('/public/banners')
def public_banners(request: Request, locale: str = 'th'):
    with marketplace(request, public=True) as (db, _):
        rows = db.execute(text(f"SELECT slug,title,summary,image_url,image_alt,translations,data_source,publish_at,ends_at FROM studio_items WHERE kind='banner' AND {_public_clause()} ORDER BY publish_at DESC,id DESC LIMIT 20"))
        return {'items': [_localized(row, locale) for row in rows.mappings()]}


@router.get('/public/items')
def public_items(request: Request, kind: Literal['news','skin','event','promotion','faq','help','page'], locale: str = 'th'):
    with marketplace(request, public=True) as (db, _):
        rows = db.execute(text(f"SELECT slug,kind,title,summary,body,image_url,image_alt,translations,data_source,source_url,source_owner,region,starts_at,ends_at,publish_at FROM studio_items WHERE kind=:kind AND {_public_clause()} ORDER BY publish_at DESC,id DESC LIMIT 100"), {'kind': kind})
        return {'items': [_localized(row, locale) for row in rows.mappings()]}


@router.get('/public/{slug}')
def public_page(request: Request, slug: str, locale: str = 'th'):
    with marketplace(request, public=True) as (db, _):
        row = db.execute(text(f"SELECT slug,kind,title,summary,body,image_url,image_alt,translations,data_source,source_url,source_owner,region,starts_at,ends_at,publish_at FROM studio_items WHERE slug=:slug AND {_public_clause()}"), {'slug': slug}).mappings().first()
        if row is None:
            raise HTTPException(404, 'ไม่พบเนื้อหาที่เผยแพร่')
        return {'item': _localized(row, locale)}
