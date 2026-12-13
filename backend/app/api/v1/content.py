"""Editorial content and account-owned in-app notifications."""
from collections import Counter
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    model_validator,
)
from sqlalchemy import String, and_, column, func, or_, select, table, text, true
from sqlalchemy.engine import Connection

from app.api.v1.game_content import router as game_content_router
from app.api.v1.market_access import marketplace
from app.api.v1.social_catalog import public_services
from app.merchandising import visibility_predicate
from app.publication import (
    active_exercise_game,
    fixture_mode,
    local_storefront,
    native_preview,
    synthetic,
)
from app.qa_game_media import preview_covers
from app.sample_content import (
    SAMPLE_ARTICLE_PREFIX,
    SAMPLE_ARTICLE_SECTION_SIZE,
)
from app.search_knowledge import FAQ
from app.site_policy import market_enabled
from app.source_media import COMMERCIAL_MEDIA_PREDICATE
from app.source_samples import editorial_samples

router = APIRouter(prefix="/api/v1/market", tags=["Storefront and content"])
router.include_router(game_content_router)


@router.post('/staff/provider-sync')
def enqueue_provider_sync(request: Request):
    import term24

    with marketplace(request, permission='provider'):
        if not term24.enabled():
            raise HTTPException(409, 'ต้องตั้งค่า Key และเปิด Read-Only ก่อน')
        from app.workers.celery_app import celery_app
        task = celery_app.send_task('socialone.sync_catalog', kwargs={'force': True})
        return {'queued': True, 'task_id': task.id}


Category = Literal["news", "announcements", "patch", "skin", "event", "product",
                   "promotion", "maintenance", "guide", "help"]
PUBLIC_ARTICLE_FIELDS = ('slug','title','summary','body','category','game','region','source_url','verified','starts_at','ends_at','publish_at')
ARTICLE_TABLE = table('market_articles', *(column(name) for name in (*PUBLIC_ARTICLE_FIELDS, 'state', 'content_origin', 'publication_verified')))
ARTICLE_IS_SAMPLE = (ARTICLE_TABLE.c.content_origin == 'test').label('is_sample')
PUBLICATION_APPROVED = and_(ARTICLE_TABLE.c.content_origin == 'admin', ARTICLE_TABLE.c.publication_verified.is_(True))
GAME_PRODUCT_TABLE = table('game_products', column('id'), column('name'), column('category'), column('code'), column('source'),
                           column('available'), column('checked'), column('provider_id'))
TERM_RECEIPT = """SELECT created FROM game_sync_log WHERE action='qa-host-read'
    AND outcome='ok' ORDER BY id DESC LIMIT 1"""
TERM_LIVE_RECEIPT = """SELECT created FROM game_sync_log
    WHERE action IN ('sync','scheduled-sync') AND outcome='ok'
    ORDER BY id DESC LIMIT 1"""


def _catalog_receipt(request=None):
    if native_preview():
        return TERM_RECEIPT
    if local_storefront():
        return TERM_LIVE_RECEIPT
    return None


def _qa_exercise_game(request=None):
    return active_exercise_game(request) if native_preview() else None


def _verified_product(request=None):
    receipt = _catalog_receipt(request)
    if not receipt:
        return true()
    verified = and_(GAME_PRODUCT_TABLE.c.source == 'live', GAME_PRODUCT_TABLE.c.provider_id == '24term',
                    GAME_PRODUCT_TABLE.c.checked == text(f"({receipt})"))
    exercise = _qa_exercise_game(request)
    if exercise:
        qa_exercise = and_(GAME_PRODUCT_TABLE.c.source == 'live', GAME_PRODUCT_TABLE.c.provider_id == '24term',
                           GAME_PRODUCT_TABLE.c.category == 'QA', GAME_PRODUCT_TABLE.c.code == exercise)
        return or_(verified, qa_exercise)
    return verified


def _verified_game_sql(request):
    # Main and QA public catalogs must match an exact successful provider receipt.
    receipt = _catalog_receipt(request)
    if not receipt:
        return "TRUE", {}
    match = f"g.source='live' AND g.provider_id='24term' AND g.checked=({receipt})"
    exercise = _qa_exercise_game(request)
    if exercise:
        return (f"({match} OR (g.source='live' AND g.provider_id='24term' AND "
                "g.category='QA' AND g.code=:exercise_game))", {"exercise_game": exercise})
    return match, {}


def _verified_package_sql(request=None, alias='p'):
    receipt = _catalog_receipt(request)
    if not receipt:
        return ""
    checked = f"{alias}.checked=({receipt})"
    exercise = _qa_exercise_game(request)
    if exercise:
        # Both callers join the owning game as g. Bind the exercise id just like the game predicate.
        checked = (f"({checked} OR (g.source='live' AND g.provider_id='24term' "
                   "AND g.available=1 AND g.category='QA' AND g.code=:exercise_game))")
    return " AND " + checked


def _verified_package_predicate(request=None):
    receipt = _catalog_receipt(request)
    if not receipt:
        return true()
    verified = GAME_PACKAGE_TABLE.c.checked == text(f"({receipt})")
    exercise = _qa_exercise_game(request)
    if exercise:
        return or_(verified, and_(GAME_PRODUCT_TABLE.c.category == 'QA',
                                  GAME_PRODUCT_TABLE.c.code == exercise,
                                  GAME_PRODUCT_TABLE.c.provider_id == '24term'))
    return verified


def _preview_count_sql(request):
    # Only expose the size of the last import to QA. Draft names, prices and
    # provider IDs stay in the permission-checked staff catalog.
    if not native_preview(request) and not local_storefront():
        return ""
    return """(SELECT count(*) FROM game_packages synced
        WHERE synced.game_id=g.id AND synced.available=1 AND synced.checked=g.checked) AS synced_packages,"""


GAME_PACKAGE_TABLE = table('game_packages', *(column(name) for name in ('id', 'game_id', 'name', 'retail', 'available', 'published', 'checked')))
FAQ_REFERENCES = {f"help-{item['guide']}": item for item in FAQ}


def _public_faq_rows(db):
    faq = db.execute(text("SELECT id,question,answer FROM faq ORDER BY id LIMIT 100")).mappings()
    return [dict(row) for row in faq]


def public_storefront_faq(db):
    """Return the public FAQ projection with the renderer's curated-question overrides."""
    faqs = {item['question']: item for item in _public_faq_rows(db)}
    faqs.update((item['question'], {**item, 'id': key}) for key, item in FAQ_REFERENCES.items())
    return list(faqs.values())


def _storefront_sync_metadata(db):
    """Expose only counts and timestamps from successful live local sync receipts."""
    term = db.execute(text("""SELECT created AS at,games,packages FROM game_sync_log
        WHERE action IN ('sync','scheduled-sync') AND outcome='ok'
        ORDER BY id DESC LIMIT 1""")).mappings().first()
    social = db.execute(text("""SELECT created AS at,
        (summary::jsonb->>'received')::int AS services,
        (summary::jsonb->>'categories')::int AS categories FROM provider_sync_log
        WHERE action='services' AND outcome='ok'
          AND summary::jsonb->>'origin' IN ('cli','manual','scheduled','admin_schedule') AND summary::jsonb->>'complete'='true'
        ORDER BY id DESC LIMIT 1""")).mappings().first()
    pending = db.scalar(text("""SELECT count(*) FROM game_packages p
        JOIN game_products g ON g.id=p.game_id
        WHERE g.source='live' AND p.available=1 AND p.published=0"""))
    return {
        'term_sync': dict(term) if term else dict(at=None, games=0, packages=0),
        'social_sync': dict(social) if social else dict(at=None, services=0, categories=0),
        'pending_packages': int(pending or 0),
    }


def _search_game_category():
    override = table('market_merchandising', column('entity_type'), column('entity_id'), column('category'))
    category = select(override.c.category).where(
        override.c.entity_type == 'game', override.c.entity_id == GAME_PRODUCT_TABLE.c.id.cast(String),
    ).correlate(GAME_PRODUCT_TABLE).scalar_subquery()
    return func.coalesce(category, GAME_PRODUCT_TABLE.c.category).label('category')


def public_game_search_query(request=None):
    return select(GAME_PRODUCT_TABLE.c.id, GAME_PRODUCT_TABLE.c.name, _search_game_category()).where(
        GAME_PRODUCT_TABLE.c.available == 1, GAME_PRODUCT_TABLE.c.source == 'live', _verified_product(request),
        text(visibility_predicate('game', 'game_products.id')),
    ).order_by(GAME_PRODUCT_TABLE.c.id.desc())


def public_game_package_search_query(request=None):
    """Return the identifiers and names of packages visible on public game detail pages."""
    return select(
        GAME_PRODUCT_TABLE.c.id.label('game_id'), GAME_PRODUCT_TABLE.c.name.label('game_name'),
        _search_game_category(), GAME_PACKAGE_TABLE.c.id.label('package_id'),
        GAME_PACKAGE_TABLE.c.name.label('package_name'),
    ).select_from(GAME_PRODUCT_TABLE.join(GAME_PACKAGE_TABLE, GAME_PACKAGE_TABLE.c.game_id == GAME_PRODUCT_TABLE.c.id)).where(
        GAME_PRODUCT_TABLE.c.available == 1, GAME_PRODUCT_TABLE.c.source == 'live', _verified_product(request),
        GAME_PACKAGE_TABLE.c.available == 1, GAME_PACKAGE_TABLE.c.published == 1,
        _verified_package_predicate(request),
        GAME_PACKAGE_TABLE.c.retail > 0,
        text(visibility_predicate('game', 'game_products.id')),
        text(visibility_predicate('package', 'game_packages.id')),
    ).order_by(GAME_PRODUCT_TABLE.c.id, GAME_PACKAGE_TABLE.c.id)


def public_article_query():
    cover = """FROM media_assets a WHERE a.entity='article' AND a.reference=market_articles.slug
        AND a.status='approved' AND a.role='cover' AND (a.rights_expires_at IS NULL OR a.rights_expires_at>now())
        ORDER BY a.id DESC LIMIT 1"""
    bangkok_today = "(now() AT TIME ZONE 'Asia/Bangkok')::date"
    query = select(*(ARTICLE_TABLE.c[name] for name in PUBLIC_ARTICLE_FIELDS), ARTICLE_IS_SAMPLE,
                   text(f'(SELECT a.url {cover}) AS image'), text(f'(SELECT a.alt {cover}) AS image_alt'),
                   text(f'(SELECT a.owner_name {cover}) AS image_credit'),
                   text("(SELECT release_date FROM game_content_details WHERE article_slug=market_articles.slug) AS release_date"),
                   text("(SELECT sale_end_date FROM game_content_details WHERE article_slug=market_articles.slug) AS sale_end_date"),
                   text("(SELECT game_id FROM game_content_details WHERE article_slug=market_articles.slug) AS game_id"),
                   text("(SELECT character_name FROM game_content_details WHERE article_slug=market_articles.slug) AS character_name"),
                   text("(SELECT skin_name FROM game_content_details WHERE article_slug=market_articles.slug) AS skin_name"),
                   text("""COALESCE((SELECT jsonb_agg(jsonb_build_object('role',a.role,'url',a.url,'alt',a.alt,'owner_name',a.owner_name) ORDER BY a.id)
                       FROM media_assets a WHERE a.entity='article' AND a.reference=market_articles.slug
                       AND a.status='approved' AND a.role<>'cover' AND (a.rights_expires_at IS NULL OR a.rights_expires_at>now())),'[]'::jsonb) AS assets"""),
                   text(f"""CASE WHEN NOT verified THEN 'unverified'
                       WHEN ends_at<=now() OR (ends_at IS NULL AND EXISTS(SELECT 1 FROM game_content_details d WHERE d.article_slug=market_articles.slug AND d.verified_at IS NOT NULL AND d.sale_end_date<{bangkok_today})) THEN 'ended'
                       WHEN starts_at>now() OR (starts_at IS NULL AND EXISTS(SELECT 1 FROM game_content_details d WHERE d.article_slug=market_articles.slug AND d.verified_at IS NOT NULL AND d.release_date>{bangkok_today})) THEN 'upcoming'
                       WHEN starts_at<=now() OR (starts_at IS NULL AND EXISTS(SELECT 1 FROM game_content_details d WHERE d.article_slug=market_articles.slug AND d.verified_at IS NOT NULL AND d.release_date<={bangkok_today})) THEN 'available'
                       ELSE 'unverified' END AS availability""")).where(
        ARTICLE_TABLE.c.state.in_(('scheduled', 'published')), ARTICLE_TABLE.c.publish_at <= func.now(),
    )
    if native_preview():
        # Rehearsal admin review scenarios publish test articles under a reserved slug.
        return query.where(PUBLICATION_APPROVED, ~ARTICLE_TABLE.c.slug.regexp_match('^studio-[0-9a-f]{10}$'))
    return query if fixture_mode() else query.where(PUBLICATION_APPROVED)


def sample_article_rows(db: Connection) -> list[dict]:
    """Fill local editorial categories without shadowing published slugs or granting fixture rights."""
    if not (fixture_mode() or local_storefront()):
        return []
    samples = editorial_samples(db)
    categories = {row['category'] for row in samples}
    sample_slugs = {row['slug'] for row in samples}
    public_keys = public_article_query().with_only_columns(ARTICLE_TABLE.c.slug, ARTICLE_TABLE.c.category).where(
        or_(ARTICLE_TABLE.c.category.in_(sorted(categories)), ARTICLE_TABLE.c.slug.in_(sorted(sample_slugs))),
    )
    published = list(db.execute(public_keys).mappings())
    counts = Counter(row['category'] for row in published)
    occupied_slugs = {row['slug'] for row in published}
    fallback = []
    for sample in samples:
        category = sample['category']
        managed = sample.pop('_managed', False)
        if sample['slug'] in occupied_slugs or (counts[category] >= SAMPLE_ARTICLE_SECTION_SIZE and not managed):
            continue
        fallback.append(sample)
        counts[category] += 1
    return sorted(fallback, key=lambda row: row['publish_at'], reverse=True)


class Article(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    slug: str = Field(pattern=r"^[a-z0-9][a-z0-9-]{1,79}$")
    title: str = Field(min_length=1, max_length=160)
    summary: str = Field(min_length=1, max_length=500)
    body: str = Field(min_length=1, max_length=12000)
    category: Category
    game: str = Field(default="", max_length=120)
    region: str = Field(default="", max_length=80)
    source_url: HttpUrl | None = None
    verified: bool = False
    starts_at: AwareDatetime | None = None
    ends_at: AwareDatetime | None = None
    publish_at: AwareDatetime | None = None
    state: Literal["draft", "scheduled", "published", "archived"] = "draft"
    publication_verified: bool = False

    @model_validator(mode="after")
    def valid_dates_and_source(self):
        if self.verified and not self.source_url:
            raise ValueError("Verified articles require a source")
        if self.category in {"skin", "event"} and not self.game:
            raise ValueError("Game is required")
        if self.ends_at and (not self.starts_at or self.ends_at < self.starts_at):
            raise ValueError("Invalid event dates")
        if self.state == "scheduled" and self.publish_at is None:
            raise ValueError("Scheduled articles require a date")
        return self


class Follow(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    game: str = Field(min_length=1, max_length=120)
    enabled: bool


class ReadNotice(BaseModel):
    model_config = ConfigDict(extra='forbid')
    event_id: int | None = Field(default=None, strict=True, ge=1, le=2**63-1)


@router.get("/articles")
def articles(request: Request):
    with marketplace(request, public=True) as (db, _):
        query = public_article_query()
        if fixture_mode():
            query = query.order_by(PUBLICATION_APPROVED.desc())
        query = query.order_by(ARTICLE_TABLE.c.publish_at.desc(), ARTICLE_TABLE.c.slug).limit(100)
        published = [dict(row) for row in db.execute(query).mappings()]
        if len(published) < 100:
            published.extend(sample_article_rows(db)[:100 - len(published)])
        return {"articles": published}


@router.get("/articles/{slug}")
def article(request: Request, slug: str):
    with marketplace(request, public=True) as (db, _):
        row = db.execute(public_article_query().where(ARTICLE_TABLE.c.slug == slug)).mappings().first()
        if row:
            return dict(row)
        if slug.startswith(SAMPLE_ARTICLE_PREFIX):
            for sample in sample_article_rows(db):
                if sample['slug'] == slug:
                    return sample
        raise HTTPException(404, "ไม่พบบทความ")


@router.get("/staff/articles")
def staff_articles(request: Request, slug: str = ''):
    with marketplace(request, permission="support") as (db, _):
        rows = db.execute(text("""SELECT * FROM market_articles WHERE (:slug='' OR slug=:slug)
            ORDER BY publish_at DESC NULLS FIRST,slug LIMIT 100"""), {'slug': slug}).mappings()
        return {"articles": [dict(row) for row in rows]}


@router.post("/staff/articles")
def save_article(request: Request, draft: Article):
    with marketplace(request, permission="support") as (db, user):
        test = fixture_mode()
        if draft.state in ('published', 'scheduled') and not (test and user['is_owner']):
            raise HTTPException(409, 'บันทึกฉบับร่างและส่งตรวจจาก Admin Center ก่อนเผยแพร่')
        recorded = draft.model_dump(mode="json")
        recorded['origin'] = 'test' if test or synthetic(draft.title, draft.source_url) else 'admin'
        recorded["author"] = user["id"]
        saved = db.execute(text("""
            INSERT INTO market_articles(slug,title,summary,body,category,game,region,source_url,verified,
                                        starts_at,ends_at,author_id,state,publication_verified,content_origin,publish_at)
            VALUES (:slug,:title,:summary,:body,:category,:game,:region,:source_url,:verified,
                    :starts_at,:ends_at,:author,:state,:publication_verified,:origin,
                    CASE WHEN :state='published' THEN now() WHEN :state='scheduled' THEN :publish_at END)
            ON CONFLICT (slug) DO UPDATE SET title=excluded.title,summary=excluded.summary,body=excluded.body,
                category=excluded.category,game=excluded.game,region=excluded.region,source_url=excluded.source_url,
                verified=excluded.verified,starts_at=excluded.starts_at,ends_at=excluded.ends_at,state=excluded.state,
                publication_verified=excluded.publication_verified,
                content_origin=CASE WHEN market_articles.content_origin='test' THEN 'test' ELSE excluded.content_origin END,
                publish_at=CASE WHEN market_articles.state='published' AND excluded.state='published'
                                THEN market_articles.publish_at ELSE excluded.publish_at END
            WHERE market_articles.state NOT IN ('published','scheduled')
               OR (:fixture_owner AND market_articles.content_origin='test')
            RETURNING slug
        """), {**recorded, 'fixture_owner': bool(test and user['is_owner'])}).scalar_one_or_none()
        if saved is None:
            raise HTTPException(409, 'บทความที่ส่งตรวจหรือเผยแพร่แล้วแก้ไขผ่านช่องทางฉบับร่างไม่ได้; ใช้ Admin Center เพื่อเก็บถาวร หรือสร้างฉบับร่างใหม่')
        db.execute(text("""
            INSERT INTO audit_log(actor_id,action,subject) VALUES (:author,'market_article_saved',:slug)
        """), recorded)
        return {"slug": saved}


@router.get("/help")
def help_content(request: Request):
    with marketplace(request, public=True) as (db, _):
        return {"faq": _public_faq_rows(db)}


@router.get("/follows")
def follows(request: Request):
    with marketplace(request) as (db, user):
        games = db.scalars(text("SELECT game FROM market_game_follows WHERE user_id=:user ORDER BY game"),
                           {"user": user["id"]})
        return {"games": list(games)}


@router.post("/follows")
def save_follow(request: Request, body: Follow):
    with marketplace(request) as (db, user):
        params = {"game": body.game.casefold(), "user": user["id"]}
        if body.enabled:
            db.execute(text("""
                INSERT INTO market_game_follows(user_id,game) VALUES (:user,:game) ON CONFLICT DO NOTHING
            """), params)
        else:
            db.execute(text("DELETE FROM market_game_follows WHERE user_id=:user AND game=:game"), params)
        return {"enabled": body.enabled}


@router.get("/notifications")
def notifications(request: Request, before: int = Query(2**63-1, ge=1, le=2**63-1),
                  limit: int = Query(100, ge=1, le=100)):
    with marketplace(request, signed_in=True) as (db, user):
        params = {"user": user["id"], 'before': before, 'limit': limit+1}
        rows = db.execute(text("""
            SELECT n.event_id,n.read_at,e.kind,e.reference,e.title,e.published_at FROM market_notifications n
            JOIN market_outbox e ON e.id=n.event_id WHERE n.user_id=:user AND n.event_id<:before
            ORDER BY n.event_id DESC LIMIT :limit
        """), params).mappings().all()
        unread = db.scalar(text("""
            SELECT count(*) FROM market_notifications WHERE user_id=:user AND read_at IS NULL
        """), params)
        return {"items": [dict(row) for row in rows[:limit]], "unread": unread,
                'next_before': rows[limit-1]['event_id'] if len(rows)>limit else None}


@router.get('/notifications/unread')
def unread_notifications(request: Request):
    with marketplace(request, signed_in=True) as (db, user):
        return {'unread': db.scalar(text('''SELECT count(*) FROM market_notifications
            WHERE user_id=:uid AND read_at IS NULL'''), {'uid': user['id']})}


@router.post("/notifications/read")
def read_notifications(request: Request, body: ReadNotice):
    with marketplace(request, signed_in=True) as (db, user):
        params = {"user": user["id"]}
        query = "UPDATE market_notifications SET read_at=now() WHERE user_id=:user AND read_at IS NULL"
        if body.event_id is not None:
            query += " AND event_id=:id"
            params["id"] = body.event_id
        db.execute(text(query), params)
        return {"ok": True}


@router.post('/staff/notifications/{event_id}/retry')
def retry_notification(request: Request, event_id: int):
    if not 1 <= event_id <= 2**63-1:
        raise HTTPException(422, 'รหัสเหตุการณ์ไม่ถูกต้อง')
    with marketplace(request, permission='support') as (db, user):
        params = {'id': event_id, 'actor': user['id']}
        if db.scalar(text('''UPDATE market_outbox SET failed_at=NULL,attempts=0,next_attempt_at=now()
            WHERE id=:id AND failed_at IS NOT NULL AND processed_at IS NULL RETURNING id'''), params) is None:
            raise HTTPException(409, 'ส่งใหม่ได้เฉพาะการแจ้งเตือนที่ล้มเหลว')
        db.execute(text("INSERT INTO audit_log(actor_id,action,subject) VALUES(:actor,'notification_retry',:id)"), params)
        return {'queued': True}



@router.get("/catalog")
def public_catalog(request: Request):
    with marketplace(request, public=True) as (db, _):
        games = db.execute(public_game_query(request=request)).mappings() if market_enabled(db, 'games') else []
        services = public_services(db, request=request) if market_enabled(db, 'social') else []
        result: dict = {"games": [dict(row) for row in games], "services": services}
        if native_preview(request):
            preview_covers(db, request, result["games"])
            latest = db.execute(text("""SELECT created AS at,games,packages FROM game_sync_log
                WHERE action='qa-host-read' AND outcome='ok' ORDER BY id DESC LIMIT 1""")).mappings().first()
            social = db.execute(text("""SELECT created AS at, (summary::jsonb->>'received')::int AS services,
                (summary::jsonb->>'categories')::int AS categories FROM provider_sync_log
                WHERE action='services' AND outcome='ok' AND summary::jsonb->>'origin'='qa-host-read'
                AND summary::jsonb->>'complete'='true' ORDER BY id DESC LIMIT 1""")).mappings().first()
            result['term_sync'] = dict(latest) if latest else dict(at=None, games=0, packages=0)
            result['social_sync'] = dict(social) if social else dict(at=None, services=0, categories=0)
        elif local_storefront():
            # Public storefront metadata is aggregate-only and comes from successful
            # real provider sync receipts. Draft package/service details remain private.
            result.update(_storefront_sync_metadata(db))
        return result


def public_game_query(limit: int | None = 200, *, request=None):
    visibility, params = _verified_game_sql(request)
    sql = ("""
        SELECT """ + _preview_count_sql(request) + f""" g.id,g.name,COALESCE(mm.category,g.category) AS category,g.source,
            COALESCE(mm.featured::integer,g.popular) AS popular,
            cover.image,cover.image_alt,cover.image_credit,
            COALESCE((SELECT jsonb_agg(jsonb_build_object('role',a.role,'url',a.url,'alt',a.alt,'owner_name',a.owner_name) ORDER BY a.id)
                FROM media_assets a WHERE a.entity='game' AND a.reference=g.id::text
                AND {COMMERCIAL_MEDIA_PREDICATE}),'[]'::jsonb) AS assets,
            min(p.retail) AS price FROM game_products g
        LEFT JOIN game_packages p ON p.game_id=g.id AND p.available=1 AND p.published=1 AND p.retail>0"""
        + _verified_package_sql(request) + " AND " + visibility_predicate('package', 'p.id') + f"""
        LEFT JOIN market_merchandising mm ON mm.entity_type='game' AND mm.entity_id=g.id::text
        LEFT JOIN LATERAL (SELECT a.url AS image,a.alt AS image_alt,a.owner_name AS image_credit FROM media_assets a
            WHERE a.entity='game' AND a.reference=g.id::text AND a.role='cover'
            AND {COMMERCIAL_MEDIA_PREDICATE} ORDER BY a.id DESC LIMIT 1) cover ON true
        WHERE g.available=1 AND g.source='live' AND """ + visibility_predicate('game', 'g.id') + " AND " + visibility + """
        GROUP BY g.id,mm.category,mm.featured,mm.sort_order,cover.image,cover.image_alt,cover.image_credit
        ORDER BY mm.sort_order NULLS FIRST,g.id DESC
    """)
    if limit is not None:
        sql += f" LIMIT {limit}"
    return text(sql).bindparams(**params)


def game_detail_packages_query(request=None):
    """Public package projection with merchandising visibility and presentation fields."""
    _, params = _verified_game_sql(request)
    return text(f"""SELECT p.id,p.name,p.retail,COALESCE(mm.category,g.category) AS category,
            COALESCE(mm.sort_order,0) AS sort_order,COALESCE(mm.featured,false) AS featured,
            cover.url AS image,cover.alt AS image_alt,cover.owner_name AS image_credit
        FROM game_packages p JOIN game_products g ON g.id=p.game_id
        LEFT JOIN market_merchandising mm ON mm.entity_type='package' AND mm.entity_id=p.id::text
        LEFT JOIN LATERAL (SELECT a.url,a.alt,a.owner_name FROM media_assets a WHERE a.entity='package'
            AND a.reference=p.id::text AND a.role IN ('cover','package')
            AND {COMMERCIAL_MEDIA_PREDICATE} ORDER BY a.id DESC LIMIT 1) cover ON true
        WHERE p.game_id=:id AND p.available=1 AND p.published=1 AND p.retail>0""" +
        _verified_package_sql(request) + """
          AND (mm.visible IS NULL OR mm.visible)
          AND (mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP)
        ORDER BY COALESCE(mm.sort_order,0),p.retail,p.id""").bindparams(**params)


@router.get("/staff/tickets")
def support_queue(request: Request):
    with marketplace(request, permission="support") as (db, _):
        rows = db.execute(text("""
            SELECT id,subject,message,status,reply FROM tickets ORDER BY id DESC LIMIT 100
        """)).mappings()
        return {"tickets": [dict(row) for row in rows]}


@router.get('/games/{game_id}')
def game_detail(request: Request, game_id: int):
    visibility, params = _verified_game_sql(request)
    with marketplace(request, public=True) as (db, _):
        row = db.execute(text("""SELECT """ + _preview_count_sql(request) + f""" g.id,g.name,g.description,COALESCE(mm.category,g.category) AS category,cover.image,cover.image_alt,cover.image_credit,
            COALESCE((SELECT jsonb_agg(jsonb_build_object('role',a.role,'url',a.url,'alt',a.alt,'owner_name',a.owner_name) ORDER BY a.id)
                FROM media_assets a WHERE a.entity='game' AND a.reference=g.id::text
                AND {COMMERCIAL_MEDIA_PREDICATE}),'[]'::jsonb) AS assets
            FROM game_products g LEFT JOIN market_merchandising mm ON mm.entity_type='game' AND mm.entity_id=g.id::text
            LEFT JOIN LATERAL (
                SELECT a.url AS image,a.alt AS image_alt,a.owner_name AS image_credit FROM media_assets a WHERE a.entity='game'
                AND a.reference=g.id::text AND a.role='cover'
                AND {COMMERCIAL_MEDIA_PREDICATE} ORDER BY a.id DESC LIMIT 1
            ) cover ON true WHERE g.id=:id AND g.source='live' AND g.available=1 AND """ + visibility_predicate('game', 'g.id') +
            " AND " + visibility),
            {'id': game_id, **params}).mappings().first()
        if not row:
            raise HTTPException(404, 'ไม่พบเกมที่เปิดให้บริการ')
        packages = db.execute(game_detail_packages_query(request), {'id': game_id}).mappings()
        detail = {**dict(row), 'packages': [dict(p) for p in packages]}
        preview_covers(db, request, [detail])
        return detail
