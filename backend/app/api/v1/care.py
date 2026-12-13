"""Customer-owned conversations and a permission-scoped staff support queue."""
from base64 import b64decode
from datetime import timedelta
from typing import Literal
from urllib.parse import quote

from fastapi import APIRouter, HTTPException, Query, Request, Response
from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StrictBool,
    ValidationInfo,
    field_validator,
)
from sqlalchemy import text

from app.api.v1.business_settings import read_values
from app.api.v1.market_access import marketplace
from app.api.v1.shop import _audit
from app.coupons import CUSTOMER_COUPONS
from app.support_images import MAX_BASE64_LENGTH, normalize_support_image

router = APIRouter(prefix='/api/v1/market', tags=['Customer care'])


@router.get('/account/benefits')
def benefits(request: Request):
    with marketplace(request) as (db, user):
        days = db.scalar(text('SELECT count(*) FROM checkins WHERE user_id=:uid'), {'uid': user['id']})
        referred = db.scalar(text('SELECT count(*) FROM referrals WHERE inviter_id=:uid'), {'uid': user['id']})
        membership = db.execute(text('SELECT id,label,discount FROM memberships WHERE id=:id'),
                                {'id': user['membership']}).mappings().one()
        today = bool(db.scalar(text("SELECT 1 FROM checkins WHERE user_id=:uid AND day=(now() AT TIME ZONE 'Asia/Bangkok')::date::text"), {'uid': user['id']}))
        settings = read_values(db)
        points = (days or 0) * settings['checkin_points'] + (referred or 0) * settings['referral_points']
        return {'membership': dict(membership), 'checkin_days': days, 'checked_in_today': today,
                'referrals': referred, 'referral_code': f"DEMO-{user['id']}",
                'activity_points': points,
                'points_policy': f"{settings['checkin_points']} คะแนนต่อวันเช็กอิน และ {settings['referral_points']} คะแนนต่อบัญชีที่แนะนำสำเร็จ ไม่มีมูลค่าเงินหรือสิทธิ์แลกเครดิต",
                'coupons': [dict(r) for r in db.execute(CUSTOMER_COUPONS, {'uid': user['id']}).mappings()]}


class Preferences(BaseModel):
    model_config = ConfigDict(extra='forbid')
    game_updates: StrictBool = True
    restock: StrictBool = True
    new_products: StrictBool = True
    price_changes: StrictBool = True
    promotions: StrictBool = False
    game_reminders: StrictBool = True
    support: StrictBool = True
    security: Literal[True] = True


class Attachment(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    name: str = Field(min_length=5, max_length=120, pattern=r'^[^/\\:\x00-\x1f\x7f]+\.(?i:png|jpe?g)$')
    data: str = Field(min_length=4, max_length=MAX_BASE64_LENGTH, repr=False)

    @field_validator('data')
    @classmethod
    def check_image(cls, value: str, info: ValidationInfo) -> str:
        return normalize_support_image(info.data.get('name', ''), value)


class Message(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    message: str = Field(min_length=3, max_length=2000)
    attachment: Attachment | None = None


class Ticket(Message):
    subject: str = Field(min_length=3, max_length=120)
    order_kind: Literal['shop', 'game', 'social'] | None = None
    order_id: int | None = Field(default=None, strict=True, ge=1)


class Assignment(BaseModel):
    model_config = ConfigDict(extra='forbid')
    priority: Literal['low', 'normal', 'high']
    assigned_to: int | None = Field(default=None, strict=True, ge=1)
    status: Literal['open', 'in_progress', 'waiting_customer', 'closed']


class Feedback(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    rating: int = Field(strict=True, ge=1, le=5)
    comment: str = Field(default='', max_length=1000)


@router.get('/preferences')
def preferences(request: Request):
    with marketplace(request) as (db, user):
        row = db.execute(text('''SELECT game_updates,restock,new_products,price_changes,promotions,game_reminders,support
            FROM market_preferences WHERE user_id=:uid'''),
                         {'uid': user['id']}).mappings().first()
        return {**dict(row), 'security': True} if row else Preferences().model_dump()


@router.post('/preferences')
def save_preferences(request: Request, body: Preferences):
    with marketplace(request) as (db, user):
        changes = body.model_dump(exclude_unset=True, exclude={'security'})
        params = {key: changes.get(key) for key in Preferences.model_fields}
        updated = db.execute(text("""INSERT INTO market_preferences
            (user_id,game_updates,restock,new_products,price_changes,promotions,game_reminders,support)
            VALUES(:uid,coalesce(:game_updates,true),coalesce(:restock,true),coalesce(:new_products,true),
                   coalesce(:price_changes,true),coalesce(:promotions,false),coalesce(:game_reminders,true),
                   coalesce(:support,true))
            ON CONFLICT(user_id) DO UPDATE SET
                game_updates=coalesce(:game_updates,market_preferences.game_updates),
                restock=coalesce(:restock,market_preferences.restock),
                new_products=coalesce(:new_products,market_preferences.new_products),
                price_changes=coalesce(:price_changes,market_preferences.price_changes),
                promotions=coalesce(:promotions,market_preferences.promotions),
                game_reminders=coalesce(:game_reminders,market_preferences.game_reminders),
                support=coalesce(:support,market_preferences.support)
            RETURNING game_updates,restock,new_products,price_changes,promotions,game_reminders,support"""),
            {'uid': user['id'], **params}).mappings().one()
        _audit(db, user['id'], 'notification_preferences', user['id'])
        return {**dict(updated), 'security': True}


def owned_ticket(db, user, ticket_id, *, lock: Literal['update', 'share'] | None = None):
    query = 'SELECT * FROM tickets WHERE id=:id AND (:staff OR user_id=:uid)'
    query += {'update': ' FOR UPDATE', 'share': ' FOR SHARE', None: ''}[lock]
    row = db.execute(text(query), {'id': ticket_id, 'uid': user['id'], 'staff': user['role'] == 'admin'}).mappings().first()
    if row is None:
        raise HTTPException(404, 'ไม่พบคำร้อง')
    return row


ELIGIBLE_STAFF = """u.suspended=0 AND (u.role='admin' OR EXISTS (
    SELECT 1 FROM role_assignments a JOIN role_permissions p ON p.role_id=a.role_id
    WHERE a.user_id=u.id AND p.permission='support'))"""
SLA_HOURS = {'low': (48, 120), 'normal': (24, 72), 'high': (4, 24)}


def store_attachment(db, ticket_id, attachment, message_id=None):
    if attachment is None:
        return
    count = db.scalar(text('SELECT count(*) FROM ticket_attachments WHERE ticket_id=:id'), {'id': ticket_id})
    if count >= 5:
        raise HTTPException(409, 'แนบไฟล์ได้สูงสุด 5 ไฟล์ต่อคำร้อง')
    db.execute(text("""INSERT INTO ticket_attachments(ticket_id,message_id,name,content)
        VALUES(:ticket,:message,:name,:content)"""),
        {'ticket': ticket_id, 'message': message_id, 'name': attachment.name, 'content': b64decode(attachment.data)})


def sla_details(ticket, priority, history, now):
    response_hours, resolution_hours = SLA_HOURS[priority]
    first_reply = ticket['first_response_at']
    closed = ticket['status'] == 'closed'
    closure = history[-1]['recorded_at'] if closed and not history[-1]['baseline'] else None

    def milestone(hours, achieved, unknown, closed_without_reply=False):
        due = ticket['created'] + timedelta(hours=hours)
        if unknown:
            status = 'unknown'
        elif achieved is not None:
            status = 'met' if achieved <= due else 'late'
        elif closed_without_reply:
            status = 'unanswered'
        else:
            status = 'overdue' if now > due else 'pending'
        return {'due_at': due, 'achieved_at': achieved, 'status': status}

    return {'first_response': milestone(response_hours, first_reply, bool(ticket['reply'] and first_reply is None), closed),
            'resolution': milestone(resolution_hours, closure, closed and closure is None)}


@router.get('/staff/support-assignees')
def support_assignees(request: Request):
    with marketplace(request, permission='support') as (db, _):
        rows = db.execute(text(f'SELECT u.id,u.name FROM users u WHERE {ELIGIBLE_STAFF} ORDER BY u.name,u.id')).mappings()
        return {'assignees': [dict(row) for row in rows]}


@router.get('/support/tickets')
def list_tickets(request: Request, before: int | None = Query(default=None, ge=1, le=9223372036854775807)):
    with marketplace(request, staff_or_customer='support') as (db, user):
        rows = db.execute(text("""SELECT t.*,coalesce(d.priority,'normal') AS priority,d.assigned_to,d.order_kind,d.order_id
            FROM tickets t LEFT JOIN ticket_details d ON d.ticket_id=t.id
            WHERE (:staff OR t.user_id=:uid) AND t.id < coalesce(:before, 9223372036854775807)
            ORDER BY t.id DESC LIMIT 101"""),
            {'staff': user['role'] == 'admin', 'uid': user['id'], 'before': before}).mappings().all()
        return {'tickets': [dict(r) for r in rows[:100]], 'next_before': rows[99]['id'] if len(rows) > 100 else None}


@router.post('/support/tickets')
def create_ticket(request: Request, body: Ticket):
    with marketplace(request) as (db, user):
        if (body.order_kind is None) != (body.order_id is None):
            raise HTTPException(422, 'ระบุประเภทและเลขคำสั่งซื้อคู่กัน')
        if body.order_kind:
            query = {'shop': 'SELECT 1 FROM shop_orders WHERE id=:id AND user_id=:uid',
                     'game': 'SELECT 1 FROM game_orders WHERE id=:id AND user_id=:uid',
                     'social': 'SELECT 1 FROM orders WHERE id=:id AND user_id=:uid'}[body.order_kind]
            if not db.scalar(text(query),
                             {'id': body.order_id, 'uid': user['id']}):
                raise HTTPException(404, 'ไม่พบคำสั่งซื้อของบัญชีนี้')
        tid = db.scalar(text('INSERT INTO tickets(user_id,subject,message) VALUES(:uid,:subject,:message) RETURNING id'),
                        {'uid': user['id'], 'subject': body.subject, 'message': body.message})
        db.execute(text('INSERT INTO ticket_details(ticket_id,order_kind,order_id) VALUES(:id,:kind,:order)'),
                   {'id': tid, 'kind': body.order_kind, 'order': body.order_id})
        store_attachment(db, tid, body.attachment)
        _audit(db, user['id'], 'support_created', tid)
        return {'id': tid}


@router.get('/support/tickets/{ticket_id}')
def conversation(request: Request, ticket_id: int,
                 messages_before: int | None = Query(default=None, ge=1, le=9223372036854775807)):
    with marketplace(request, staff_or_customer='support') as (db, user):
        ticket = owned_ticket(db, user, ticket_id, lock='share')
        params = {'id': ticket_id, 'owner': ticket['user_id'], 'before': messages_before}
        details = db.execute(text("""SELECT priority,assigned_to,order_kind,order_id
            FROM ticket_details WHERE ticket_id=:id"""), params).mappings().first()
        messages = db.execute(text("""SELECT id,message,created,CASE WHEN author_id=:owner THEN 'customer' ELSE 'admin' END role
            FROM ticket_messages WHERE ticket_id=:id AND id < coalesce(:before, 9223372036854775807)
            ORDER BY id DESC LIMIT 101"""), params).mappings().all()
        history = db.execute(text("""SELECT id,previous,status,recorded_at,baseline
            FROM ticket_status_history WHERE ticket_id=:id ORDER BY id"""), params).mappings().all()
        files = db.execute(text("""SELECT id,message_id,name,octet_length(content) AS size
            FROM ticket_attachments WHERE ticket_id=:id ORDER BY id"""), params).mappings()
        feedback = db.execute(text('SELECT rating,comment,updated_at FROM ticket_feedback WHERE ticket_id=:id'),
                              params).mappings().first()
        priority = details['priority'] if details else 'normal'
        return {'ticket': {**ticket, 'priority': priority, **(dict(details) if details else {})},
                'messages': [dict(r) for r in reversed(messages[:100])],
                'next_messages_before': messages[99]['id'] if len(messages) > 100 else None,
                'history': [dict(r) for r in history],
                'attachments': [dict(r) for r in files], 'feedback': dict(feedback) if feedback else None,
                'sla': sla_details(ticket, priority, history, db.scalar(text('SELECT now()')))}


@router.post('/support/tickets/{ticket_id}/messages')
def reply(request: Request, ticket_id: int, body: Message):
    with marketplace(request, staff_or_customer='support') as (db, user):
        ticket = owned_ticket(db, user, ticket_id, lock='update')
        mid = db.scalar(text('INSERT INTO ticket_messages(ticket_id,author_id,message) VALUES(:id,:uid,:message) RETURNING id'),
                        {'id': ticket_id, 'uid': user['id'], 'message': body.message})
        store_attachment(db, ticket_id, body.attachment, mid)
        staff = user['role'] == 'admin'
        status = 'open' if ticket['status'] == 'closed' or (not staff and ticket['status'] == 'waiting_customer') else ticket['status']
        db.execute(text("""UPDATE tickets SET status=:status,
            first_response_at=CASE WHEN :staff AND reply IS NULL THEN coalesce(first_response_at,now()) ELSE first_response_at END
            WHERE id=:id"""), {'id': ticket_id, 'status': status, 'staff': staff})
        if staff:
            db.execute(text("""INSERT INTO market_outbox(kind,reference,title,user_id)
                VALUES('SUPPORT_REPLY',:ref,'ทีมช่วยเหลือตอบคำร้องแล้ว',:uid)"""),
                {'ref': f'ticket-message:{mid}', 'uid': ticket['user_id']})
        _audit(db, user['id'], 'support_message', ticket_id)
        return {'id': mid}


@router.get('/support/tickets/{ticket_id}/attachments/{attachment_id}')
def download_attachment(request: Request, ticket_id: int, attachment_id: int):
    with marketplace(request, staff_or_customer='support') as (db, user):
        owned_ticket(db, user, ticket_id)
        file = db.execute(text('SELECT name,content FROM ticket_attachments WHERE ticket_id=:ticket AND id=:id'),
                          {'ticket': ticket_id, 'id': attachment_id}).mappings().first()
        if file is None:
            raise HTTPException(404, 'ไม่พบไฟล์แนบ')
        return Response(bytes(file['content']), media_type='application/octet-stream',
                        headers={'Content-Disposition': "attachment; filename*=UTF-8''" + quote(file['name'], safe='')})


@router.post('/support/tickets/{ticket_id}/feedback')
def save_feedback(request: Request, ticket_id: int, body: Feedback):
    with marketplace(request) as (db, user):
        ticket = owned_ticket(db, user, ticket_id, lock='update')
        if ticket['status'] != 'closed':
            raise HTTPException(409, 'ให้คะแนนได้หลังปิดคำร้อง')
        db.execute(text("""INSERT INTO ticket_feedback(ticket_id,rating,comment) VALUES(:id,:rating,:comment)
            ON CONFLICT(ticket_id) DO UPDATE SET rating=excluded.rating,comment=excluded.comment,updated_at=now()"""),
            {'id': ticket_id, **body.model_dump()})
        _audit(db, user['id'], 'support_feedback', ticket_id)
        return {'ok': True}


@router.post('/support/tickets/{ticket_id}/assignment')
def assign(request: Request, ticket_id: int, body: Assignment):
    with marketplace(request, permission='support') as (db, user):
        owned_ticket(db, user, ticket_id, lock='update')
        if body.assigned_to is not None and not db.scalar(text(f'SELECT 1 FROM users u WHERE u.id=:id AND {ELIGIBLE_STAFF}'),
                                                         {'id': body.assigned_to}):
            raise HTTPException(409, 'ผู้รับผิดชอบต้องเป็นบัญชีทีมงานที่ใช้งานได้')
        db.execute(text("""INSERT INTO ticket_details(ticket_id,priority,assigned_to) VALUES(:id,:priority,:assigned_to)
            ON CONFLICT(ticket_id) DO UPDATE SET priority=excluded.priority,assigned_to=excluded.assigned_to"""),
            {'id': ticket_id, 'priority': body.priority, 'assigned_to': body.assigned_to})
        db.execute(text('UPDATE tickets SET status=:status WHERE id=:id'), {'id': ticket_id, 'status': body.status})
        _audit(db, user['id'], 'support_assignment', ticket_id)
        return {'ok': True}
