"""Customer sessions and email recovery for the loopback V4 application."""
import logging
import os
import secrets
import smtplib
import time
from email.message import EmailMessage
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from pydantic import BaseModel, Field, SecretStr
from sqlalchemy import text

import socialone
from app.api.v1.compatibility import COOKIE_NAME as COOKIE_NAME
from app.api.v1.compatibility import PASSWORD_HASHER, request_session_token
from app.api.v1.market_access import marketplace
from app.database.legacy_contract import DomainConnection

router = APIRouter(prefix='/api/v1/customer', tags=['Customer security'])
logger = logging.getLogger(__name__)


class Revocation(BaseModel):
    session_id: UUID | Literal['others']


class RecoveryRequest(BaseModel):
    email: str = Field(max_length=120, pattern=r'^[\w.!#$%&*+/?^_{|}~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z0-9-]+$')
    language: Literal['th', 'en'] = 'th'


class RecoveryReset(BaseModel):
    token: SecretStr = Field(min_length=43, max_length=43)
    password: SecretStr = Field(min_length=10, max_length=128)


def current_digest(request: Request) -> str:
    return socialone.session_digest(request_session_token(request))


def _check_recovery_peer(request: Request, operation: str, maximum: int) -> None:
    peer = request.client.host if request.client else None
    identity = socialone.limits.peer_identity(peer, request.headers.getlist(socialone.RATE_LIMIT_CLIENT_HEADER))
    if not socialone.limits.accept_sensitive(('customer-recovery', operation, 'peer', identity), maximum, 60):
        raise HTTPException(429, 'กรุณารอก่อนลองอีกครั้ง')


@router.get('/sessions')
def sessions(request: Request):
    with marketplace(request) as (db, user):
        rows = db.execute(text('''SELECT public_id, to_timestamp(expires) AS expires_at,
            token=:current AS current FROM sessions WHERE user_id=:user AND expires>:now
            ORDER BY current DESC, expires DESC, public_id'''),
            {'user': user['id'], 'current': current_digest(request), 'now': int(time.time())}).mappings()
        return {'sessions': [dict(row) for row in rows]}


@router.get('/security/login-history')
def login_history(request: Request):
    with marketplace(request) as (db, user):
        rows = db.execute(text('''SELECT outcome,created_at
            FROM security_login_events WHERE user_id=:user
            ORDER BY created_at DESC,event_id DESC LIMIT 50'''), {'user': user['id']}).mappings()
        return {'events': [dict(row) for row in rows]}


@router.post('/sessions/revoke')
def revoke(request: Request, body: Revocation):
    with marketplace(request) as (db, user):
        where = '' if body.session_id == 'others' else 'AND public_id=:id'
        count = db.execute(text(f'''DELETE FROM sessions WHERE user_id=:user AND token<>:current
            AND expires>:now {where}'''), {'user': user['id'], 'current': current_digest(request),
            'now': int(time.time()), 'id': body.session_id}).rowcount
        if body.session_id != 'others' and not count:
            raise HTTPException(404, 'ไม่พบเซสชันที่ยกเลิกได้')
        return {'revoked': count}


@router.post('/recovery/request', status_code=202)
def request_recovery(request: Request, body: RecoveryRequest, background: BackgroundTasks):
    configured = os.environ.get('SOCIALONE_RECOVERY_SMTP_PORT', '')
    if not configured.isascii() or not configured.isdecimal() or len(configured) > 5:
        raise HTTPException(503, 'Password recovery mail is unavailable')
    port = int(configured)
    if not 1 <= port <= 65535:
        raise HTTPException(503, 'Password recovery mail is unavailable')
    email = body.email.lower()
    try:
        _check_recovery_peer(request, 'request', 12)
        if socialone.limits.accept_sensitive(('customer-recovery', 'request', 'email', email), 1, 60):
            background.add_task(deliver_recovery, request, body, port)
    except socialone.RateLimitUnavailable:
        raise HTTPException(503, socialone.AUTH_RATE_LIMIT_UNAVAILABLE) from None
    return {'ok': True}


def deliver_recovery(request: Request, body: RecoveryRequest, port: int):
    token = secrets.token_urlsafe(32)
    digest = socialone.session_digest(token)
    email = body.email.lower()
    with marketplace(request, public=True) as (db, _):
        DomainConnection(db).execute('BEGIN IMMEDIATE')
        recipient = db.scalar(text('''INSERT INTO customer_password_resets(user_id,digest,expires_at)
            SELECT id,:digest,now()+interval '20 minutes' FROM users
            WHERE email=:email AND role='customer' AND suspended=0
            ON CONFLICT(user_id) DO UPDATE SET digest=excluded.digest, requested_at=now(),
                expires_at=excluded.expires_at
            WHERE customer_password_resets.requested_at <= now() - interval '60 seconds'
            RETURNING user_id'''), {'email': email, 'digest': digest})
    if recipient is not None:
        mail = EmailMessage()
        mail['From'] = 'SocialOne <socialone@localhost>'
        mail['To'] = email
        mail['Subject'] = 'SocialOne password reset' if body.language == 'en' else 'ตั้งรหัสผ่าน SocialOne ใหม่'
        link = f'http://{request.headers["host"]}/v4/{body.language}/recovery#{token}'
        message = ('Open this link within 20 minutes to reset your password. Ignore this email if you did not request it.'
                   if body.language == 'en' else 'เปิดลิงก์ภายใน 20 นาทีเพื่อตั้งรหัสผ่านใหม่ หากไม่ได้ขอให้ละเว้นอีเมลนี้')
        mail.set_content(f'{message}\n\n{link}\n')
        try:
            with smtplib.SMTP('127.0.0.1', port, timeout=3) as smtp:
                smtp.send_message(mail)
        except (OSError, smtplib.SMTPException):
            logger.warning('Local password recovery email could not be delivered')
            with marketplace(request, public=True) as (db, _):
                db.execute(text('DELETE FROM customer_password_resets WHERE digest=:digest'), {'digest': digest})


@router.post('/recovery/reset')
def reset_password(request: Request, body: RecoveryReset):
    try:
        _check_recovery_peer(request, 'reset', 20)
    except socialone.RateLimitUnavailable:
        raise HTTPException(503, socialone.AUTH_RATE_LIMIT_UNAVAILABLE) from None
    password = body.password.get_secret_value().strip()
    if len(password) < 10:
        raise HTTPException(422, 'รหัสผ่านต้องมีอย่างน้อย 10 ตัวอักษร')
    with marketplace(request, public=True) as (db, _):
        DomainConnection(db).execute('BEGIN IMMEDIATE')
        user_id = db.scalar(text('''DELETE FROM customer_password_resets WHERE digest=:digest
            AND expires_at>now() RETURNING user_id'''),
            {'digest': socialone.session_digest(body.token.get_secret_value())})
        if user_id is None:
            raise HTTPException(400, 'ลิงก์กู้รหัสผ่านไม่ถูกต้องหรือหมดอายุ')
        params = {'user': user_id, 'password': PASSWORD_HASHER.hash(password)}
        updated = db.execute(text('''UPDATE users SET password=:password WHERE id=:user
            AND role='customer' AND suspended=0'''), params).rowcount
        if not updated:
            raise HTTPException(400, 'ลิงก์กู้รหัสผ่านไม่ถูกต้องหรือหมดอายุ')
        db.execute(text('DELETE FROM sessions WHERE user_id=:user'), params)
        socialone.audit(DomainConnection(db), user_id, 'password_reset', user_id)
    return {'ok': True}
