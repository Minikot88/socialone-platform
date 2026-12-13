"""Admin-reviewed image metadata; no arbitrary remote fetch or implied image licence."""
import json
import os
import re
from base64 import b64decode
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, HttpUrl
from sqlalchemy import Text, cast, column, select, table, text

from app.api.v1.market_access import marketplace
from app.api.v1.shop import _audit
from app.game_content import asset_url, manual_reference
from app.publication import fixture_mode
from app.source_media import MEDIA_TARGET_SQL, image_quality
from app.support_images import normalize_support_image

router = APIRouter(prefix='/api/v1/market/staff/assets', tags=['Asset management'])
media_router = APIRouter(prefix='/api/v1/media', tags=['Media'])
MAX_UPLOAD_BYTES = 1_048_576
MEDIA_ROOT = Path(os.environ.get('SOCIALONE_MEDIA_DIR', Path(__file__).resolve().parents[4] / 'data' / 'media')).resolve()


def _upload_metadata(request: Request) -> 'Asset':
    try:
        encoded = request.headers['x-asset-metadata']
        if len(encoded) > 16_384:
            raise ValueError
        raw = b64decode(encoded, validate=True)
        if len(raw) > 12_288:
            raise ValueError
        meta = json.loads(raw)
        return Asset(**{**meta, 'url': 'https://local.invalid/pending', 'status': 'pending',
                       'provenance': 'owner', 'usage_scope': 'unverified'})
    except Exception:
        raise HTTPException(422, 'ข้อมูลภาพไม่ครบหรือไม่ถูกต้อง') from None


def _validated_image(data: bytes, declared: str) -> tuple[bytes, str]:
    if not data or len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413 if data else 422, 'ไฟล์ว่างหรือมีขนาดเกิน 1 MiB')
    mime_ext = {'image/png': 'png', 'image/jpeg': 'jpg'}
    ext = mime_ext.get(declared.lower())
    if not ext:
        raise HTTPException(415, 'รองรับเฉพาะ PNG และ JPEG')
    from base64 import b64encode
    try:
        normalized = b64decode(normalize_support_image('upload.' + ext, b64encode(data).decode('ascii')), validate=True)
    except ValueError:
        raise HTTPException(415, 'ชนิด MIME ไม่ตรงกับไฟล์ภาพหรือไฟล์เสียหาย') from None
    return normalized, ('image/png' if ext == 'png' else 'image/jpeg')


def _local_upload_url(value: str, request: Request) -> str | None:
    try:
        parsed = urlsplit(value)
        if (parsed.scheme not in ('http', 'https') or parsed.netloc != request.headers.get('host')
                or parsed.query or parsed.fragment or parsed.username or parsed.password):
            return None
        match = re.fullmatch(r'/api/v1/media/([0-9a-f]{32}\.(?:png|jpg))', parsed.path, re.ASCII)
        return f'/api/v1/media/{match.group(1)}' if match else None
    except ValueError:
        return None


@contextmanager
def _cleanup_file_on_error():
    state: dict[str, Path | None] = {'path': None}
    try:
        yield state
    except BaseException:
        if state['path'] is not None:
            state['path'].unlink(missing_ok=True)
        raise


class Asset(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    entity: Literal['game', 'package', 'product', 'article', 'promotion']
    reference: str = Field(min_length=1, max_length=80)
    role: Literal['cover', 'icon', 'banner', 'gallery', 'logo', 'character', 'screenshot', 'package', 'currency']
    url: HttpUrl
    alt: str = Field(min_length=3, max_length=180)
    source_url: HttpUrl
    license_note: str = Field(min_length=10, max_length=1000)
    status: Literal['pending', 'approved', 'disabled']
    owner_name: str = Field(default='', max_length=180)
    rights_url: str = Field(default='', max_length=1000)
    usage_scope: Literal['unverified', 'commercial', 'editorial'] = 'unverified'
    provenance: Literal['unverified', 'official', 'owner'] = 'unverified'
    rights_checked_at: AwareDatetime | None = None
    rights_expires_at: AwareDatetime | None = None


@router.get('')
def list_assets(request: Request, asset_id: int = 0):
    with marketplace(request, permission='catalog') as (db, _):
        rows = db.execute(text(MEDIA_TARGET_SQL),
                          {'id': asset_id}).mappings()
        assets = []
        for row in rows:
            item = dict(row)
            quality = image_quality(item, target_exists=item.pop('target_exists'),
                                    target_eligible=item.pop('target_eligible'))
            item['quality'] = quality
            assets.append(item)
        return {'assets': assets, 'verified_art_count': sum(row['quality']['is_genuine_art'] for row in assets)}


@router.post('/upload')
async def upload_asset(request: Request):
    length = request.headers.get('content-length')
    if length and (not length.isdecimal() or int(length) > MAX_UPLOAD_BYTES):
        raise HTTPException(413, 'ไฟล์มีขนาดเกิน 1 MiB')
    body = _upload_metadata(request)
    if not manual_reference(str(body.source_url)):
        raise HTTPException(422, 'URL ต้นทางต้องเป็น HTTPS จากโดเมนสาธารณะ')
    with _cleanup_file_on_error() as file_state:
        with marketplace(request, permission='catalog') as (db, user):
            tables = {'game': ('game_products', 'id'), 'package': ('game_packages', 'id'),
                      'product': ('shop_products', 'id'), 'article': ('market_articles', 'slug'),
                      'promotion': ('market_articles', 'slug')}
            table_name, key = tables[body.entity]
            entity_table = table(table_name, column(key))
            if not db.scalar(select(1).select_from(entity_table).where(cast(entity_table.c[key], Text) == body.reference)):
                raise HTTPException(404, 'ไม่พบรายการที่ใช้รูปภาพ')
            chunks = bytearray()
            async for chunk in request.stream():
                if len(chunks) + len(chunk) > MAX_UPLOAD_BYTES:
                    raise HTTPException(413, 'ไฟล์มีขนาดเกิน 1 MiB')
                chunks.extend(chunk)
            data = bytes(chunks)
            normalized, media_type = _validated_image(data, request.headers.get('content-type', ''))
            if len(normalized) > MAX_UPLOAD_BYTES:
                raise HTTPException(413, 'ไฟล์ที่ประมวลผลมีขนาดเกิน 1 MiB')
            MEDIA_ROOT.mkdir(parents=True, exist_ok=True)
            name = uuid4().hex + ('.png' if media_type == 'image/png' else '.jpg')
            path = MEDIA_ROOT / name
            file_state['path'] = path
            with path.open('xb') as handle:
                handle.write(normalized)
                handle.flush()
                os.fsync(handle.fileno())
            url = f'/api/v1/media/{name}'
            aid = db.scalar(text("""INSERT INTO media_assets(entity,reference,role,url,alt,source_url,license_note,status,reviewed_by,
                    owner_name,rights_url,usage_scope,provenance)
                VALUES(:entity,:reference,:role,:url,:alt,:source_url,:license_note,'pending',:actor,
                    :owner_name,'','unverified','owner') RETURNING id"""),
                {**body.model_dump(mode='json'), 'url': url, 'actor': user['id']})
            _audit(db, user['id'], 'media_asset_upload_pending', aid)
            return {'id': aid, 'url': url, 'status': 'pending', 'media_type': media_type}


@router.get('/{filename}/preview')
def preview_upload(request: Request, filename: str):
    if not re.fullmatch(r'[0-9a-f]{32}\.(?:png|jpg)', filename, re.ASCII):
        raise HTTPException(404, 'ไม่พบภาพ')
    with marketplace(request, permission='catalog') as (db, _):
        url = f'/api/v1/media/{filename}'
        if not db.scalar(text("SELECT 1 FROM media_assets WHERE url=:url"), {'url': url}):
            raise HTTPException(404, 'ไม่พบภาพ')
        path = MEDIA_ROOT / filename
        if not path.is_file() or path.is_symlink():
            raise HTTPException(404, 'ไม่พบภาพ')
        return FileResponse(path, media_type='image/png' if filename.endswith('.png') else 'image/jpeg',
                            headers={'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'})


@media_router.get('/{filename}', include_in_schema=False)
def public_media(request: Request, filename: str):
    if not re.fullmatch(r'[0-9a-f]{32}\.(?:png|jpg)', filename, re.ASCII):
        raise HTTPException(404, 'ไม่พบภาพ')
    url = f'/api/v1/media/{filename}'
    with marketplace(request, public=True) as (db, _):
        allowed = db.scalar(text("""SELECT 1 FROM media_assets WHERE url=:url AND status='approved'
            AND (usage_scope='commercial' OR (entity='article' AND usage_scope='editorial'))
            AND provenance IN ('official','owner') AND length(trim(owner_name))>=2
            AND length(trim(license_note))>=10 AND rights_url<>'' AND rights_checked_at<=now()
            AND (rights_expires_at IS NULL OR rights_expires_at>now()) AND http_status=200
            AND media_type LIKE 'image/%' AND health_checked_at>=now()-interval '7 days'"""), {'url': url})
        if not allowed:
            raise HTTPException(404, 'ไม่พบภาพ')
        path = MEDIA_ROOT / filename
        if not path.is_file() or path.is_symlink():
            raise HTTPException(404, 'ไม่พบภาพ')
        return FileResponse(path, media_type='image/png' if filename.endswith('.png') else 'image/jpeg',
                            headers={'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'})


@router.post('/{asset_id}/check')
def check_asset(request: Request, asset_id: int):
    with marketplace(request, permission='catalog') as (db, _):
        if not db.scalar(text('SELECT 1 FROM media_assets WHERE id=:id'), {'id': asset_id}):
            raise HTTPException(404, 'ไม่พบภาพ')
        from app.workers.celery_app import celery_app
        task = celery_app.send_task('socialone.game_asset_health', kwargs={'asset_id': asset_id})
        return {'queued': True, 'task_id': task.id}


@router.post('')
def save_asset(request: Request, body: Asset):
    with marketplace(request, permission='catalog') as (db, user):
        local_url = _local_upload_url(str(body.url), request)
        if not asset_url(str(body.url)) and not (local_url and db.scalar(
                text('SELECT 1 FROM media_assets WHERE url=:url'), {'url': local_url})):
            raise HTTPException(422, 'ใช้ภาพ HTTPS จาก Provider หรือ Official CDN ที่อนุญาตเท่านั้น')
        if not manual_reference(str(body.source_url)):
            raise HTTPException(422, 'URL ต้นทางต้องเป็น HTTPS จากโดเมนสาธารณะ')
        if body.rights_url and not manual_reference(str(body.rights_url)):
            raise HTTPException(422, 'URL หลักฐานสิทธิ์ไม่ถูกต้อง')
        if body.provenance != 'unverified' and (len(body.owner_name.strip()) < 2 or body.rights_checked_at is None):
            raise HTTPException(422, 'ระบุเจ้าของและเวลาตรวจสิทธิ์ก่อนเลือกที่มาที่ตรวจแล้ว')
        if body.rights_checked_at and body.rights_checked_at > datetime.now(UTC):
            raise HTTPException(422, 'เวลาตรวจสิทธิ์ต้องไม่อยู่ในอนาคต')
        if body.rights_checked_at and body.rights_expires_at and body.rights_expires_at <= body.rights_checked_at:
            raise HTTPException(422, 'วันหมดสิทธิ์ต้องอยู่หลังวันตรวจสิทธิ์')
        if body.status == 'approved' and not (fixture_mode() and user['is_owner']):
            raise HTTPException(409, 'บันทึกรูปเป็นฉบับร่างและส่งตรวจจาก Admin Center')
        tables = {'game': ('game_products', 'id'), 'package': ('game_packages','id'), 'product': ('shop_products', 'id'),
                  'article': ('market_articles', 'slug'), 'promotion': ('market_articles', 'slug')}
        table_name, key = tables[body.entity]
        entity_table = table(table_name, column(key))
        if not db.scalar(select(1).select_from(entity_table).where(cast(entity_table.c[key], Text) == body.reference)):
            raise HTTPException(404, 'ไม่พบรายการที่ใช้รูปภาพ')
        params = {**body.model_dump(mode='json'), 'url': local_url or str(body.url), 'actor': user['id']}
        aid = db.scalar(text("""INSERT INTO media_assets(entity,reference,role,url,alt,source_url,license_note,status,reviewed_by,
                owner_name,rights_url,usage_scope,provenance,rights_checked_at,rights_expires_at)
            VALUES(:entity,:reference,:role,:url,:alt,:source_url,:license_note,:status,:actor,
                :owner_name,:rights_url,:usage_scope,:provenance,:rights_checked_at,:rights_expires_at)
            ON CONFLICT(entity,reference,role,url) DO UPDATE SET alt=excluded.alt,source_url=excluded.source_url,
                license_note=excluded.license_note,status=excluded.status,reviewed_by=excluded.reviewed_by,
                owner_name=excluded.owner_name,rights_url=excluded.rights_url,usage_scope=excluded.usage_scope,
                provenance=excluded.provenance,rights_checked_at=excluded.rights_checked_at,
                rights_expires_at=excluded.rights_expires_at,updated=now()
            RETURNING id"""), params)
        _audit(db, user['id'], 'media_asset_reviewed', aid)
        return {'id': aid, 'status': body.status}
