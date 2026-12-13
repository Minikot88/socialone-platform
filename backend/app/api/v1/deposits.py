"""Customer and finance routes for provider-backed TEST Wallet deposits."""
import json
import os
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from pathlib import Path
from time import time
from typing import Iterator
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text

import socialone
from app.api.v1.market_access import marketplace
from app.providers.payment_sandbox import (
    ACCOUNT_ID,
    CHARGE_ID,
    EVENT_ID,
    METHODS,
    OmiseSandbox,
    PaymentVerificationError,
    TestPaymentProvider,
    verify_signature,
)
from app.test_deposits import (
    charge_reference,
    deposit_row,
    public_deposit,
    synchronize,
    wallet_change,
)

router = APIRouter(prefix='/api/v1')
WEBHOOK = '/api/v1/payments/test/omise/webhook'


@dataclass(frozen=True)
class Settings:
    merchant: str
    key_file: Path
    signing_file: Path
    methods: tuple[str, ...]


def settings() -> Settings | None:
    # Activation is explicit and scoped to a dedicated TEST merchant.
    merchant = os.environ.get('SOCIALONE_OMISE_TEST_ACCOUNT_ID', '')
    key = os.environ.get('SOCIALONE_OMISE_TEST_KEY_FILE')
    secret = os.environ.get('SOCIALONE_OMISE_TEST_WEBHOOK_SECRET_FILE')
    methods = tuple(dict.fromkeys(os.environ.get('SOCIALONE_OMISE_TEST_METHODS', '').split(',')))
    if (ACCOUNT_ID.fullmatch(merchant) and key and secret and all(method in METHODS for method in methods)
            and Path(key).is_absolute() and Path(secret).is_absolute()
            and Path(key).is_file() and Path(secret).is_file() and Path(key) != Path(secret)):
        return Settings(merchant, Path(key), Path(secret), methods)
    return None


def require_settings() -> Settings:
    config = settings()
    if config is None:
        raise HTTPException(503, 'ยังไม่ได้ตั้งค่า Omise Merchant TEST')
    return config


@contextmanager
def provider(config: Settings) -> Iterator[TestPaymentProvider]:
    try:
        sandbox = OmiseSandbox(config.key_file)
        try:
            sandbox.verify_merchant(config.merchant)
            yield sandbox
        finally:
            sandbox.close()
    except (OSError, UnicodeError, PaymentVerificationError):
        raise HTTPException(502, 'ยังยืนยันข้อมูลกับ Omise TEST ไม่สำเร็จ กรุณาตรวจสอบสถานะอีกครั้ง') from None


class CreateDeposit(BaseModel):
    model_config = ConfigDict(extra='forbid')
    amount: int = Field(strict=True, ge=2000, le=1000000)
    request_id: UUID
    method: str = Field(max_length=40)


class ReconcileDeposit(BaseModel):
    model_config = ConfigDict(extra='forbid')
    charge_id: str | None = Field(default=None, max_length=64, pattern=f'^{CHARGE_ID.pattern}$')


class RefundDeposit(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    reason: str = Field(min_length=5, max_length=250)


LEDGER_COLUMNS = "COALESCE(credit.amount,0) AS ledger_credit, COALESCE(debit.amount,0) AS ledger_refund_debit"
LEDGER_JOINS = """
    LEFT JOIN ledger credit ON credit.user_id=d.user_id AND credit.kind='test_deposit'
                            AND credit.reference=CAST(d.reference AS text)
    LEFT JOIN ledger debit ON debit.user_id=d.user_id AND debit.kind='test_deposit_refund'
                           AND debit.reference=CAST(d.reference AS text)"""


def reconciliation_fields(row):
    return {key: row[key] for key in ('merchant', 'charge_id', 'user_id', 'checked_at', 'provider_refunded',
                                     'ledger_credit', 'ledger_refund_debit')}


def list_deposits(db, *, user_id=None, before: UUID | None = None, finance=False):
    ledger_columns = ', ' + LEDGER_COLUMNS if finance else ''
    ledger_joins = LEDGER_JOINS if finance else ''
    rows = db.execute(text(f"""SELECT d.*, r.requested_at AS refund_requested_at,
                              r.confirmed_at AS refund_confirmed_at {ledger_columns}
                              FROM test_deposits d LEFT JOIN test_deposit_refunds r USING(reference) {ledger_joins}
                              WHERE (CAST(:uid AS bigint) IS NULL OR d.user_id=:uid)
                              AND (CAST(:before AS uuid) IS NULL OR (d.created_at,d.reference) <
                              (SELECT b.created_at,b.reference FROM test_deposits b WHERE b.reference=:before
                               AND (CAST(:uid AS bigint) IS NULL OR b.user_id=:uid)))
                              ORDER BY d.created_at DESC,d.reference DESC LIMIT 51"""),
                      {'uid': user_id, 'before': before}).mappings().all()
    return {'items': [{**public_deposit(row), **(reconciliation_fields(row) if finance else {})} for row in rows[:50]],
            'next_before': rows[49]['reference'] if len(rows) > 50 else None}


@router.get('/wallet/deposits')
def history(request: Request, before: UUID | None = None):
    config = settings()
    with marketplace(request) as (db, account):
        return {**list_deposits(db, user_id=account['id'], before=before), 'mode': 'TEST',
                'methods': [{'id': method, 'label': METHODS[method]} for method in config.methods] if config else []}


@router.post('/wallet/deposits')
def create(request: Request, body: CreateDeposit):
    config = require_settings()
    if body.method not in config.methods:
        raise HTTPException(422, 'ช่องทางนี้ยังไม่ได้เปิดสำหรับ Omise TEST')
    reference = uuid4()
    with marketplace(request) as (_, account):
        if not socialone.limits.accept(('test-deposit-create', account['id']), 10, 60):
            raise HTTPException(429, 'ส่งคำขอเติมเงินบ่อยเกินไป')
        params = {'ref': reference, 'uid': account['id'], 'req': body.request_id, 'amount': body.amount,
                  'method': body.method, 'merchant': config.merchant}

    with provider(config) as gateway:
        with marketplace(request) as (db, _):
            inserted = db.scalar(text("""INSERT INTO test_deposits(reference,user_id,request_id,amount,method,merchant,status)
                                      VALUES(:ref,:uid,:req,:amount,:method,:merchant,'creating')
                                      ON CONFLICT(user_id,request_id) DO NOTHING RETURNING reference"""), params)
            if inserted is None:
                old_reference = db.scalar(text('SELECT reference FROM test_deposits WHERE user_id=:uid AND request_id=:req'), params)
                existing = deposit_row(db, old_reference)
                if (existing['amount'], existing['method'], existing['merchant']) != (body.amount, body.method, config.merchant):
                    raise HTTPException(409, 'รหัสคำขอถูกใช้กับข้อมูลการเติมเงินอื่นแล้ว')
                return public_deposit(existing)
        try:
            charge = gateway.create_charge(reference=str(reference), amount=body.amount, method=body.method,
                                           return_uri=f'http://{request.headers["host"]}/v4/deposit',
                                           expires_at=datetime.now(UTC) + timedelta(minutes=15))
            with marketplace(request) as (db, _):
                return public_deposit(synchronize(db, reference, charge, config.merchant, from_create=True))
        except PaymentVerificationError:
            # A timed-out provider may already have created a charge. Never send a second
            # create for this request. A signed event or finance inquiry can attach it.
            with marketplace(request) as (db, _):
                db.execute(text("""UPDATE test_deposits SET status='review'
                                   WHERE reference=:ref AND status='creating'"""), {'ref': reference})
            raise


@router.get('/wallet/deposits/{reference}')
def detail(request: Request, reference: UUID):
    with marketplace(request) as (db, account):
        return public_deposit(deposit_row(db, reference, user_id=account['id']))


@router.post('/wallet/deposits/{reference}/verify')
def verify(request: Request, reference: UUID):
    with marketplace(request) as (db, account):
        row = deposit_row(db, reference, user_id=account['id'])
        if not socialone.limits.accept(('test-deposit-verify', account['id']), 30, 60):
            raise HTTPException(429, 'ตรวจสอบสถานะบ่อยเกินไป')
    if row['charge_id'] is None:
        return public_deposit(row)
    return reconcile(request, row, row['charge_id'])


@router.get('/admin/test-deposits')
def finance_history(request: Request, before: UUID | None = None):
    with marketplace(request, permission='finance') as (db, _):
        return list_deposits(db, before=before, finance=True)


def reconciliation_report(db, reference: UUID):
    row = db.execute(text(f"""SELECT d.merchant,d.charge_id,d.user_id,d.checked_at,d.provider_refunded,{LEDGER_COLUMNS}
                          FROM test_deposits d
                          {LEDGER_JOINS} WHERE d.reference=:ref"""), {'ref': reference}).mappings().one()
    return reconciliation_fields(row)


def reconcile(request: Request, row, charge_id: str, *, finance=False):
    config = require_settings()
    if row['merchant'] != config.merchant:
        raise HTTPException(409, 'รายการนี้เป็นของบัญชี Merchant TEST อื่น')
    with provider(config) as gateway:
        charge = gateway.retrieve_charge(charge_id)
        with marketplace(request, permission='finance' if finance else None) as (db, _):
            result = public_deposit(synchronize(db, row['reference'], charge, config.merchant))
            if finance:
                result.update(reconciliation_report(db, row['reference']))
            return result


@router.post('/admin/test-deposits/{reference}/reconcile')
def finance_reconcile(request: Request, reference: UUID, body: ReconcileDeposit):
    with marketplace(request, permission='finance') as (db, _):
        row = deposit_row(db, reference)
    charge_id = body.charge_id or row['charge_id']
    if not charge_id or not CHARGE_ID.fullmatch(charge_id) or row['charge_id'] not in (None, charge_id):
        raise HTTPException(409, 'ต้องระบุ Payment Reference ของ Omise TEST ที่ตรงกับรายการ')
    return reconcile(request, row, charge_id, finance=True)


@router.post('/admin/test-deposits/{reference}/refund')
def refund(request: Request, reference: UUID, body: RefundDeposit):
    with marketplace(request, permission='finance') as (db, _):
        row = deposit_row(db, reference)
    if row['refund_requested_at'] or row['status'] == 'refunded':
        return public_deposit(row)
    if row['method'] != 'shopeepay_jumpapp' or not row['charge_id'] or row['status'] != 'paid':
        raise HTTPException(409, 'ช่องทางหรือสถานะรายการนี้ไม่รองรับการคืนเงินผ่าน Omise')
    config = require_settings()
    if row['merchant'] != config.merchant:
        raise HTTPException(409, 'รายการนี้เป็นของบัญชี Merchant TEST อื่น')
    charge_id = row['charge_id']
    with provider(config) as gateway:
        charge = gateway.retrieve_charge(charge_id)
        with marketplace(request, permission='finance') as (db, actor):
            row = synchronize(db, reference, charge, config.merchant)
            if row['refund_requested_at'] or row['status'] == 'refunded':
                return public_deposit(row)
            if charge.get('refundable') is not True or row['status'] != 'paid':
                raise HTTPException(409, 'Omise ไม่อนุญาตให้คืนเงินรายการนี้')
            if not wallet_change(db, row, 'test_deposit_refund', -row['amount']):
                raise HTTPException(409, 'เครดิต TEST คงเหลือไม่พอสำหรับการคืนเงิน')
            db.execute(text("""INSERT INTO test_deposit_refunds(reference,requested_by,reason)
                               VALUES(:ref,:actor,:reason)"""),
                       {'ref': reference, 'actor': actor['id'], 'reason': body.reason})
        # Only the transaction that reserved the credits sends a provider refund.
        # If the outcome is uncertain, retain the hold and reconcile before any retry.
        gateway.refund_charge(charge_id, row['amount'])
        charge = gateway.retrieve_charge(charge_id)
        with marketplace(request, permission='finance') as (db, _):
            return public_deposit(synchronize(db, reference, charge, config.merchant))


def settle_event(request: Request, config: Settings, event_id: str, charge_id: str, event_data):
    with marketplace(request, public=True) as (db, _):
        if db.scalar(text('SELECT 1 FROM test_deposit_events WHERE merchant=:merchant AND event_id=:id'),
                     {'merchant': config.merchant, 'id': event_id}):
            return {'accepted': True}
        reference = db.scalar(text('SELECT reference FROM test_deposits WHERE merchant=:merchant AND charge_id=:id'),
                              {'merchant': config.merchant, 'id': charge_id})
        if reference is None:
            try:
                reference = charge_reference(event_data)
            except PaymentVerificationError:
                return {'accepted': True}
            if not db.scalar(text('SELECT 1 FROM test_deposits WHERE merchant=:merchant AND reference=:ref'),
                             {'merchant': config.merchant, 'ref': reference}):
                return {'accepted': True}
    with provider(config) as gateway:
        charge = gateway.retrieve_charge(charge_id)
        with marketplace(request, public=True) as (db, _):
            synchronize(db, reference, charge, config.merchant, event_id=event_id)
    return {'accepted': True}


def _unique_event_fields(pairs: list[tuple[str, object]]) -> dict[str, object]:
    # Never choose between conflicting mode or reference fields in signed data.
    fields = dict(pairs)
    if len(fields) != len(pairs):
        raise ValueError('Duplicate event field')
    return fields


def _reject_json_constant(_value: str) -> None:
    raise ValueError('Invalid JSON number')


@router.post(WEBHOOK.removeprefix('/api/v1'))
async def webhook(request: Request):
    config = require_settings()
    raw = bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw) > 65536:
            raise HTTPException(413, 'Webhook ใหญ่เกินขนาดที่กำหนด')
    try:
        secret = await run_in_threadpool(config.signing_file.read_text, encoding='utf-8-sig')
    except (OSError, UnicodeError):
        raise HTTPException(503, 'ยังไม่ได้ตั้งค่าคีย์ Webhook TEST') from None
    body = bytes(raw)
    if not verify_signature(body, request.headers.get('Omise-Signature-Timestamp', ''),
                            request.headers.get('Omise-Signature', ''), secret.strip(), now=int(time())):
        raise HTTPException(403, 'Webhook signature ไม่ถูกต้อง')
    try:
        event = json.loads(body, object_pairs_hook=_unique_event_fields, parse_constant=_reject_json_constant)
    except (UnicodeError, ValueError, RecursionError):
        raise HTTPException(400, 'Webhook JSON ไม่ถูกต้อง') from None
    if (not isinstance(event, dict) or event.get('object') != 'event' or event.get('livemode') is not False
            or not isinstance(event.get('id'), str) or not EVENT_ID.fullmatch(event['id'])
            or not isinstance(event.get('key'), str) or not event['key'].strip()):
        raise HTTPException(400, 'ต้องเป็น Omise TEST event')
    if event.get('key') not in ('charge.complete', 'charge.expire', 'refund.create'):
        return {'accepted': True}
    data = event.get('data')
    expected_object = 'refund' if event['key'] == 'refund.create' else 'charge'
    if (not isinstance(data, dict) or data.get('livemode') is not False
            or data.get('object', expected_object) != expected_object):
        raise HTTPException(400, 'ต้องเป็น Omise TEST event')
    charge_id = data.get('charge') if expected_object == 'refund' else data.get('id')
    if not isinstance(charge_id, str) or not CHARGE_ID.fullmatch(charge_id):
        raise HTTPException(400, 'TEST Payment Reference ไม่ถูกต้อง')
    return await run_in_threadpool(settle_event, request, config, event['id'], charge_id, data)
