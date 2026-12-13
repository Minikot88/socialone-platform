"""Official source settings, editorial metadata queue and factual skin details."""
from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Literal

from fastapi import APIRouter, HTTPException, Request
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import text

from app.api.v1.market_access import marketplace
from app.game_content import availability, manual_reference, registry, source_url

router = APIRouter(tags=['Real game content'])
STAFF = '/staff/game-content'


class SourceSettings(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    news_url: str = Field(max_length=1000)
    mode: str = Field(pattern='^(manual|rss|atom)$')
    enabled: bool = False
    interval_minutes: int = Field(strict=True, ge=60, le=10080)
    access_note: str = Field(default='', max_length=2000)
    access_verified: bool = False


class Details(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    game_id: int = Field(ge=1)
    character_name: str | None = Field(default=None, max_length=120)
    skin_name: str | None = Field(default=None, max_length=160)
    collection: str | None = Field(default=None, max_length=160)
    rarity: str | None = Field(default=None, max_length=80)
    official_price: Decimal | None = Field(default=None, ge=0, max_digits=18, decimal_places=4)
    price_currency: str | None = Field(default=None, min_length=1, max_length=40)
    release_date: date | None = None
    sale_end_date: date | None = None
    availability_note: str = Field(default='', max_length=500)
    source_published_at: AwareDatetime | None = None
    verified: bool = False

    @model_validator(mode='after')
    def facts(self):
        if (self.official_price is None) != (self.price_currency is None):
            raise ValueError('Official price and in-game currency must be recorded together')
        if self.sale_end_date and (not self.release_date or self.sale_end_date < self.release_date):
            raise ValueError('Invalid date-only schedule')
        return self


@router.get(STAFF + '/sources')
def sources(request: Request):
    with marketplace(request, permission='support') as (db, _):
        rows = db.execute(text("""SELECT s.*,g.name,g.code,
            (SELECT count(*) FROM game_content_queue q WHERE q.game_id=s.game_id AND q.state='pending') AS pending
            FROM game_content_sources s JOIN game_products g ON g.id=s.game_id
            WHERE g.source='live' AND g.available=1 ORDER BY g.name,g.id""")).mappings()
        history = db.execute(text('SELECT * FROM game_content_syncs ORDER BY id DESC LIMIT 50')).mappings()
        known = {code: r for r in registry() for code in r['codes']}
        return {'sources': [{**dict(r), 'source_review': (known.get(r['code'], {}).get('source_review', 'unverified')
                                if not r['news_url'] or source_url(r['news_url'],set(known.get(r['code'], {}).get('allowed_hosts',[])))
                                else 'candidate_unverified')}
                            for r in rows], 'history': [dict(r) for r in history]}


@router.post(STAFF + '/sources/{game_id}')
def save_source(request: Request, game_id: int, body: SourceSettings):
    with marketplace(request, permission='support') as (db, actor):
        code = db.scalar(text('SELECT code FROM game_products WHERE id=:id'), {'id': game_id})
        known = next((r for r in registry() if code in r['codes']), None)
        registered = bool(known and source_url(body.news_url,set(known['allowed_hosts'])))
        pending_manual = body.mode=='manual' and not body.enabled and not body.access_verified and manual_reference(body.news_url)
        if not registered and not pending_manual:
            raise HTTPException(422, 'ใช้แหล่ง HTTPS ของเกมที่ลงทะเบียนไว้เท่านั้น')
        if body.enabled and (body.mode == 'manual' or not body.access_verified or len(body.access_note) < 10):
            raise HTTPException(422, 'ระบุสิทธิ์เข้าถึง Feed ก่อนเปิด Scheduled Sync; แหล่ง Manual ใช้ CMS')
        params = {**body.model_dump(exclude={'access_verified'}), 'id': game_id, 'actor': actor['id'],
                  'checked': datetime.now(timezone.utc) if body.access_verified else None}
        changed = db.execute(text("""UPDATE game_content_sources SET news_url=:news_url,mode=:mode,enabled=:enabled,
            interval_minutes=:interval_minutes,access_note=:access_note,checked_at=:checked,
            next_run_at=now(),updated_by=:actor,updated_at=now() WHERE game_id=:id RETURNING game_id"""), params).first()
        if not changed:
            raise HTTPException(404, 'รอ Image Metadata Sync ลงทะเบียนเกมก่อน')
        db.execute(text("INSERT INTO audit_log(actor_id,action,subject) VALUES(:actor,'game_content_source_saved',:id)"), params)
        return {'game_id': game_id}


@router.post(STAFF + '/sources/{game_id}/sync')
def enqueue_sync(request: Request, game_id: int):
    with marketplace(request, permission='support') as (db, _):
        if not db.scalar(text('SELECT 1 FROM game_content_sources WHERE game_id=:id'), {'id': game_id}):
            raise HTTPException(404, 'ไม่พบแหล่งข้อมูล')
        from app.workers.celery_app import celery_app
        task = celery_app.send_task('socialone.official_game_content', kwargs={'game_id': game_id})
        return {'queued': True, 'task_id': task.id}


@router.get(STAFF + '/queue')
def queue(request: Request):
    with marketplace(request, permission='support') as (db, _):
        return {'items': [dict(r) for r in db.execute(text("""SELECT q.*,g.name AS game
            FROM game_content_queue q JOIN game_products g ON g.id=q.game_id
            WHERE q.state='pending' ORDER BY q.last_seen_at DESC LIMIT 100""")).mappings()]}


class QueueReview(BaseModel):
    model_config = ConfigDict(extra='forbid')
    state: str = Field(pattern='^(reviewed|rejected)$')
    article_slug: str | None = Field(default=None, max_length=80)


@router.post(STAFF + '/queue/{item_id}/review')
def review_queue(request: Request, item_id: int, body: QueueReview):
    with marketplace(request, permission='support') as (db, actor):
        row = db.execute(text('SELECT * FROM game_content_queue WHERE id=:id FOR UPDATE'), {'id': item_id}).mappings().first()
        if not row:
            raise HTTPException(404, 'ไม่พบรายการรอตรวจ')
        if body.state == 'reviewed':
            matched = db.scalar(text("""SELECT 1 FROM market_articles a JOIN game_products g ON g.id=:game
                WHERE a.slug=:slug AND a.source_url=:url AND a.game=g.name AND a.state='draft'"""),
                {'game': row['game_id'], 'slug': body.article_slug, 'url': row['url']})
            if not matched:
                raise HTTPException(409, 'ต้องมีฉบับร่าง CMS ที่อ้างประกาศและเกมเดียวกันก่อน')
        db.execute(text('''UPDATE game_content_queue SET state=:state,article_slug=:slug,
            reviewed_by=:actor,reviewed_at=now() WHERE id=:id'''),
            {'state': body.state, 'slug': body.article_slug if body.state == 'reviewed' else None,
             'actor': actor['id'], 'id': item_id})
        db.execute(text('INSERT INTO audit_log(actor_id,action,subject) VALUES(:actor,:action,:id)'),
                   {'actor': actor['id'], 'id': item_id, 'action': 'game_content_queue_' + body.state})
        return {'state': body.state}


@router.get(STAFF + '/details/{slug}')
def staff_details(request: Request, slug: str):
    with marketplace(request, permission='support') as (db, _):
        row = db.execute(text('SELECT * FROM game_content_details WHERE article_slug=:slug'), {'slug': slug}).mappings().first()
        return {'details': dict(row) if row else None}


class ContentFollow(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    game_id: int = Field(strict=True, ge=1, le=2**63-1)
    kind: Literal['character', 'skin', 'event']
    reference: str = Field(min_length=1, max_length=160)
    enabled: bool


@router.get('/game-content/follows')
def content_follows(request: Request):
    with marketplace(request) as (db, actor):
        return {'follows': [dict(r) for r in db.execute(text('''SELECT f.game_id,f.kind,f.reference,g.name AS game
            FROM game_content_follows f JOIN game_products g ON g.id=f.game_id
            WHERE f.user_id=:user ORDER BY g.name,f.kind,f.reference'''), {'user': actor['id']}).mappings()]}


@router.post('/game-content/follows')
def save_content_follow(request: Request, body: ContentFollow):
    from app.api.v1.content import public_article_query
    with marketplace(request) as (db, actor):
        values = {**body.model_dump(exclude={'enabled'}), 'user': actor['id']}
        if body.enabled:
            public_sql = str(public_article_query().compile(compile_kwargs={'literal_binds': True}))
            target = 'd.character_name=:reference' if body.kind == 'character' else 'd.article_slug=:reference AND a.category=:kind'
            if not db.scalar(text(f'''SELECT 1 FROM ({public_sql}) a JOIN game_content_details d ON d.article_slug=a.slug
                WHERE d.game_id=:game_id AND d.verified_at IS NOT NULL AND {target} LIMIT 1'''), values):
                raise HTTPException(404, 'ติดตามได้เฉพาะข้อมูลเกมที่ผ่านการเผยแพร่และตรวจสอบแล้ว')
            db.execute(text('''INSERT INTO game_content_follows(user_id,game_id,kind,reference)
                VALUES(:user,:game_id,:kind,:reference) ON CONFLICT DO NOTHING'''), values)
        else:
            db.execute(text('''DELETE FROM game_content_follows WHERE user_id=:user
                AND game_id=:game_id AND kind=:kind AND reference=:reference'''), values)
        return {'enabled': body.enabled}


@router.get('/game-content/{slug}')
def public_details(request: Request, slug: str):
    from app.api.v1.content import ARTICLE_TABLE, public_article_query
    with marketplace(request, public=True) as (db, _):
        article = db.execute(public_article_query().where(ARTICLE_TABLE.c.slug == slug)).mappings().first()
        if not article:
            raise HTTPException(404, 'ไม่พบเนื้อหาที่ผ่านการเผยแพร่')
        detail = db.execute(text('SELECT * FROM game_content_details WHERE article_slug=:slug'), {'slug': slug}).mappings().first()
        start = article['starts_at'] or (detail['release_date'] if detail and detail['verified_at'] else None)
        end = article['ends_at'] or (detail['sale_end_date'] if detail and detail['verified_at'] else None)
        visible = {key:value for key,value in detail.items() if key != 'verified_by'} if detail else None
        return {'details': visible, 'availability': availability(article['verified'], start, end)}


@router.post(STAFF + '/details/{slug}')
def save_details(request: Request, slug: str, body: Details):
    with marketplace(request, permission='support') as (db, actor):
        row = db.execute(text('SELECT state,source_url,game FROM market_articles WHERE slug=:slug FOR UPDATE'), {'slug': slug}).mappings().first()
        if not row:
            raise HTTPException(404, 'ไม่พบฉบับร่าง')
        if row['state'] != 'draft':
            raise HTTPException(409, 'แก้รายละเอียดในฉบับร่างแล้วส่งตรวจอีกครั้ง')
        game = db.execute(text("SELECT name,code FROM game_products WHERE id=:id AND source='live'"), {'id': body.game_id}).mappings().first()
        known = next((r for r in registry() if game and game['code'] in r['codes']), None)
        if (not game or not known
                or known.get('source_review') not in ('official_page_observed', 'publisher_reference_verified')
                or row['game'] != game['name']
                or not (source_url(row['source_url'], set(known['allowed_hosts']))
                        or row['source_url'] in known.get('manual_detail_urls', ()))):
            raise HTTPException(422, 'แหล่งประกาศและชื่อเกมต้องตรงกับเกมที่เลือก')
        values = {**body.model_dump(exclude={'verified'}), 'slug': slug, 'actor': actor['id'],
                  'verified_at': datetime.now(timezone.utc) if body.verified else None,
                  'source_date_provided': 'source_published_at' in body.model_fields_set}
        fields = tuple(Details.model_fields.keys())
        fields = tuple(f for f in fields if f != 'verified')
        # Column names come only from the static model; all values stay bound.
        updates = ','.join(f'{f}=excluded.{f}' for f in fields if f != 'source_published_at')
        db.execute(text(f"""INSERT INTO game_content_details(article_slug,{','.join(fields)},verified_at,verified_by)
            VALUES(:slug,{','.join(':'+f for f in fields)},:verified_at,:actor)
            ON CONFLICT(article_slug) DO UPDATE SET {updates},
                source_published_at=CASE WHEN :source_date_provided THEN excluded.source_published_at ELSE game_content_details.source_published_at END,
                verified_at=excluded.verified_at,verified_by=excluded.verified_by"""), values)
        db.execute(text("INSERT INTO audit_log(actor_id,action,subject) VALUES(:actor,'game_content_details_saved',:slug)"), values)
        return {'slug': slug}
