"""Reviewed, versioned business controls; settings are applied only to new activity."""
import json
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, StrictBool
from sqlalchemy import text

from app.api.v1.market_access import marketplace

router = APIRouter(prefix='/api/v1/admin-center', tags=['Business Settings'])


class Input(BaseModel):
    model_config = ConfigDict(extra='forbid')


class Settings(Input):
    minimum_markup_bps: int = Field(strict=True, ge=0, le=100_000)
    checkout_fee_bps: int = Field(strict=True, ge=0, le=2_000)
    checkin_points: int = Field(strict=True, ge=0, le=100)
    referral_points: int = Field(strict=True, ge=0, le=100)
    refund_window_hours: int = Field(strict=True, ge=1, le=720)
    notify_restock: StrictBool
    notify_new_products: StrictBool
    notify_price_changes: StrictBool
    notify_promotions: StrictBool
    notify_game_updates: StrictBool
    affiliate_enabled: StrictBool


def current_settings(db) -> dict:
    row = db.execute(text('SELECT settings,revision FROM business_settings WHERE id=1')).mappings().one()
    return {'settings': Settings.model_validate(row['settings']).model_dump(), 'revision': row['revision']}


def read_values(db) -> dict:
    """Read the last confirmed settings inside the caller's transaction."""
    return current_settings(db)['settings']


class Preview(Input):
    expected_revision: int = Field(strict=True, ge=1)
    settings: Settings


class Apply(Input):
    preview_id: UUID
    confirm: StrictBool


class Rollback(Input):
    audit_id: int = Field(strict=True, ge=1)
    expected_revision: int = Field(strict=True, ge=1)
    confirm: StrictBool


def _require_confirmation(confirm: bool):
    if not confirm:
        raise HTTPException(422, 'ยืนยันการเปลี่ยนแปลงก่อนบันทึก')


def _changes(old: dict, new: dict) -> list[dict]:
    return [{'field': key, 'before': old[key], 'after': value}
            for key, value in new.items() if old.get(key) != value]


@router.get('/business-settings')
def read_settings(request: Request):
    with marketplace(request, permission='finance') as (db, _actor):
        current = current_settings(db)
        audit = db.execute(text("""SELECT id,actor_id,previous_revision,revision,action,
            rollback_of,created_at FROM business_settings_audit ORDER BY id DESC LIMIT 20""")).mappings().all()
        return {**current, 'audit': [dict(row) for row in audit]}


@router.post('/business-settings/preview')
def preview_settings(request: Request, body: Preview):
    with marketplace(request, permission='finance') as (db, actor):
        current = current_settings(db)
        if current['revision'] != body.expected_revision:
            raise HTTPException(409, 'การตั้งค่าถูกเปลี่ยนแล้ว กรุณาโหลดใหม่')
        proposed = body.settings.model_dump()
        changes = _changes(current['settings'], proposed)
        if not changes:
            raise HTTPException(409, 'ไม่มีการเปลี่ยนแปลงให้บันทึก')
        preview_id = uuid4()
        db.execute(text("""INSERT INTO business_settings_previews(id,actor_id,expected_revision,settings,expires_at)
            VALUES(:id,:actor,:revision,CAST(:settings AS jsonb),now()+interval '10 minutes')"""), {
            'id': preview_id, 'actor': actor['id'], 'revision': body.expected_revision,
            'settings': json.dumps(proposed, separators=(',', ':')),
        })
        return {'preview_id': preview_id, 'expected_revision': body.expected_revision,
                'changes': changes, 'expires_in_seconds': 600}


@router.post('/business-settings')
def apply_settings(request: Request, body: Apply):
    _require_confirmation(body.confirm)
    with marketplace(request, permission='finance') as (db, actor):
        preview = db.execute(text('SELECT * FROM business_settings_previews WHERE id=:id FOR UPDATE'),
                             {'id': body.preview_id}).mappings().first()
        if preview is None or preview['actor_id'] != actor['id'] or preview['used_at'] is not None:
            raise HTTPException(409, 'การยืนยันหมดอายุหรือถูกใช้แล้ว กรุณาตรวจรายการใหม่')
        if db.scalar(text('SELECT :expiry<=now()'), {'expiry': preview['expires_at']}):
            raise HTTPException(409, 'การยืนยันหมดอายุ กรุณาตรวจรายการใหม่')
        current = db.execute(text('SELECT settings,revision FROM business_settings WHERE id=1 FOR UPDATE')).mappings().one()
        if current['revision'] != preview['expected_revision']:
            raise HTTPException(409, 'การตั้งค่าถูกเปลี่ยนแล้ว กรุณาตรวจรายการใหม่')
        proposed = Settings.model_validate(preview['settings']).model_dump()
        revision = current['revision'] + 1
        db.execute(text('UPDATE business_settings SET settings=CAST(:settings AS jsonb),revision=:revision,updated_by=:actor,updated_at=now() WHERE id=1'), {
            'settings': json.dumps(proposed, separators=(',', ':')), 'revision': revision, 'actor': actor['id'],
        })
        db.execute(text("""INSERT INTO business_settings_audit(actor_id,previous_revision,revision,action,previous_settings,next_settings)
            VALUES(:actor,:previous,:revision,'update',CAST(:old AS jsonb),CAST(:new AS jsonb))"""), {
            'actor': actor['id'], 'previous': current['revision'], 'revision': revision,
            'old': json.dumps(current['settings'], separators=(',', ':')),
            'new': json.dumps(proposed, separators=(',', ':')),
        })
        db.execute(text('UPDATE business_settings_previews SET used_at=now() WHERE id=:id'), {'id': body.preview_id})
        return {'settings': proposed, 'revision': revision}


@router.post('/business-settings/rollback')
def rollback_settings(request: Request, body: Rollback):
    _require_confirmation(body.confirm)
    with marketplace(request, permission='finance') as (db, actor):
        current = db.execute(text('SELECT settings,revision FROM business_settings WHERE id=1 FOR UPDATE')).mappings().one()
        if current['revision'] != body.expected_revision:
            raise HTTPException(409, 'การตั้งค่าถูกเปลี่ยนแล้ว กรุณาโหลดใหม่')
        target = db.execute(text('SELECT previous_settings FROM business_settings_audit WHERE id=:id'),
                            {'id': body.audit_id}).mappings().first()
        if target is None:
            raise HTTPException(404, 'ไม่พบประวัติสำหรับคืนค่า')
        restored = Settings.model_validate(target['previous_settings']).model_dump()
        if restored == Settings.model_validate(current['settings']).model_dump():
            raise HTTPException(409, 'การตั้งค่าปัจจุบันตรงกับรายการคืนค่าแล้ว')
        revision = current['revision'] + 1
        db.execute(text('UPDATE business_settings SET settings=CAST(:settings AS jsonb),revision=:revision,updated_by=:actor,updated_at=now() WHERE id=1'), {
            'settings': json.dumps(restored, separators=(',', ':')), 'revision': revision, 'actor': actor['id'],
        })
        db.execute(text("""INSERT INTO business_settings_audit(actor_id,previous_revision,revision,action,previous_settings,next_settings,rollback_of)
            VALUES(:actor,:previous,:revision,'rollback',CAST(:old AS jsonb),CAST(:new AS jsonb),:audit)"""), {
            'actor': actor['id'], 'previous': current['revision'], 'revision': revision,
            'old': json.dumps(current['settings'], separators=(',', ':')),
            'new': json.dumps(restored, separators=(',', ':')), 'audit': body.audit_id,
        })
        return {'settings': restored, 'revision': revision, 'rollback_of': body.audit_id}
