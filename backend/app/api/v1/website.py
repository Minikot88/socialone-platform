"""Versioned storefront settings. Only explicit public fields enter the published document."""
import json
import re
from typing import Annotated, Literal, Self
from urllib.parse import urlsplit

from fastapi import APIRouter, HTTPException, Request
from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    StrictBool,
    field_validator,
    model_validator,
)
from sqlalchemy import text

from app.api.v1.market_access import marketplace
from app.api.v1.shop import _audit

router = APIRouter(prefix='/api/v1', tags=['Website management'])
Label = Annotated[str, Field(max_length=160)]
Message = Annotated[str, Field(max_length=500)]
Url = Annotated[str, Field(max_length=1000)]
Id = Annotated[str, Field(pattern=r'^[1-9][0-9]{0,15}$')]
IMAGE_HOSTS = {'24term.in.th', 'cdn.24term.in.th', 'cmsassets.rgpub.io',
               'images.blz-contentstack.com', 'bnetcmsus-a.akamaihd.net'}


def safe_url(value, *, image=False, local=False):
    if not value:
        return value
    if re.search(r'[\s\\\x00-\x1f\x7f]', value) or value.startswith('//'):
        raise ValueError('Invalid link')
    url = urlsplit(value)
    if url.query or url.fragment:
        raise ValueError('Use a public URL without private parameters')
    if value.startswith('/'):
        if (not (image or local) or url.netloc or '..' in url.path or '%' in url.path
                or (image and not url.path.startswith(('/v4/', '/assets/', '/images/', '/api/v1/media/')))):
            raise ValueError('Unsupported local path')
    elif (local or url.scheme != 'https' or not url.hostname or url.username is not None
          or url.password is not None or url.port not in {None, 443} or '%' in url.netloc
          or (image and url.hostname not in IMAGE_HOSTS)):
        raise ValueError('Use a permitted URL')
    if image and not re.search(r'\.(?:png|webp|jpe?g|avif|ico|svg)$', url.path, re.I):
        raise ValueError('Invalid image')
    if local and not re.fullmatch(r'/(?:games|services|shop|game-accounts|offers/(?:gear|membership)|news|promotions|skins|help|pages)(?:/[A-Za-z0-9_-]+)?', url.path):
        raise ValueError('Expected a storefront path')
    return value


class Input(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True, allow_inf_nan=False)


class Brand(Input):
    name: str = Field(default='SocialOne', min_length=1, max_length=80)
    logo_url: Url = ''
    favicon_url: Url = ''

    @field_validator('logo_url', 'favicon_url')
    @classmethod
    def image(cls, v):
        return safe_url(v, image=True)


class Markets(Input):
    games: StrictBool = True
    social: StrictBool = True
    accounts: StrictBool = True
    gear: StrictBool = True
    membership: StrictBool = True


class Footer(Input):
    text: Message = ''


class Hero(Input):
    title: Label = ''
    subtitle: Message = ''
    image_url: Url = ''
    link: Url = ''

    @field_validator('image_url')
    @classmethod
    def image(cls, v):
        return safe_url(v, image=True)

    @field_validator('link')
    @classmethod
    def link_target(cls, v):
        return safe_url(v, local=True)


class Section(Input):
    id: Literal['hero', 'featured_games', 'featured_products', 'news', 'events',
                'contact', 'promotions', 'markets', 'skins']
    enabled: StrictBool
    order: int = Field(strict=True, ge=0, le=1000)
    title: Label = ''
    subtitle: Message = ''


class Home(Input):
    sections: list[Section] = Field(default_factory=list, max_length=14)
    featured_game_ids: list[Id] = Field(default_factory=list, max_length=50)
    featured_product_ids: list[Id] = Field(default_factory=list, max_length=50)

    @model_validator(mode='after')
    def unique_items(self) -> Self:
        for items in ([item.id for item in self.sections], self.featured_game_ids, self.featured_product_ids):
            if len(set(items)) != len(items):
                raise ValueError('Duplicate selection')
        return self


class Contact(Input):
    email: str = Field(default='', max_length=254, pattern=r'^([^@\s]+@[^@\s]+\.[^@\s]+)?$')
    phone: str = Field(default='', max_length=40, pattern=r'^[0-9 +()\-]*$')
    whatsapp_url: Url = ''
    line_url: Url = ''
    facebook_url: Url = ''
    instagram_url: Url = ''
    youtube_url: Url = ''

    @field_validator('whatsapp_url', 'line_url', 'facebook_url', 'instagram_url', 'youtube_url')
    @classmethod
    def social(cls, v):
        return safe_url(v)


class Maintenance(Input):
    enabled: StrictBool = False
    message: Message = ''


    @model_validator(mode='after')
    def require_notice(self) -> Self:
        if self.enabled and not self.message:
            raise ValueError('Missing maintenance notice')
        return self


class Announcement(Input):
    enabled: StrictBool = False
    text: Message = ''
    starts_at: AwareDatetime | None = None
    ends_at: AwareDatetime | None = None

    @model_validator(mode='after')
    def validate_dates(self) -> Self:
        if self.enabled and not self.text:
            raise ValueError('Missing announcement')
        if self.ends_at and self.starts_at and self.ends_at <= self.starts_at:
            raise ValueError('Invalid window')
        return self


class Appearance(Input):
    theme: Literal['dark', 'light'] = 'light'
    default_locale: Literal['th', 'en', 'zh-hans', 'zh-hant', 'ja', 'ko', 'id', 'ms',
                            'vi', 'es', 'pt', 'fr', 'de', 'ar'] = 'th'


class Seo(Input):
    title: Label = ''
    description: Message = ''
    canonical_url: Url = ''
    robots: Literal['noindex', 'index'] = 'noindex'

    @field_validator('canonical_url')
    @classmethod
    def canonical(cls, v):
        return safe_url(v)


class Website(Input):
    brand: Brand = Field(default_factory=Brand)
    header: Markets = Field(default_factory=Markets)
    footer: Footer = Field(default_factory=Footer)
    hero: Hero = Field(default_factory=Hero)
    markets: Markets = Field(default_factory=Markets)
    home: Home = Field(default_factory=Home)
    contact: Contact = Field(default_factory=Contact)
    maintenance: Maintenance = Field(default_factory=Maintenance)
    announcement: Announcement = Field(default_factory=Announcement)
    appearance: Appearance = Field(default_factory=Appearance)
    seo: Seo = Field(default_factory=Seo)


Version = Annotated[int, Field(ge=0, le=2**53-1, strict=True)]


class Change(Input):
    action: Literal['preview', 'publish', 'rollback']
    value: Website | None = None
    version: Version
    target_version: Version | None = None
    confirm: StrictBool = False


def current_site(db):
    row = db.execute(text('SELECT version,value FROM website_revisions ORDER BY version DESC LIMIT 1')).mappings().first()
    return dict(row) if row else {'version': 0, 'value': {}}


def history(db):
    entries = [dict(r) for r in db.execute(text("""SELECT version,created,actor_id AS actor,action,restored_from
        FROM website_revisions ORDER BY version DESC LIMIT 50""")).mappings()]
    if entries:
        entries.append({'version': 0, 'created': None, 'actor': None, 'action': 'initial', 'restored_from': None})
    return entries


def require_owner(actor):
    if not {'roles', 'publish'}.issubset(actor['permissions']):
        raise HTTPException(403, 'ต้องมีสิทธิ์จัดการบทบาทและเผยแพร่')


@router.get('/website')
def public_site(request: Request):
    with marketplace(request, public=True) as (db, _):
        return current_site(db)


@router.get('/admin-center/website')
def admin_site(request: Request):
    with marketplace(request, staff=True) as (db, actor):
        require_owner(actor)
        return {**current_site(db), 'history': history(db)}


@router.post('/admin-center/website')
def change_site(request: Request, body: Change):
    with marketplace(request, staff=True) as (db, actor):
        require_owner(actor)
        if body.action != 'preview':
            if not body.confirm:
                raise HTTPException(422, 'กรุณายืนยันการแก้ไข')
            db.execute(text("SELECT pg_advisory_xact_lock(hashtext('socialone.website.revisions'))"))
        latest = current_site(db)
        if body.version != latest['version']:
            raise HTTPException(409, 'การตั้งค่ามีรุ่นใหม่ กรุณาโหลดอีกครั้ง')
        if body.action == 'rollback':
            target = body.target_version
            if target is None or target >= body.version:
                raise HTTPException(422, 'กรุณาระบุรุ่นก่อนหน้า')
            value = {} if target == 0 else db.scalar(text(
                'SELECT value FROM website_revisions WHERE version=:target'), {'target': target})
            if value is None:
                raise HTTPException(404, 'ไม่พบรุ่นที่ต้องการ')
        else:
            if body.value is None or body.target_version is not None:
                raise HTTPException(422, 'กรุณาระบุการตั้งค่าให้ครบ')
            value = body.value.model_dump(mode='json')
        if body.action == 'preview':
            return {'version': body.version, 'value': value, 'history': history(db)}
        version = body.version + 1
        db.execute(text("""INSERT INTO website_revisions(version,value,actor_id,action,restored_from)
            VALUES(:version,CAST(:value AS jsonb),:actor,:action,:target)"""),
            {'version': version, 'value': json.dumps(value), 'actor': actor['id'],
             'action': body.action, 'target': body.target_version})
        _audit(db, actor['id'], 'website_' + body.action, version)
        return {'version': version, 'value': value, 'history': history(db)}

