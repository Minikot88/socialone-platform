"""Business administration over existing PostgreSQL tables and staff sessions."""
import asyncio
import csv
import io
import os
from datetime import UTC, datetime
from hashlib import sha256
from time import perf_counter
from typing import Annotated, Literal, Self
from urllib.parse import urlsplit

import provider_sync
from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response
from kombu.transport.redis import Channel
from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)
from redis.asyncio import Redis
from redis.asyncio.retry import Retry
from redis.backoff import NoBackoff
from redis.exceptions import RedisError
from sqlalchemy import TextClause, text
from sqlalchemy.engine import Connection
from sqlalchemy.exc import SQLAlchemyError

import term24
from app.api.v1.admin_data import BUSINESS, REPORT_SOURCE, RESOURCES
from app.api.v1.market_access import marketplace
from app.api.v1.shop import _audit
from app.coupons import ADMIN_COUPON_FIELDS, COUPON_FIELDS
from app.database.connection import RUNTIME_REVISIONS
from app.database.legacy_contract import DomainConnection
from app.game_content import asset_publishable
from app.publication import fixture_mode, synthetic, test_financial_data_class

router = APIRouter(prefix='/api/v1/admin-center', tags=['Admin Center'])
Reference = Annotated[str, Field(min_length=1, max_length=100)]
Money = Annotated[int, Field(strict=True, ge=0, le=10_000_000)]


class Input(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)


class ListQuery(Input):
    q: str = Field(default='', max_length=120)
    status: str = Field(default='', max_length=50)
    sort: Literal['id', 'label', 'status'] = 'id'
    direction: Literal['asc', 'desc'] = 'asc'
    page: int = Field(default=1, ge=1, le=1_000_000)
    size: int = Field(default=25, ge=1, le=100)


class ProviderSchedule(Input):
    provider: Literal['24term', '24social']
    enabled: bool
    interval_minutes: int = Field(strict=True, ge=5, le=1440)


class Confirmation(Input):
    confirmed: bool = Field(strict=True)


def require_confirmed(confirmed):
    if confirmed is not True:
        raise HTTPException(422, 'กรุณายืนยันการตั้งค่าที่มีผลต่อการเงิน')


class Membership(Confirmation):
    id: str = Field(pattern=r'^[a-z][a-z0-9_-]{1,39}$')
    label: str = Field(min_length=1, max_length=80)
    discount: int = Field(strict=True, ge=0, le=50)


PositiveCouponValue = Annotated[int, Field(strict=True, ge=1, le=2**53 - 1)]


class Promotion(Input):
    code: str = Field(pattern=r'^[A-Za-z0-9_-]{2,30}$')
    discount: int = Field(strict=True, ge=1, le=50)
    active: int = Field(strict=True, ge=0, le=1)
    starts_at: AwareDatetime | None = None
    expires_at: AwareDatetime | None = None
    usage_limit: PositiveCouponValue | None = None
    per_customer_limit: PositiveCouponValue | None = None
    minimum_subtotal: PositiveCouponValue | None = None
    eligible_membership: str | None = Field(default=None, pattern=r'^[a-z][a-z0-9_-]{1,39}$')
    eligible_product_id: PositiveCouponValue | None = None
    eligible_game_id: PositiveCouponValue | None = None

    @field_validator('starts_at', 'expires_at', mode='before')
    @classmethod
    def timestamp_value(cls, value):
        if isinstance(value, (int, float)) or (isinstance(value, str) and 'T' not in value.upper()):
            raise ValueError('A timestamp must use RFC 3339 with an explicit timezone')
        return value

    @model_validator(mode='after')
    def valid_rules(self) -> Self:
        if self.starts_at and self.expires_at and self.expires_at <= self.starts_at:
            raise ValueError('Expiration must follow the start time')
        if self.eligible_product_id is not None and self.eligible_game_id is not None:
            raise ValueError('Choose one product or one game')
        return self


class ConfirmedPromotion(Promotion):
    confirmed: bool = Field(strict=True)


class SavedPromotion(Promotion):
    redemptions: int = Field(ge=0)


class Bulk(Input):
    confirmed: bool = Field(default=False, strict=True)
    ids: list[Reference] = Field(min_length=1, max_length=50)


class Service(Confirmation):
    id: int | None = Field(default=None, ge=1, le=2**31-1)
    name: str = Field(min_length=1, max_length=120)
    category: str = Field(min_length=1, max_length=80)
    platform: str = Field(min_length=1, max_length=50)
    description: str = Field(min_length=1, max_length=1000)
    unit: str = Field(min_length=1, max_length=40)
    minimum: int = Field(strict=True, ge=1, le=1_000_000)
    maximum: int = Field(strict=True, ge=1, le=1_000_000)
    cost: Money
    price: Money
    markup_bps: int | None = Field(default=None, strict=True, ge=0, le=100_000)
    minimum_price: Money = 0


class Submission(Input):
    entity: Literal['products', 'content', 'images', 'services']
    reference: Reference
    publish_at: AwareDatetime | None = None


class Decision(Input):
    decision: Literal['approve', 'reject']


REVIEW_TARGETS = {
    'products': ('shop_products', 'id', 'catalog', 'state', 'draft'),
    'content': ('market_articles', 'slug', 'support', 'state', 'draft'),
    'images': ('media_assets', 'id', 'catalog', 'status', 'pending'),
    'services': ('services', 'id', 'catalog', 'active', 0),
}

# Financial history, accounts with assigned staff roles and delivered inventory
# are intentionally excluded from these reversible operational bulk commands.
BULK_UPDATES = {
    'customers': """UPDATE users u SET suspended=1 WHERE id::text=ANY(:ids) AND role='customer'
        AND NOT EXISTS(SELECT 1 FROM role_assignments a WHERE a.user_id=u.id) RETURNING u.id::text""",
    'packages': 'UPDATE game_packages SET published=0 WHERE id::text=ANY(:ids) RETURNING id::text',
    'services': 'UPDATE services SET active=0 WHERE id::text=ANY(:ids) RETURNING id::text',
    'products': "UPDATE shop_products SET state='archived',updated=now() WHERE id::text=ANY(:ids) RETURNING id::text",
    'content': "UPDATE market_articles SET state='archived' WHERE slug=ANY(:ids) RETURNING slug",
    'images': "UPDATE media_assets SET status='disabled',updated=now() WHERE id::text=ANY(:ids) RETURNING id::text",
    'promotions': 'UPDATE coupons SET active=0 WHERE code=ANY(:ids) RETURNING code',
}


@router.get('/menus')
def menus(request: Request):
    with marketplace(request, staff=True) as (_, actor):
        permissions = set(actor['permissions'])
        items = [{'id': 'dashboard', 'bulk': False, 'editor': None}]
        for key, resource in RESOURCES.items():
            if key != 'images' and resource.permission in permissions:
                items.append({'id': key, 'bulk': key in BULK_UPDATES, 'editor': resource.editor})
        if 'security' in permissions:
            items.append({'id': 'security', 'bulk': False, 'editor': None})
        if 'reports' in permissions:
            items.insert(-1 if 'backup' in permissions else len(items), {'id': 'reports', 'bulk': False, 'editor': None})
        controls = [key for key, allowed in (
            ('website', {'roles', 'publish'} <= permissions),
            ('merchandising', {'catalog', 'publish'} <= permissions),
            ('studio', bool({'support', 'catalog'} & permissions)),
            ('business', 'finance' in permissions),
            ('operations', 'provider' in permissions),
            ('sources', {'catalog', 'publish'} <= permissions),
        ) if allowed]
        return {'controls': controls, 'menus': items, 'review': bool(permissions & {'catalog', 'support', 'publish'}),
                'approve': 'publish' in permissions}


def report_rows(db, query):
    return page_resource(db, REPORT_SOURCE, ('label', 'status'), query)


def page_resource(db, source, searchable, query):
    conditions = ' AND status = :status' if query.status else ''
    if query.q:
        # strpos implements a literal substring search, including percent signs.
        matches = ' OR '.join(f"strpos(lower(coalesce({name}::text,'')),lower(:q))>0" for name in searchable)
        conditions += f' AND ({matches})'
    filtered = f'FROM ({source}) AS records WHERE true{conditions}'
    params = {**query.model_dump(), 'offset': (query.page - 1) * query.size}
    total = db.scalar(text(f'SELECT count(*) {filtered}'), params)
    ordered = f'{query.sort} {query.direction},id {query.direction}' if query.sort != 'id' else f'id {query.direction}'
    if query.q and query.sort == 'id' and 'id' in searchable:
        # Keep a requested identifier on page one, even when another label contains it.
        ordered = '(id::text = :q) DESC, ' + ordered
    rows = db.execute(text(f'SELECT * {filtered} ORDER BY {ordered} LIMIT :size OFFSET :offset'), params).mappings()
    return {'rows': [dict(row) for row in rows], 'total': total, 'page': query.page, 'size': query.size}


@router.get('/reports/export')
def export_report(request: Request, query: Annotated[ListQuery, Query()]):
    with marketplace(request, permission='reports') as (db, _):
        rows = report_rows(db, query.model_copy(update={'page': 1, 'size': 100}))['rows']
        output = io.StringIO(newline='')
        writer = csv.writer(output)
        writer.writerow(['scope', 'metric', 'count', 'amount_satang'])
        for row in rows:
            writer.writerow([row['label'], row['status'], row['total'], row['amount'] if row['total'] >= 5 else ''])
        return Response(output.getvalue(), media_type='text/csv',
                        headers={'Content-Disposition': 'attachment; filename="socialone-test-summary.csv"',
                                 'X-SocialOne-Data-Class': test_financial_data_class()})


@router.get('/lists/{menu}')
def records(request: Request, menu: str, query: Annotated[ListQuery, Query()]):
    if menu == 'dashboard':
        with marketplace(request, staff=True) as (db, actor):
            rights = set(actor['permissions'])
            params = {**{key: key in rights for key in ('catalog', 'orders', 'finance', 'support')},
                      'owner': 'backup' in rights, 'customers': 'users' in rights}
            rows = [dict(row) for row in db.execute(text(BUSINESS), params).mappings()]
            result = {'rows': rows, 'total': len(rows), 'page': 1, 'size': query.size}
            if 'finance' in rights:
                result['test_data_class'] = test_financial_data_class()
            return result
    if menu == 'reports':
        with marketplace(request, permission='reports') as (db, _):
            results = report_rows(db, query)
            results['test_data_class'] = test_financial_data_class()
            for row in results['rows']:
                if row['total'] < 5:
                    row['amount'] = None
            return results
    resource = RESOURCES.get(menu)
    if resource is None:
        raise HTTPException(404, 'ไม่พบเมนู')
    with marketplace(request, permission=resource.permission) as (db, _):
        return page_resource(db, resource.source, resource.searchable, query)


@router.post('/providers/schedule')
def schedule(request: Request, body: ProviderSchedule):
    with marketplace(request, permission='provider') as (db, actor):
        if not db.scalar(text('SELECT 1 FROM providers WHERE id=:provider'), body.model_dump()):
            raise HTTPException(404, 'ไม่พบ Provider')
        next_run = db.scalar(text("""INSERT INTO admin_provider_schedules
            (provider,enabled,interval_minutes,next_run_at,updated_by)
            VALUES(:provider,:enabled,:interval_minutes,now()+make_interval(mins=>:interval_minutes),:actor)
            ON CONFLICT(provider) DO UPDATE SET enabled=excluded.enabled,interval_minutes=excluded.interval_minutes,
              next_run_at=excluded.next_run_at,updated_by=excluded.updated_by RETURNING next_run_at"""),
            {**body.model_dump(), 'actor': actor['id']})
        _audit(db, actor['id'], 'admin_provider_schedule_changed', body.provider)
        return {**body.model_dump(), 'next_run_at': next_run}


@router.get('/roles/options')
def role_options(request: Request):
    with marketplace(request, permission='roles') as (db, _):
        rows = db.execute(text('SELECT code,label FROM permissions ORDER BY label')).mappings()
        return {'permissions': [dict(row) for row in rows]}


@router.get('/security/audit')
def security_audit(request: Request, page: int = Query(default=1, ge=1, le=1_000_000),
                   size: int = Query(default=25, ge=1, le=100)):
    with marketplace(request, permission='security') as (db, _):
        total = db.scalar(text('SELECT count(*) FROM security_login_events'))
        events = db.execute(text('''SELECT event_id::text AS event_id,outcome,created_at
            FROM security_login_events ORDER BY created_at DESC,event_id DESC
            LIMIT :size OFFSET :offset'''), {'size': size, 'offset': (page - 1) * size}).mappings()
        return {'events': [dict(row) for row in events], 'total': total, 'page': page, 'size': size}


class SystemCheck(BaseModel):
    component: str
    status: Literal['OK', 'DEGRADED', 'UNAVAILABLE', 'NOT_CHECKED']
    source: str | None = None
    checked_at: datetime | None = None
    latency_ms: float | None = None
    reason: str | None = None
    counts: dict[str, int] = Field(default_factory=dict)
    latest_at: datetime | None = None

    def measured(self, started: float) -> Self:
        self.checked_at = datetime.now(UTC)
        self.latency_ms = round((perf_counter() - started) * 1000, 2)
        return self


class SystemStatus(BaseModel):
    revision: str | None
    database: Literal['postgresql'] = 'postgresql'
    mode: Literal['LOCAL_TEST'] = 'LOCAL_TEST'
    imported: bool | None
    observed_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    checks: list[SystemCheck]


OUTBOX_COUNTS = text('''SELECT count(*) FILTER (WHERE processed_at IS NULL AND failed_at IS NULL) AS pending,
    count(*) FILTER (WHERE failed_at IS NOT NULL) AS failed, max(last_failure_at) AS latest_at
    FROM market_outbox''')
PROVIDER_SCHEDULE_COUNTS = text('''SELECT count(*) FILTER (WHERE enabled) AS enabled,
    count(*) FILTER (WHERE enabled AND next_run_at<=now()) AS due,
    count(*) FILTER (WHERE enabled AND last_outcome='read_failed') AS failed,
    max(last_attempt_at) AS latest_at FROM admin_provider_schedules''')


def _system_job_check(db: Connection, component: str, source: str, query: TextClause) -> SystemCheck:
    started = perf_counter()
    try:
        with db.begin_nested():
            values = dict(db.execute(query).mappings().one())
    except SQLAlchemyError:
        return SystemCheck(component=component, source=source, status='UNAVAILABLE', reason='probe_failed').measured(started)
    latest_at = values.pop('latest_at')
    failed = values['failed'] > 0
    return SystemCheck(component=component, source=source, counts=values, latest_at=latest_at,
                       status='DEGRADED' if failed else 'OK',
                       reason='recorded_failures' if failed else None).measured(started)


def _system_database_checks(request: Request) -> tuple[str | None, bool | None, list[SystemCheck]]:
    with marketplace(request, permission='backup') as (db, _):
        started = perf_counter()
        try:
            with db.begin_nested():
                revision = db.scalar(text('SELECT version_num FROM alembic_version'))
                imported = db.scalar(text('SELECT count(*) FROM sqlite_imports')) == 1
        except SQLAlchemyError:
            revision, imported = None, None
            postgres = SystemCheck(component='postgresql', source='database_metadata',
                                   status='UNAVAILABLE', reason='probe_failed')
        else:
            reason = None
            if revision not in RUNTIME_REVISIONS:
                reason = 'schema_mismatch'
            elif not imported:
                reason = 'import_incomplete'
            postgres = SystemCheck(component='postgresql', source='database_metadata',
                                   status='DEGRADED' if reason else 'OK', reason=reason)
        return revision, imported, [
            postgres.measured(started),
            _system_job_check(db, 'notification_outbox', 'market_outbox', OUTBOX_COUNTS),
            _system_job_check(db, 'provider_schedules', 'provider_schedule_records', PROVIDER_SCHEDULE_COUNTS),
        ]


async def _system_redis_checks() -> tuple[SystemCheck, SystemCheck]:
    redis = SystemCheck(component='redis', source='redis_ping', status='NOT_CHECKED', reason='not_configured')
    queue = SystemCheck(component='celery_queue', source='redis_llen', status='NOT_CHECKED', reason='not_configured')
    url = os.environ.get('SOCIALONE_REDIS_URL')
    if not url:
        return redis, queue

    started = perf_counter()
    try:
        parsed = urlsplit(url)
        # redis-py URL query options override keyword socket and retry settings.
        if parsed.scheme not in ('redis', 'rediss') or parsed.query or parsed.fragment:
            raise ValueError('Unsupported probe configuration')
        async with asyncio.timeout(1.25), Redis.from_url(
            url, socket_connect_timeout=0.5, socket_timeout=0.5, retry=Retry(NoBackoff(), 0),
        ) as client:
            if not await client.ping():
                raise RedisError('Redis did not acknowledge PING')
            redis.status, redis.reason = 'OK', None
            redis.measured(started)
            started = perf_counter()
            # The worker uses Celery's default queue and Kombu Redis priority buckets.
            # LLEN observes waiting deliveries without consuming or submitting tasks.
            async with client.pipeline(transaction=False) as pipe:
                for priority in Channel.priority_steps:
                    pipe.llen(f'celery{Channel.sep}{priority}' if priority else 'celery')
                waiting = sum(await pipe.execute())
    except (RedisError, OSError, ValueError):
        failed = queue if redis.status == 'OK' else redis
        failed.status, failed.reason = 'UNAVAILABLE', 'probe_failed'
        failed.measured(started)
        if failed is redis:
            queue.reason = 'broker_unavailable'
    else:
        queue.status, queue.reason, queue.counts = 'OK', None, {'waiting': waiting}
        queue.measured(started)
    return redis, queue


@router.get('/system/status')
async def system_status(request: Request) -> SystemStatus:
    revision, imported, database_checks = await run_in_threadpool(_system_database_checks, request)
    redis, queue = await _system_redis_checks()
    api = SystemCheck(component='fastapi', status='OK', source='api_request', checked_at=datetime.now(UTC))
    unchecked = [SystemCheck(component=component, status='NOT_CHECKED', reason='not_observable')
                 for component in ('celery_worker', 'celery_beat', 'nginx', 'ssr', 'frontend')]
    return SystemStatus(revision=revision, imported=imported,
                        checks=[api, database_checks[0], redis, queue, *database_checks[1:], *unchecked])


@router.post('/membership')
def save_membership(request: Request, body: Membership):
    with marketplace(request, permission='users') as (db, actor):
        if 'finance' not in actor['permissions']:
            raise HTTPException(403, 'ต้องมีสิทธิ์การเงินเพื่อจัดการส่วนลด')
        require_confirmed(body.confirmed)
        db.execute(text("""INSERT INTO memberships(id,label,discount) VALUES(:id,:label,:discount)
            ON CONFLICT(id) DO UPDATE SET label=excluded.label,discount=excluded.discount"""), body.model_dump())
        _audit(db, actor['id'], 'admin_membership_saved', 'membership')
        return {'id': body.id}


@router.post('/membership/{membership_id}/delete')
def delete_membership(request: Request, membership_id: str, body: Confirmation):
    with marketplace(request, permission='users') as (db, actor):
        if 'finance' not in actor['permissions']:
            raise HTTPException(403, 'ต้องมีสิทธิ์การเงินเพื่อจัดการส่วนลด')
        require_confirmed(body.confirmed)
        DomainConnection(db).execute('BEGIN IMMEDIATE')
        params = {'id': membership_id}
        if not db.scalar(text('SELECT id FROM memberships WHERE id=:id FOR UPDATE'), params):
            raise HTTPException(404, 'ไม่พบระดับสมาชิก')
        if membership_id == 'standard' or db.scalar(text('SELECT 1 FROM users WHERE membership=:id LIMIT 1'), params):
            raise HTTPException(409, 'ไม่สามารถลบระดับสมาชิกเริ่มต้นหรือที่มีบัญชีใช้งาน')
        if db.scalar(text('SELECT 1 FROM coupons WHERE eligible_membership=:id LIMIT 1'), params):
            raise HTTPException(409, 'ระดับสมาชิกนี้ถูกใช้ในเงื่อนไขคูปอง')
        db.execute(text('DELETE FROM memberships WHERE id=:id'), params)
        _audit(db, actor['id'], 'admin_membership_deleted', 'membership')
        return {'deleted': True}


@router.post('/promotions')
def save_promotion(request: Request, body: ConfirmedPromotion) -> SavedPromotion:
    with marketplace(request, permission='finance') as (db, actor):
        require_confirmed(body.confirmed)
        references = (
            ('memberships', body.eligible_membership),
            ('shop_products', body.eligible_product_id),
            ('game_products', body.eligible_game_id),
        )
        for table, reference in references:
            if reference is not None and db.scalar(
                text(f'SELECT id FROM {table} WHERE id=:id FOR KEY SHARE'), {'id': reference},
            ) is None:
                raise HTTPException(422, 'ไม่พบระดับสมาชิก สินค้า หรือเกมที่ระบุ')
        fields = [field.strip() for field in COUPON_FIELDS.split(',')]
        values = ','.join(f':{field}' for field in fields)
        updates = ','.join(f'{field}=excluded.{field}' for field in fields[1:])
        params = {**body.model_dump(), 'code': body.code.upper()}
        db.execute(text(f'''INSERT INTO coupons({COUPON_FIELDS}) VALUES({values})
            ON CONFLICT(code) DO UPDATE SET {updates}'''), params)
        _audit(db, actor['id'], 'coupon_update', params['code'])
        saved = db.execute(text(f'SELECT {ADMIN_COUPON_FIELDS} FROM coupons WHERE code=:code'), params)
        return SavedPromotion.model_validate(saved.mappings().one())


@router.post('/services')
def save_service(request: Request, body: Service):
    require_confirmed(body.confirmed)
    price = body.price if body.markup_bps is None else (body.cost * (10000 + body.markup_bps) + 5000) // 10000
    if not max(1, body.cost, body.minimum_price) <= price <= 10_000_000 or body.maximum < body.minimum:
        raise HTTPException(422, 'ตรวจสอบราคา ต้นทุน และช่วงจำนวน')
    with marketplace(request, permission='catalog') as (db, actor):
        params = {**body.model_dump(), 'price': price}
        if body.id is None:
            sid = db.scalar(text("""INSERT INTO services(name,category,platform,description,unit,minimum,maximum,
                cost,price,minimum_price,active,refill,cancel,review,markup_bps)
                VALUES(:name,:category,:platform,:description,:unit,:minimum,:maximum,
                       :cost,:price,:minimum_price,0,0,0,'mock',:markup_bps) RETURNING id"""), params)
        else:
            sid = db.scalar(text("""UPDATE services SET name=:name,category=:category,platform=:platform,
                description=:description,unit=:unit,minimum=:minimum,maximum=:maximum,cost=:cost,price=:price,
                minimum_price=:minimum_price,active=0,markup_bps=:markup_bps
                WHERE id=:id AND external_id IS NULL RETURNING id"""), params)
            if sid is None:
                raise HTTPException(404, 'ไม่พบบริการที่แก้ไขได้ในฟอร์มนี้')
        _audit(db, actor['id'], 'admin_service_draft_saved', sid)
        return {'id': sid, 'price': price}


@router.post('/bulk/{menu}')
def bulk_update(request: Request, menu: str, body: Bulk):
    if menu not in BULK_UPDATES:
        raise HTTPException(404, 'เมนูนี้ไม่มีคำสั่งแบบกลุ่ม')
    with marketplace(request, permission=RESOURCES[menu].permission) as (db, actor):
        if menu == 'customers':
            DomainConnection(db).execute('BEGIN IMMEDIATE')
        if menu == 'promotions':
            require_confirmed(body.confirmed)
        ids = sorted(set(body.ids))
        native = [item for item in ids if not (menu == 'services' and item.startswith('social:'))]
        social = [item.removeprefix('social:') for item in ids if item not in native]
        updated = list(db.scalars(text(BULK_UPDATES[menu]), {'ids': native}))
        if social:
            updated.extend(db.scalars(text("""UPDATE social_catalog SET state='Disabled',version=version+1,
                policy_url=NULL,review_note=NULL,reviewer=NULL,reviewed_at=NULL
                WHERE external_id=ANY(:ids) AND state IN ('Approved','Published','Disabled')
                RETURNING 'social:'||external_id"""), {'ids': social}).all())
        if set(updated) != set(ids):
            raise HTTPException(409, 'มีรายการที่ไม่พบหรืออยู่นอกสิทธิ์ ไม่มีการบันทึกชุดนี้')
        if menu == 'customers':
            db.execute(text('DELETE FROM sessions WHERE user_id::text=ANY(:ids)'), {'ids': ids})
        if menu in REVIEW_TARGETS:
            db.execute(text("""UPDATE admin_publication_reviews SET state='superseded'
                WHERE entity=:entity AND reference=ANY(:ids) AND state='pending'"""), {'entity': menu, 'ids': ids})
        for item in updated:
            _audit(db, actor['id'], f'admin_bulk_{menu}', item if menu != 'promotions' else 'promotion')
        return {'updated': len(updated)}


def review_target(db, entity, reference, *, lock=False):
    table, key, _, _, _ = REVIEW_TARGETS[entity]
    suffix = ' FOR UPDATE' if lock else ''
    facts = "(SELECT to_jsonb(d) FROM game_content_details d WHERE d.article_slug=t.slug)" if entity == 'content' else 'NULL'
    snapshot = f"(to_jsonb(t) || jsonb_build_object('_game_facts',{facts}))::text" if entity == 'content' else 'to_jsonb(t)::text'
    row = db.execute(text(f'SELECT t.*,{facts} AS game_facts,{snapshot} AS snapshot FROM {table} t WHERE t.{key}::text=:ref{suffix}'),
                     {'ref': reference}).mappings().first()
    if row is None:
        raise HTTPException(404, 'ไม่พบฉบับร่าง')
    return row, sha256(row['snapshot'].encode()).hexdigest()


def check_publishable(db, entity, row):
    _, _, _, state_key, draft_state = REVIEW_TARGETS[entity]
    if row[state_key] != draft_state:
        raise HTTPException(409, 'รายการต้องอยู่ในสถานะฉบับร่าง')
    if entity == 'products':
        valid = row['price'] > 0 and row['publication_verified']
        valid = valid and (fixture_mode() or (row['content_origin'] == 'admin' and
                    not synthetic(row['name'], row['sku'], row['resale_record'])))
    elif entity == 'content':
        valid = row['verified'] and row['source_url'] and row['publication_verified']
        valid = valid and (fixture_mode() or (row['content_origin'] == 'admin' and
                    not synthetic(row['title'], row['source_url'])))
        if row['category'] in ('skin', 'event') and not fixture_mode():
            facts = row['game_facts']
            valid = valid and facts and facts['verified_at'] and db.scalar(text(
                'SELECT 1 FROM game_products WHERE id=:id AND name=:name AND source=\'live\''),
                {'id': facts['game_id'], 'name': row['game']})
    elif entity == 'images':
        valid = asset_publishable(row) or (fixture_mode() and term24.image_url(row['url'])
                                          and len(row['license_note'].strip()) >= 10)
    else:
        valid = row['price'] >= max(1, row['cost'], row['minimum_price'])
        if row['external_id']:
            valid = valid and provider_sync.is_reviewed(DomainConnection(db), row['external_id'])
    if not valid:
        raise HTTPException(409, 'ตรวจสอบราคา แหล่งที่มา และหลักฐานสิทธิ์ก่อนส่งเผยแพร่')


@router.post('/reviews')
def submit_review(request: Request, body: Submission):
    _, _, permission, _, _ = REVIEW_TARGETS[body.entity]
    with marketplace(request, permission=permission) as (db, actor):
        if body.publish_at and body.entity != 'content':
            raise HTTPException(422, 'ตั้งเวลาเผยแพร่ได้สำหรับบทความ')
        row, digest = review_target(db, body.entity, body.reference, lock=True)
        check_publishable(db, body.entity, row)
        params = {**body.model_dump(), 'digest': digest, 'actor': actor['id']}
        prior = db.execute(text("""SELECT id,fingerprint,submitted_by,publish_at FROM admin_publication_reviews
            WHERE entity=:entity AND reference=:reference AND state='pending' FOR UPDATE"""), params).mappings().first()
        if prior and prior['fingerprint'] == digest:
            if prior['submitted_by'] == actor['id'] and prior['publish_at'] == body.publish_at:
                return {'id': prior['id']}
            raise HTTPException(409, 'ฉบับร่างนี้รอผลการตรวจอยู่')
        if prior:
            db.execute(text("UPDATE admin_publication_reviews SET state='superseded' WHERE id=:id"), {'id': prior['id']})
        rid = db.scalar(text("""INSERT INTO admin_publication_reviews(entity,reference,fingerprint,submitted_by,publish_at)
            VALUES(:entity,:reference,:digest,:actor,:publish_at) RETURNING id"""), params)
        _audit(db, actor['id'], 'admin_review_submitted', rid)
        return {'id': rid}


@router.get('/reviews')
def reviews(request: Request, query: Annotated[ListQuery, Query()]):
    with marketplace(request, staff=True) as (db, actor):
        rights = set(actor['permissions'])
        allowed = [key for key, (_, _, permission, _, _) in REVIEW_TARGETS.items() if permission in rights]
        if not allowed and 'publish' not in rights:
            raise HTTPException(403, 'บัญชีนี้ไม่มีสิทธิ์ดูรายการตรวจ')
        # These values are chosen exclusively from the static registry above.
        scope = 'true' if 'publish' in rights else 'entity IN (' + ','.join(f"'{key}'" for key in allowed) + ')'
        source = f"""SELECT id::text,entity AS label,state AS status,reference,submitted_at,publish_at,decided_at
            FROM admin_publication_reviews WHERE {scope}"""
        return page_resource(db, source, ('id', 'label', 'reference'), query)


@router.get('/reviews/{review_id}')
def review_details(request: Request, review_id: int):
    with marketplace(request, permission='publish') as (db, actor):
        review = db.execute(text("""SELECT entity,reference,submitted_by,state,fingerprint
            FROM admin_publication_reviews WHERE id=:id"""), {'id': review_id}).mappings().first()
        if not review:
            raise HTTPException(404, 'ไม่พบงานตรวจ')
        row, digest = review_target(db, review['entity'], review['reference'])
        changed = digest != review['fingerprint']
        fields = {
            'products': ('name', 'game', 'category', 'description', 'warranty', 'resale_record', 'cost', 'price'),
            'content': ('title', 'summary', 'body', 'category', 'game', 'region', 'source_url', 'starts_at', 'ends_at', 'game_facts'),
            'images': ('url', 'alt', 'source_url', 'license_note', 'role', 'entity', 'reference',
                       'owner_name', 'rights_url', 'usage_scope', 'provenance', 'rights_checked_at', 'rights_expires_at',
                       'http_status', 'media_type', 'health_checked_at'),
            'services': ('name', 'description', 'platform', 'category', 'cost', 'price', 'minimum', 'maximum', 'unit'),
        }[review['entity']]
        return {'draft': {field: row[field] for field in fields},
                'can_decide': review['state'] == 'pending' and review['submitted_by'] != actor['id'] and not changed,
                'changed': changed}


@router.post('/reviews/{review_id}/decision')
def decide_review(request: Request, review_id: int, body: Decision):
    with marketplace(request, permission='publish') as (db, actor):
        params = {'id': review_id, 'actor': actor['id']}
        lookup = text('SELECT * FROM admin_publication_reviews WHERE id=:id')
        candidate = db.execute(lookup, params).mappings().first()
        if not candidate:
            raise HTTPException(404, 'ไม่พบงานตรวจ')
        entity, reference = candidate['entity'], candidate['reference']
        row, digest = review_target(db, entity, reference, lock=True)
        current = db.execute(text(f'{lookup.text} FOR UPDATE'), params).mappings().one()
        if current['submitted_by'] == actor['id']:
            raise HTTPException(403, 'ผู้ส่งตรวจและผู้อนุมัติต้องเป็นคนละบัญชี')
        if current['state'] != 'pending' or current['fingerprint'] != digest:
            raise HTTPException(409, 'ฉบับร่างหรือผลตรวจเปลี่ยนแล้ว กรุณาโหลดรายการล่าสุด')
        if body.decision == 'approve':
            check_publishable(db, entity, row)
            publish = {
                'products': "UPDATE shop_products SET state='published',updated=now() WHERE id::text=:ref",
                'content': """UPDATE market_articles SET state=CASE WHEN :at>now() THEN 'scheduled' ELSE 'published' END,
                              publish_at=coalesce(:at,now()) WHERE slug=:ref""",
                'images': "UPDATE media_assets SET status='approved',reviewed_by=:actor,updated=now() WHERE id::text=:ref",
                'services': 'UPDATE services SET active=1 WHERE id::text=:ref',
            }
            db.execute(text(publish[entity]), {'ref': reference, 'actor': actor['id'], 'at': current['publish_at']})
        state = 'approved' if body.decision == 'approve' else 'rejected'
        db.execute(text("""UPDATE admin_publication_reviews SET state=:state,decided_at=now(),decided_by=:actor
            WHERE id=:id"""), {**params, 'state': state})
        _audit(db, actor['id'], f'admin_review_{state}', review_id)
        return {'state': state}
