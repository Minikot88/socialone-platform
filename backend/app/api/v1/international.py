"""Reviewed translations, personal locale settings, redirects and anonymous SSR data."""
import json
import re
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    TypeAdapter,
    ValidationError,
    field_validator,
)
from sqlalchemy import String, text

from app.api.v1 import affiliate, content, shop
from app.api.v1.compatibility import RouteContext
from app.api.v1.market_access import marketplace
from app.api.v1.shop import _audit
from app.database.legacy_contract import DomainConnection
from app.merchandising import visibility_predicate
from app.publication import fixture_mode
from app.search_knowledge import KNOWLEDGE, KNOWLEDGE_PAGES
from app.site_policy import market_enabled

router = APIRouter(prefix='/api/v1/market', tags=['International publishing'])
PAGES = ('home','games','services','shop','news','skins','events','promotions',*KNOWLEDGE_PAGES)
AFFILIATE_PAGES: dict[str, affiliate.OfferType] = {'offers/gear': 'gear', 'offers/membership': 'membership'}
BUSINESS_PAGES = ('about','contact','policies/terms','policies/privacy','policies/cookies',
                  'policies/refunds','policies/warranty','policies/payments','policies/game-code-delivery')
STATES = ('DRAFT','TRANSLATED','REVIEW_REQUIRED','APPROVED','PUBLISHED')
ENTITIES = {'games': 'game', 'shop': 'product', 'news': 'article'}
PublicSlug = Annotated[str, StringConstraints(pattern=r'^[\w-]{1,100}$')]
PUBLIC_SLUG_ADAPTER = TypeAdapter(PublicSlug)
PUBLIC_PATH = r'^/v4/[a-z]{2,3}(?:-[a-z0-9]{2,8})*/(?:[\w-]+/)*[\w-]*$'


def publishable_affiliate_types(db, request=None):
    if request is not None:
        # Preview profiles can replace rejected source rows with labelled samples.
        return {
            offer_type for offer_type in AFFILIATE_PAGES.values()
            if any(not offer.get('is_sample') for offer in affiliate.public_offers_from_connection(
                db, request, offer_type, limit=1))
        }
    publishable = set()
    for offer_type in AFFILIATE_PAGES.values():
        if not market_enabled(db, offer_type):
            continue
        offers = db.execute(text("""SELECT source_url,destination_url FROM affiliate_offers
            WHERE type=:type AND state='published' AND """ + visibility_predicate('affiliate_' + offer_type, 'id') +
            " ORDER BY last_updated DESC,id DESC"),
            {'type': offer_type}).mappings()
        if any(affiliate.allowed_source(row['source_url']) and affiliate.allowed_destination(row['destination_url'])
               for row in offers):
            publishable.add(offer_type)
    return publishable


def published_paths(db, request=None):
    languages = db.execute(text('SELECT code,html_lang FROM locale_settings WHERE published ORDER BY code')).mappings().all()
    translations = {(r.entity, r.reference, r.locale): r.slug for r in db.execute(text(
        "SELECT entity,reference,locale,slug FROM localized_content WHERE state='PUBLISHED'"))}
    redirects = set(db.scalars(text('SELECT source_path FROM seo_redirects')))
    excluded = set(db.scalars(text('SELECT path FROM search_page_policy WHERE NOT include_in_sitemap')))
    public_games = [
        ('games', str(row['id']), str(row['id']))
        for row in db.execute(content.public_game_search_query(request)).mappings()
    ] if market_enabled(db, 'games') else []
    sources = [
        *[('guides', slug, slug) for slug in KNOWLEDGE],
        *public_games,
        *[('shop', str(row.id), row.sku) for row in db.execute(
            shop.public_product_query(customer_visible_only=True).with_only_columns(
                shop.PRODUCT_TABLE.c.id, shop.PRODUCT_TABLE.c.sku))],
        *[('news', slug, slug) for slug in db.scalars(content.public_article_query().with_only_columns(content.ARTICLE_TABLE.c.slug))],
    ]
    publishable_types = publishable_affiliate_types(db, request)
    paths = {}
    for language in languages:
        code = language['code']
        # Source-language root copy currently exists in Thai. Entity translations have their own reviewed body.
        entries = ['' if p == 'home' else p for p in PAGES] if code == 'th' else []
        # Thai has source copy. Every other locale needs a translation for this market.
        for path, offer_type in AFFILIATE_PAGES.items():
            if offer_type in publishable_types and (code == 'th' or ('page', path, code) in translations):
                entries.append(path)
        for page, ref, source_slug in sources:
            slug = translations.get((ENTITIES.get(page, 'guide'), ref, code), source_slug if code == 'th' else None)
            if slug:
                entries.append(page + '/' + slug)
        candidates = {f'/v4/{code}/{path}' for path in entries} - redirects
        paths[code] = {'canonical': sorted(candidates), 'sitemap': sorted(candidates - excluded)}
    return paths


def _search_inventory(request: Request, *, include_local_fixtures: bool = False):
    if fixture_mode() and not include_local_fixtures:
        return {'sitemaps': {}}
    with marketplace(request, public=True) as (db, _):
        return {'sitemaps': {code: paths['sitemap'] for code, paths in published_paths(db, request).items() if paths['sitemap']}}


@router.get('/search-inventory')
def search_inventory(request: Request):
    return _search_inventory(request)


def local_sitemap_inventory(request: Request):
    """Return a noindex local sitemap preview without exposing QA paths in the API inventory."""
    return _search_inventory(request, include_local_fixtures=True)


class SearchPolicy(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    path: str = Field(min_length=7, max_length=512)
    include_in_sitemap: bool
    emit_schema: bool


@router.post('/staff/seo/policy')
def save_search_policy(request: Request, body: SearchPolicy):
    with marketplace(request, permission='support') as (db, actor):
        if not re.fullmatch(PUBLIC_PATH, body.path):
            raise HTTPException(422, 'Canonical storefront path required')
        allowed = {path for paths in published_paths(db, request).values() for path in paths['canonical']}
        existing = db.scalar(text('SELECT 1 FROM search_page_policy WHERE path=:path'), {'path': body.path})
        if body.path not in allowed and not existing:
            raise HTTPException(404, 'Published canonical page not found')
        db.execute(text("""INSERT INTO search_page_policy(path,include_in_sitemap,emit_schema,updated_by)
            VALUES(:path,:include_in_sitemap,:emit_schema,:actor)
            ON CONFLICT(path) DO UPDATE SET include_in_sitemap=excluded.include_in_sitemap,
            emit_schema=excluded.emit_schema,updated_by=excluded.updated_by,updated=now()"""),
                   {**body.model_dump(), 'actor': actor['id']})
        _audit(db, actor['id'], 'search_policy_saved', body.path)
        return {'saved': True}


def locale_check(code, request):
    with marketplace(request, public=True) as (db, _):
        if not db.scalar(text('SELECT 1 FROM locale_settings WHERE code=:code'), {'code': code}):
            raise HTTPException(404, 'Unsupported locale')


class LocalePreference(BaseModel):
    model_config = ConfigDict(extra='forbid')
    locale: str

    @field_validator('locale')
    @classmethod
    def normalize_locale(cls, value: str) -> str:
        return value.lower()


@router.get('/account/locale')
def account_locale(request: Request):
    with marketplace(request, public=True) as (db, _):
        user = RouteContext(request).session(DomainConnection(db))
        if user is None:
            raise HTTPException(401, 'Sign in required')
        selected = db.scalar(text('SELECT locale FROM account_locales WHERE user_id=:uid'), {'uid': user['id']})
        return {'locale': selected or 'th', 'configured': selected is not None}


@router.post('/account/locale')
def set_account_locale(request: Request, body: LocalePreference):
    locale_check(body.locale, request)
    with marketplace(request, public=True) as (db, _):
        user = RouteContext(request).session(DomainConnection(db), csrf=True)
        if user is None:
            raise HTTPException(401, 'Sign in required')
        db.execute(text('INSERT INTO account_locales VALUES(:uid,:code) ON CONFLICT(user_id) DO UPDATE SET locale=excluded.locale'), {'uid': user['id'], 'code': body.locale})
        return {'locale': body.locale}


class Translation(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    entity: Literal['page','game','product','article','faq','guide']
    reference: str = Field(min_length=1, max_length=80)
    locale: str
    source_locale: str = 'th'
    slug: PublicSlug
    title: str = Field(min_length=1, max_length=160)
    description: str = Field(min_length=1, max_length=500)
    body: str = Field(default='', max_length=12000)
    seo_title: str = Field(min_length=1, max_length=160)
    seo_description: str = Field(min_length=1, max_length=320)
    image_alt: str = Field(default='', max_length=180)
    state: Literal['DRAFT','TRANSLATED','REVIEW_REQUIRED','APPROVED','PUBLISHED']
    expected_version: int = Field(ge=0)

    @field_validator('locale', 'source_locale')
    @classmethod
    def normalize_locales(cls, value: str) -> str:
        return value.lower()


@router.get('/staff/seo')
def seo_overview(request: Request):
    with marketplace(request, permission='support') as (db, _):
        inventory = published_paths(db, request)
        game_ids = [str(row['id']) for row in db.execute(content.public_game_search_query(request)).mappings()]
        coverage = [dict(r) for r in db.execute(text("""
            WITH expected(entity, reference) AS (
                SELECT 'page', unnest(CAST(:pages AS text[]))
                UNION ALL SELECT 'game', unnest(CAST(:games AS text[]))
                UNION ALL SELECT 'product', id::text FROM shop_products WHERE state='published' AND publication_verified AND content_origin='admin' AND """ + visibility_predicate('product', 'id') + """
                UNION ALL SELECT 'article', slug FROM market_articles WHERE state IN ('published','scheduled') AND publication_verified AND content_origin='admin' AND publish_at<=now()
                UNION ALL SELECT 'faq', id::text FROM (SELECT id FROM faq ORDER BY id LIMIT 100) public_faq
                UNION ALL SELECT 'faq', unnest(CAST(:faq AS text[]))
                UNION ALL SELECT 'guide', unnest(CAST(:guides AS text[]))
            )
            SELECT l.code, count(*) AS expected, count(c.locale) FILTER(WHERE c.state='PUBLISHED') AS published,
                count(c.locale) AS started,
                coalesce(jsonb_agg(jsonb_build_object('entity', e.entity, 'reference', e.reference, 'state', c.state)
                    ORDER BY e.entity, e.reference) FILTER(WHERE c.state IS DISTINCT FROM 'PUBLISHED'), '[]'::jsonb) AS pending
            FROM locale_settings l CROSS JOIN expected e
            LEFT JOIN localized_content c ON c.locale=l.code AND c.entity=e.entity AND c.reference=e.reference
            GROUP BY l.code ORDER BY l.code
        """), {'pages': [*PAGES, *BUSINESS_PAGES, *AFFILIATE_PAGES], 'games': game_ids,
              'faq': list(content.FAQ_REFERENCES), 'guides': list(KNOWLEDGE)}).mappings()]
        for row in coverage:
            row['eligible'] = len(inventory.get(row['code'], {}).get('canonical', []))
        return {'locales': [dict(r) for r in db.execute(text('SELECT * FROM locale_settings ORDER BY code')).mappings()],
                'coverage': coverage, 'inventory': inventory,
                'policies': [dict(r) for r in db.execute(text('SELECT path,include_in_sitemap,emit_schema FROM search_page_policy ORDER BY path')).mappings()],
                'translations': [dict(r) for r in db.execute(text('SELECT * FROM localized_content ORDER BY updated DESC LIMIT 300')).mappings()],
                'redirects': [dict(r) for r in db.execute(text('SELECT * FROM seo_redirects ORDER BY source_path')).mappings()],
                'indexing': False, 'tracking': False, 'public_base_url': None, 'environment': 'LOCAL'}


@router.post('/staff/translations')
def save_translation(request: Request, body: Translation):
    locale_check(body.locale, request)
    locale_check(body.source_locale, request)
    if body.entity == 'page' and body.reference not in (*PAGES, *BUSINESS_PAGES, *AFFILIATE_PAGES):
        raise HTTPException(422, 'Unknown public page')
    with marketplace(request, permission='support') as (db, actor):
        controlled_content = body.entity in ('product', 'article') or (body.entity == 'page' and body.reference in BUSINESS_PAGES)
        if controlled_content and body.state in ('APPROVED', 'PUBLISHED'):
            if 'publish' not in actor['permissions']:
                raise HTTPException(403, 'ต้องมีสิทธิ์อนุมัติการเผยแพร่เพื่ออนุมัติคำแปล')
        db.execute(text('SELECT pg_advisory_xact_lock(hashtextextended(:key,0))'), {'key': f'translation:{body.entity}:{body.reference}:{body.locale}'})
        db.execute(text('SELECT pg_advisory_xact_lock(hashtextextended(:key,0))'), {'key': f'localized-slug:{body.entity}:{body.locale}:{body.slug}'})
        duplicate = db.scalar(text('SELECT reference FROM localized_content WHERE entity=:entity AND locale=:locale AND slug=:slug AND reference<>:reference'), body.model_dump())
        if duplicate:
            raise HTTPException(409, 'Localized slug already in use')
        if body.entity == 'game' and body.slug.isdigit() and body.slug != body.reference:
            raise HTTPException(409, 'Localized slug conflicts with a source identifier')
        if body.entity == 'guide' and body.slug in KNOWLEDGE and body.slug != body.reference:
            raise HTTPException(409, 'Localized slug conflicts with a source guide')
        conflicts = {'product': 'SELECT id::text FROM shop_products WHERE sku=:slug', 'article': 'SELECT slug FROM market_articles WHERE slug=:slug'}
        if body.entity in conflicts:
            source = db.scalar(text(conflicts[body.entity]), {'slug': body.slug})
            if source and source != body.reference:
                raise HTTPException(409, 'Localized slug conflicts with source content')
        old = db.execute(text('SELECT * FROM localized_content WHERE entity=:entity AND reference=:reference AND locale=:locale FOR UPDATE'), body.model_dump()).mappings().first()
        if (old['version'] if old else 0) != body.expected_version:
            raise HTTPException(409, 'Translation changed; reload before saving')
        if body.entity == 'guide' or (body.entity == 'faq' and body.reference in content.FAQ_REFERENCES):
            if body.entity == 'guide' and body.reference not in KNOWLEDGE:
                raise HTTPException(404, 'Translation source not found')
        elif body.entity != 'page':
            checks = {
                'product': "SELECT state='published' AND publication_verified AND content_origin='admin' FROM shop_products WHERE id::text=:ref",
                'article': "SELECT state IN ('published','scheduled') AND publication_verified AND content_origin='admin' AND publish_at<=now() FROM market_articles WHERE slug=:ref",
                'faq': "SELECT true FROM (SELECT id FROM faq ORDER BY id LIMIT 100) public_faq WHERE id::text=:ref",
            }
            if body.entity == 'game':
                visible = db.scalar(content.public_game_search_query(request).with_only_columns(
                    content.GAME_PRODUCT_TABLE.c.id).where(
                        content.GAME_PRODUCT_TABLE.c.id.cast(String) == body.reference,
                    ))
            else:
                visible = db.scalar(text(checks[body.entity]), {'ref': body.reference})
            if visible is None:
                raise HTTPException(404, 'Translation source not found')
            if body.state == 'PUBLISHED' and not visible:
                raise HTTPException(409, 'Source must be reviewed and published first')
        previous = old['state'] if old else 'DRAFT'
        if controlled_content and body.entity in ('product', 'article') and body.state == 'APPROVED':
            if old and old['updated_by'] == actor['id'] and not (fixture_mode() and actor['is_owner']):
                raise HTTPException(403, 'ผู้ส่งตรวจคำแปลและผู้อนุมัติต้องเป็นคนละบัญชี')
        fields = ('slug','title','description','body','seo_title','seo_description','image_alt','source_locale')
        if old and body.state in ('APPROVED','PUBLISHED') and any(old[k] != getattr(body,k) for k in fields):
            raise HTTPException(409, 'Changed content requires a new review')
        if body.state != 'DRAFT' and STATES.index(body.state) > STATES.index(previous) + 1:
            raise HTTPException(409, 'Translation review must precede publication')
        needs_body = body.entity in ('article','faq','guide') or body.reference in BUSINESS_PAGES
        if body.state in ('REVIEW_REQUIRED','APPROVED','PUBLISHED') and needs_body and not body.body:
            raise HTTPException(409, 'Translation body is required for review')
        params = {**body.model_dump(), 'actor': actor['id']}
        version = db.scalar(text("""INSERT INTO localized_content(entity,reference,locale,source_locale,slug,title,description,body,seo_title,seo_description,image_alt,state,updated_by)
            VALUES(:entity,:reference,:locale,:source_locale,:slug,:title,:description,:body,:seo_title,:seo_description,:image_alt,:state,:actor)
            ON CONFLICT(entity,reference,locale) DO UPDATE SET source_locale=excluded.source_locale,slug=excluded.slug,title=excluded.title,
            description=excluded.description,body=excluded.body,seo_title=excluded.seo_title,seo_description=excluded.seo_description,
            image_alt=excluded.image_alt,state=excluded.state,updated_by=excluded.updated_by,updated=now(),version=localized_content.version+1 RETURNING version"""), params)
        db.execute(text('INSERT INTO translation_history(entity,reference,locale,version,state,payload,actor_id) VALUES(:entity,:reference,:locale,:v,:state,CAST(:payload AS jsonb),:actor)'),
                   {**params, 'v': version, 'payload': json.dumps(body.model_dump(), ensure_ascii=False)})
        _audit(db, actor['id'], 'translation_saved', f'{body.entity}:{body.reference}:{body.locale}:{version}')
        return {'version': version, 'state': body.state}


class Redirect(BaseModel):
    model_config = ConfigDict(extra='forbid')
    source_path: str = Field(min_length=7, max_length=512)
    target_path: str = Field(min_length=7, max_length=512)
    status: Literal[301,308] = 308


@router.post('/staff/redirects')
def save_redirect(request: Request, body: Redirect):
    if not all(re.fullmatch(PUBLIC_PATH, x) for x in (body.source_path, body.target_path)):
        raise HTTPException(422, 'Only local public locale paths can be redirected')
    for path in (body.source_path, body.target_path):
        locale_check(path.split('/')[2], request)
    private = {
        'login','register','recovery','admin','admin-market','account','profile','settings','security',
        'sessions','change-password','dashboard','wallet','deposit','cart','orders','history',
        'purchases','notifications','game-history','payments','refunds','membership','wishlist',
        'followed-games','support','api','legacy','checkout','payment',
    }
    if any(len(x.split('/'))>3 and x.split('/')[3] in private for x in (body.source_path,body.target_path)):
        raise HTTPException(422, 'Private pages cannot be SEO redirect targets')
    source = body.source_path.rstrip('/') if body.source_path.count('/') > 3 else body.source_path
    target = body.target_path.rstrip('/') if body.target_path.count('/') > 3 else body.target_path
    with marketplace(request, permission='support') as (db, actor):
        db.execute(text("SELECT pg_advisory_xact_lock(hashtextextended('seo-redirects',0))"))
        graph = dict(db.execute(text('SELECT source_path,target_path FROM seo_redirects')).tuples().all())
        if source == target or target in graph or source in graph.values():
            raise HTTPException(409, 'Redirect chains and cycles are disallowed')
        if not any(target in paths['canonical'] for paths in published_paths(db, request).values()):
            raise HTTPException(422, 'Redirect target must be a published canonical page')
        db.execute(text('INSERT INTO seo_redirects(source_path,target_path,status,updated_by) VALUES(:source_path,:target_path,:status,:actor) ON CONFLICT(source_path) DO UPDATE SET target_path=excluded.target_path,status=excluded.status,updated_by=excluded.updated_by,updated=now()'), {'source_path': source, 'target_path': target, 'status': body.status, 'actor': actor['id']})
        _audit(db, actor['id'], 'seo_redirect_saved', source)
        return {'saved': True}


class RedirectRemoval(BaseModel):
    model_config = ConfigDict(extra='forbid')
    source_path: str = Field(min_length=7, max_length=512)


@router.post('/staff/redirects/remove')
def remove_redirect(request: Request, body: RedirectRemoval):
    with marketplace(request, permission='support') as (db, actor):
        db.execute(text("SELECT pg_advisory_xact_lock(hashtextextended('seo-redirects',0))"))
        db.execute(text('DELETE FROM seo_redirects WHERE source_path=:path'), {'path': body.source_path})
        _audit(db, actor['id'], 'seo_redirect_removed', body.source_path)
        return {'saved': True}


@router.get('/render-snapshot')
def render_snapshot(request: Request, locale: str = 'th', path: str = '', source_ref: bool = False,
                    shop_sku: Annotated[str | None, Query(pattern=shop.SKU_PATTERN)] = None):
    locale = locale.lower()
    locale_check(locale, request)
    path = path.strip('/')
    if path in BUSINESS_PAGES:
        with marketplace(request, public=True) as (db, _):
            translation = db.execute(text("""SELECT entity,reference,locale,title,description,body,seo_title,seo_description,image_alt,slug
                FROM localized_content WHERE entity='page' AND reference=:ref AND locale IN (:locale,'th') AND state='PUBLISHED'
                ORDER BY (locale=:locale) DESC LIMIT 1"""), {'ref': path, 'locale': locale}).mappings().first()
        return {'page': path, 'locale': locale, 'fixtures': fixture_mode(), 'canonical_path': path,
                'translation': dict(translation) if translation else None, 'detail': None,
                'catalog': {'games': [], 'services': []}, 'shop': {'products': [], 'recommended': []},
                'articles': [], 'faq': [], 'locales': []}
    if path == 'game-accounts':
        # Keep the navigation destination truthful while the account-classifieds
        # product, seller workflow, and listing-review policy are not implemented.
        return {'page': path, 'locale': locale, 'fixtures': fixture_mode(), 'canonical_path': path,
                'translation': None, 'detail': None, 'catalog': {'games': [], 'services': []},
                'shop': {'products': [], 'recommended': []}, 'articles': [], 'faq': [], 'locales': [],
                'summary': None, 'search_published': False, 'alternates': [],
                'seo_policy': {'include_in_sitemap': False, 'emit_schema': False}}
    parts = path.strip('/').split('/') if path.strip('/') else []
    page = parts[0] if parts else 'home'
    affiliate_market = AFFILIATE_PAGES.get(path)
    source_ref_detail = source_ref and len(parts) == 2 and page in ('games', 'news', 'shop')
    if not source_ref_detail:
        with marketplace(request, public=True) as (db, _):
            redirect = db.execute(text('SELECT target_path,status FROM seo_redirects WHERE source_path=:path'), {'path': f'/v4/{locale}/' + path.strip('/')}).mappings().first()
            if redirect:
                return {'redirect': dict(redirect)}
    if (page not in PAGES and affiliate_market is None) or len(parts) > 2 or (
            len(parts) == 2 and page not in (*ENTITIES, 'guides') and affiliate_market is None):
        raise HTTPException(404, 'Page not found')
    if len(parts) == 2:
        try:
            PUBLIC_SLUG_ADAPTER.validate_python(parts[1])
        except ValidationError:
            raise HTTPException(404, 'Page not found') from None
    with marketplace(request, public=True) as (db, _):
        translations = [dict(r) for r in db.execute(text("SELECT entity,reference,locale,title,description,body,seo_title,seo_description,image_alt,slug FROM localized_content WHERE locale IN (:locale,'th') AND state='PUBLISHED'"), {'locale': locale}).mappings()]
        faqs = content.public_storefront_faq(db) if page in ('faq', 'help') else []
    fallback = {(r['entity'], r['reference']): r for r in translations if r['locale'] == 'th'}
    translations = [r for r in translations if r['locale'] == locale]
    by_source = {(r['entity'], r['reference']): r for r in translations}
    entities = ENTITIES
    # A localized slug resolves to the original immutable business identifier.
    alias_entity = 'guide' if page == 'guides' else entities.get(page)
    alias = None if source_ref_detail else next((r for r in translations if len(parts) == 2 and r['entity'] == alias_entity and r['slug'] == parts[1]), None)
    ref = alias['reference'] if alias else (parts[1] if len(parts) == 2 else '')
    guide_source = KNOWLEDGE.get(ref) if page == 'guides' and ref else None
    guide = {'slug': ref, **guide_source} if guide_source else None
    if page == 'guides' and ref and not guide:
        raise HTTPException(404, 'Guide not found')
    heading = KNOWLEDGE_PAGES.get(page)
    guides = [{'slug': key, **value} for key, value in KNOWLEDGE.items()
              if page in ('knowledge', 'guides') or page == value['section']]
    if affiliate_market:
        catalog_data = {'games': [], 'services': []}
        shop_data = {'products': [], 'recommended': []}
        articles = []
    else:
        catalog_data = content.public_catalog(request)
        shop_data = (shop.exact_product_catalog(request, shop_sku) if shop_sku and parts == ['shop']
                     else shop.product_catalog(request, include_exercise=page == 'shop'))
        articles = content.articles(request)['articles']
    affiliate_offers = affiliate.public_offers_for_request(request, affiliate_market) if affiliate_market else []
    snapshot = {'page': page, 'locale': locale, 'fixtures': fixture_mode(), 'catalog': catalog_data,
                'shop': shop_data, 'articles': articles,
                'affiliate_market': affiliate_market, 'affiliate_offers': affiliate_offers,
                'faq': faqs, 'guide': guide, 'guides': guides, 'detail': None, 'translation': None,
                'heading': guide['title'] if guide else heading[0] if heading else None,
                'summary': guide['summary'] if guide else heading[1] if heading else None}
    if len(parts) == 2 and page == 'games':
        if not ref.isdigit():
            raise HTTPException(404, 'Game not found')
        snapshot['detail'] = content.game_detail(request, int(ref))
    elif len(parts) == 2 and page == 'news':
        snapshot['detail'] = content.article(request, ref)
    elif len(parts) == 2 and page == 'shop':
        snapshot['detail'] = shop.find_catalog_product(request, ref, localized_ref=alias is not None)
        if snapshot['detail'] is None:
            raise HTTPException(404, 'Product not found')
    with marketplace(request, public=True) as (db, _):
        snapshot['locales'] = [dict(r) for r in db.execute(text('SELECT code,html_lang,native_name,direction,published FROM locale_settings ORDER BY code')).mappings()]
        reference = str(snapshot['detail']['id']) if page == 'shop' and snapshot['detail'] else ref
        key = (entities.get(page), reference) if snapshot['detail'] else ('page', path if affiliate_market else page)
        if guide:
            key = ('guide', ref)
        row = by_source.get(key)
        if not affiliate_market:
            row = row or fallback.get(key)
        snapshot['translation'] = row
        translated_detail = snapshot['detail'] or guide
        snapshot['canonical_path'] = page + '/' + row['slug'] if row and row['locale'] == locale and translated_detail else '/'.join(parts)
        alternate_slugs = {}
        if translated_detail or affiliate_market:
            alternate_slugs = dict(db.execute(text("""SELECT locale,slug FROM localized_content
                WHERE entity=:entity AND reference=:reference AND state='PUBLISHED'"""),
                {'entity': key[0], 'reference': key[1]}).tuples().all())
        redirects = {r.source_path: {'target_path': r.target_path, 'status': r.status}
                     for r in db.execute(text('SELECT source_path,target_path,status FROM seo_redirects'))}
        policies = {r.path: {'include_in_sitemap': r.include_in_sitemap, 'emit_schema': r.emit_schema}
                    for r in db.execute(text('SELECT path,include_in_sitemap,emit_schema FROM search_page_policy'))}
        canonical = f'/v4/{locale}/' + snapshot['canonical_path']
        alternatives = []
        published = False
        for language in snapshot['locales']:
            code = language['code']
            if not language['published'] or (code != 'th' and code not in alternate_slugs):
                continue
            candidate = '/'.join(parts)
            if translated_detail:
                slug = alternate_slugs.get(code, snapshot['detail']['sku'] if page == 'shop' else reference)
                candidate = f'{page}/{slug}'
            full_path = f'/v4/{code}/{candidate}'
            if full_path in redirects:
                continue
            published |= code == locale
            if policies.get(full_path, {}).get('include_in_sitemap', True):
                alternatives.append({'lang': language['html_lang'], 'code': code, 'path': candidate})
        affiliate_preview_only = affiliate_market is not None and (
            snapshot['fixtures'] or not any(not offer.get('is_sample') for offer in affiliate_offers))
        snapshot['search_published'] = (
            published and not snapshot['fixtures'] and not source_ref_detail and not affiliate_preview_only)
        snapshot['alternates'] = alternatives if snapshot['search_published'] and any(a['code'] == locale for a in alternatives) else []
        if affiliate_preview_only or (page == 'shop' and snapshot['detail'] and snapshot['detail'].get('is_sample')):
            snapshot['seo_policy'] = {'include_in_sitemap': False, 'emit_schema': False}
        else:
            snapshot['seo_policy'] = policies.get(canonical, {'include_in_sitemap': True, 'emit_schema': True})
        snapshot['redirect'] = None if source_ref_detail else redirects.get(canonical)
    def overlay(item, entity, reference):
        key = (entity, str(reference))
        translated = by_source.get(key) or fallback.get(key)
        if not translated:
            return item
        result = {**item, 'translation': translated}
        if entity == 'faq':
            return result
        if translated['locale'] == locale:
            result['localized_slug'] = translated['slug']
        result['image_alt'] = translated['image_alt'] or item.get('image_alt')
        if entity == 'article':
            result['source_text'] = {k: item[k] for k in ('title','summary','body')}
            result.update(title=item['title'] if item['category'] == 'skin' else translated['title'],
                          summary=translated['description'], body=translated['body'])
        elif entity == 'product':
            result['source_text'] = {k: item[k] for k in ('name','description')}
            result.update(name=translated['title'], description=translated['description'])
        else:
            # Official game names and package IDs/prices retain the provider source.
            result['source_text'] = {'description': item.get('description')}
            result.update(description=translated['description'])
        return result
    snapshot['catalog']['games'] = [overlay(g, 'game', g['id']) for g in snapshot['catalog']['games']]
    snapshot['shop']['products'] = [overlay(p, 'product', p['id']) for p in snapshot['shop']['products']]
    snapshot['shop']['recommended'] = [overlay(p, 'product', p['id']) for p in snapshot['shop']['recommended']]
    snapshot['articles'] = [overlay(a, 'article', a['slug']) for a in snapshot['articles']]
    snapshot['faq'] = [overlay(q, 'faq', q['id']) if 'id' in q else q for q in snapshot['faq']]
    def present_guide(item, reference):
        key = ('guide', reference)
        translated = by_source.get(key) or fallback.get(key)
        if not translated:
            return item
        return {**item, 'title': translated['title'], 'summary': translated['description'],
                'steps': translated['body'].splitlines(), 'source_text': item, 'translation': translated}
    snapshot['guides'] = [present_guide(item, item['slug']) for item in guides]
    if guide:
        snapshot['guide'] = present_guide(guide, ref)
    if snapshot['detail']:
        snapshot['detail'] = overlay(snapshot['detail'], entities[page], reference)
    return snapshot
