"""Atomic TEST deposit settlement and reconciliation against provider records."""
import re
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.engine import Connection

from app.providers.payment_sandbox import (
    CHARGE_ID,
    PaymentVerificationError,
    verify_paid_charge,
)


def deposit_row(db: Connection, reference: UUID, *, user_id: int | None = None, lock: bool = False):
    if lock:
        # Read the refund join after taking the lock so a newly committed hold is visible.
        db.execute(text("SELECT reference FROM test_deposits WHERE reference=:ref FOR UPDATE"), {'ref': reference})
    sql = """SELECT d.*, r.requested_at AS refund_requested_at, r.confirmed_at AS refund_confirmed_at
             FROM test_deposits d LEFT JOIN test_deposit_refunds r USING(reference)
             WHERE d.reference=:ref"""
    parameters = {'ref': reference, 'uid': user_id}
    if user_id is not None:
        sql += ' AND d.user_id=:uid'
    row = db.execute(text(sql), parameters).mappings().first()
    if row is None:
        raise HTTPException(404, 'ไม่พบรายการเติมเงิน TEST')
    return dict(row)


def provider_date(value: Any) -> datetime | None:
    if isinstance(value, str):
        try:
            result = datetime.fromisoformat(value)
            if result.tzinfo is not None:
                return result.astimezone(UTC)
        except ValueError:
            pass
    return None


def charge_reference(charge: dict[str, Any]) -> UUID:
    metadata = charge.get('metadata')
    try:
        return UUID(str(metadata['socialone_reference'])) if isinstance(metadata, dict) else UUID('')
    except (KeyError, ValueError) as error:
        raise PaymentVerificationError('Missing SocialOne payment reference') from error


def validate_charge(row, charge, merchant: str) -> None:
    charge_id = str(charge.get('id', ''))
    source = charge.get('source')
    metadata = charge.get('metadata')
    if (merchant != row['merchant'] or charge.get('merchant_uid') is not None
            or charge.get('object') != 'charge' or charge.get('livemode') is not False
            or not CHARGE_ID.fullmatch(charge_id) or row['charge_id'] not in (None, charge_id)
            or type(charge.get('amount')) is not int or charge['amount'] != row['amount']
            or str(charge.get('currency', '')).upper() != row['currency']
            or not isinstance(metadata, dict) or metadata.get('socialone_reference') != str(row['reference'])
            or type(charge.get('refunded_amount')) is not int
            or not 0 <= charge['refunded_amount'] <= row['amount']
            or charge.get('status') not in ('pending', 'failed', 'expired', 'successful')):
        raise PaymentVerificationError('Sandbox charge does not match the deposit')
    # Omise requires a charge and its source to have the same amount and currency.
    if (not isinstance(source, dict) or source.get('object') != 'source'
            or source.get('livemode') is not False or source.get('type') != row['method']
            or not isinstance(source.get('id'), str) or not re.fullmatch(r'src_test_[a-z0-9]+', source['id'])
            or type(source.get('amount')) is not int or source['amount'] != row['amount']
            or str(source.get('currency', '')).upper() != row['currency']):
        raise PaymentVerificationError('Sandbox source does not match the deposit')


def payment_url(charge: dict[str, Any], method: str) -> str | None:
    if method == 'promptpay':
        source = charge['source']
        barcode = source.get('scannable_code')
        image = barcode.get('image') if isinstance(barcode, dict) and barcode.get('type') == 'qr' else None
        url = image.get('download_uri') if isinstance(image, dict) and image.get('livemode') is False else None
        prefix = re.escape(f"https://api.omise.co/charges/{charge['id']}/documents/")
        pattern = prefix + r'docu_test_[a-z0-9]+/downloads/[A-Za-z0-9_-]+'
    else:
        url = charge.get('authorize_uri')
        pattern = (r'https://(?:pay|api)\.omise\.co/payments/pay(?:m|2)_test_[a-z0-9]+/authorize'
                   r'(?:\?[A-Za-z0-9_=&%-]+)?')
    return url if isinstance(url, str) and len(url) <= 2048 and re.fullmatch(pattern, url) else None


def public_deposit(row):
    expires_at = row['expires_at']
    status = row['status']
    if status == 'pending' and expires_at and expires_at <= datetime.now(UTC):
        status = 'expired'
    return {
        'mode': 'TEST', 'reference': row['reference'],
        'can_verify': row['charge_id'] is not None and status != 'refunded',
        'amount': row['amount'], 'currency': row['currency'], 'method': row['method'],
        'status': status, 'expires_at': expires_at, 'created_at': row['created_at'],
        'refund_status': ('review' if status == 'review' and row['provider_refunded']
                          else 'confirmed' if row['refund_confirmed_at'] or status == 'refunded'
                          else 'pending' if row['refund_requested_at'] else None),
        'qr_url': row['payment_url'] if status == 'pending' and row['method'] == 'promptpay' else None,
        'authorize_url': row['payment_url'] if status == 'pending' and row['method'] != 'promptpay' else None,
        'receipt': {
            'number': f"TEST-{row['reference']}", 'issued_at': row['credited_at'],
            'paid_at': row['paid_at'],
            'late': bool(expires_at and row['paid_at'] and row['paid_at'] > expires_at),
        } if row['credited_at'] else None,
    }


def wallet_change(db: Connection, row, kind: str, amount: int) -> bool:
    params = {'uid': row['user_id'], 'ref': str(row['reference']), 'kind': kind, 'amount': amount}
    change = db.execute(text("""UPDATE users SET balance=balance+:amount
                              WHERE id=:uid AND balance+:amount>=0"""), params)
    if change.rowcount != 1:
        return False
    db.execute(text("""INSERT INTO ledger(user_id,kind,amount,reference)
                       VALUES(:uid,:kind,:amount,:ref)"""), params)
    return True


def synchronize(db: Connection, reference: UUID, charge: dict[str, Any], merchant: str,
                *, event_id: str | None = None, from_create: bool = False):
    # A normal webhook/read always re-fetches the provider charge. Creation only binds
    # its ID and payment instructions and cannot increase a wallet balance.
    row = deposit_row(db, reference, lock=True)
    validate_charge(row, charge, merchant)
    if event_id:
        existing = db.scalar(text("""SELECT reference FROM test_deposit_events
                                   WHERE merchant=:merchant AND event_id=:event"""),
                             {'merchant': merchant, 'event': event_id})
        if existing is not None:
            if existing != reference:
                raise PaymentVerificationError('Event reference mismatch')
            return row

    state = row['status']
    expires = row['expires_at'] or provider_date(charge.get('expires_at'))
    paid_at, credited_at = row['paid_at'], row['credited_at']
    refunded = row['provider_refunded']
    url = row['payment_url']
    if from_create:
        if state == 'creating' and not row['charge_id']:
            url = payment_url(charge, row['method'])
            state = 'pending' if url and expires else 'review'
    else:
        refunded = max(refunded, charge['refunded_amount'])
        if refunded:
            state = 'review'
            if refunded == row['amount'] and (not credited_at or row['refund_requested_at']
                                              or row['status'] == 'refunded'
                                              or wallet_change(db, row, 'test_deposit_refund', -row['amount'])):
                state = 'refunded'
                db.execute(text("""UPDATE test_deposit_refunds SET confirmed_at=COALESCE(confirmed_at,now())
                                   WHERE reference=:ref"""), {'ref': reference})
        elif credited_at:
            # Stale provider reads never turn a credited purchase back into a pending one.
            state = 'paid'
        elif charge['status'] == 'successful':
            verify_paid_charge(charge, reference=str(reference), amount=row['amount'])
            paid_at = provider_date(charge.get('paid_at'))
            if wallet_change(db, row, 'test_deposit', row['amount']):
                credited_at, state = datetime.now(UTC), 'paid'
        elif state not in ('failed', 'expired') or charge['status'] != 'pending':
            if charge['status'] == 'pending':
                url = payment_url(charge, row['method'])
                state = 'pending' if url and expires else 'review'
            else:
                state = charge['status']

    db.execute(text("""UPDATE test_deposits SET status=:status, charge_id=:charge, payment_url=:url,
                      expires_at=:expires, credited_at=:credited, paid_at=:paid,
                      provider_refunded=:refunded, checked_at=now() WHERE reference=:ref"""),
               {'ref': reference, 'status': state, 'charge': charge['id'], 'url': url,
                'expires': expires, 'credited': credited_at, 'paid': paid_at, 'refunded': refunded})
    if event_id:
        db.execute(text("""INSERT INTO test_deposit_events(merchant,event_id,reference)
                           VALUES(:merchant,:event,:ref)"""),
                   {'merchant': merchant, 'event': event_id, 'ref': reference})
    return deposit_row(db, reference)
