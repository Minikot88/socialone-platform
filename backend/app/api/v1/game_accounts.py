"""Staff-reviewed, contact-only game-account listings; SocialOne never sells or delivers."""
from __future__ import annotations

import hashlib
import ipaddress
import json
from datetime import datetime, timedelta, timezone
from typing import Annotated, Literal
from urllib.parse import urlsplit

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)
from sqlalchemy import text

from app.api.v1.market_access import marketplace
from app.publication import fixture_mode, local_storefront, native_preview, synthetic
from app.sample_accounts import _matches as sample_matches
from app.sample_market import list_samples

router = APIRouter(prefix="/api/v1/market/game-accounts", tags=["Game account classifieds"])
ContactKind = Literal["line", "facebook"]
ReviewDecision = Literal["approve", "reject"]
_CONTACT_HOST_KIND = {
    "line.me": "line", "lin.ee": "line", "facebook.com": "facebook", "www.facebook.com": "facebook",
}
_CONTACT_CONSENT_MAX_AGE_DAYS = 365
# SQLAlchemy text() treats :443 as a parameter. Use a literal colon character class.
_PUBLIC_CONTACT_ELIGIBILITY_SQL = " AND ".join((
    "l.seller_contact_consent_reference IS NOT NULL",
    "l.seller_contact_consent_at IS NOT NULL",
    "l.seller_contact_consent_at <= now()",
    "l.seller_contact_consent_at >= now() - interval '365 days'",
    "l.seller_contact_consent_revoked_at IS NULL",
    "((l.seller_contact_kind='line' AND l.seller_contact_url ~* '^https://(line\\.me|lin\\.ee)([:]443)?/[^/?#]+([/?#].*)?$') "
    "OR (l.seller_contact_kind='facebook' AND l.seller_contact_url ~* '^https://(facebook\\.com|www\\.facebook\\.com)([:]443)?/[^/?#]+([/?#].*)?$'))",
))
_PUBLIC_LISTING_ELIGIBILITY_SQL = " AND ".join((
    "l.state='published'", "g.source='live'", "g.available>0", _PUBLIC_CONTACT_ELIGIBILITY_SQL,
))
_QA_LISTING_SQL = (
    "concat_ws(' ',l.title,l.description,l.seller_contact_url,g.code,g.name) "
    "~* 'synthetic|fixture|example[.](test|com)|(^|[^A-Za-z0-9_])(pytest|browser|rehearsal|qa[ -])'"
)


class GameAccountListingInput(BaseModel):
    """Staff-entered listing data and private evidence references; never account credentials."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    game_id: int = Field(strict=True, gt=0)
    title: str = Field(min_length=1, max_length=160)
    description: str = Field(min_length=1, max_length=5000)
    price_minor: int = Field(strict=True, ge=0, le=10**12)
    currency: str = Field(pattern=r"^[A-Z]{3}$")
    rank: str = Field(min_length=1, max_length=100)
    level: int = Field(strict=True, ge=0, le=100000)
    skin_count: int = Field(strict=True, ge=0, le=1000000)
    seller_contact_kind: ContactKind
    seller_contact_url: str = Field(min_length=1, max_length=2048)
    seller_contact_consent_reference: str | None = Field(default=None, max_length=500)
    seller_contact_consent_at: AwareDatetime | None = None
    ownership_evidence_reference: str | None = Field(default=None, max_length=1000)
    ownership_verified_at: AwareDatetime | None = None
    game_policy_evidence_reference: str | None = Field(default=None, max_length=1000)
    game_policy_verified_at: AwareDatetime | None = None
    image_url: str | None = Field(default=None, max_length=2048)
    image_alt: str | None = Field(default=None, max_length=300)
    image_rights_note: str | None = Field(default=None, max_length=1000)
    image_rights_source_url: str | None = Field(default=None, max_length=2048)
    image_rights_checked_at: AwareDatetime | None = None
    image_rights_expires_at: AwareDatetime | None = None

    @field_validator("seller_contact_url")
    @classmethod
    def validate_contact_url(cls, value: str) -> str:
        if not _contact_host_allowed(value):
            raise ValueError("seller contact must be a direct HTTPS LINE or Facebook URL")
        return value

    @field_validator("image_url", "image_rights_source_url")
    @classmethod
    def validate_image_urls(cls, value: str | None) -> str | None:
        if value is not None and not _public_https_url(value):
            raise ValueError("image and rights evidence URLs must use a public HTTPS host")
        return value

    @model_validator(mode="after")
    def validate_contact_and_evidence_pairs(self):
        if _CONTACT_HOST_KIND.get(urlsplit(self.seller_contact_url).hostname or "") != self.seller_contact_kind:
            raise ValueError("seller contact kind must match the direct contact URL host")
        for reference, checked_at, name in (
            (self.seller_contact_consent_reference, self.seller_contact_consent_at, "seller contact consent"),
            (self.ownership_evidence_reference, self.ownership_verified_at, "ownership evidence"),
            (self.game_policy_evidence_reference, self.game_policy_verified_at, "game policy evidence"),
        ):
            if (reference is None) != (checked_at is None):
                raise ValueError(f"{name} reference and verification time must be supplied together")
        rights_values = (self.image_rights_note, self.image_rights_source_url,
                         self.image_rights_checked_at, self.image_rights_expires_at)
        if self.image_url is None and any(value is not None for value in rights_values):
            raise ValueError("image rights evidence requires an image URL")
        if self.image_url is None and self.image_alt is not None:
            raise ValueError("image alt text requires an image URL")
        if self.image_url is not None and not all((
            self.image_alt, self.image_rights_note, self.image_rights_source_url,
            self.image_rights_checked_at,
        )):
            raise ValueError("an image requires complete rights evidence before it can be saved")
        return self


class ListingReviewDecision(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    decision: ReviewDecision
    reason: str = Field(default="", max_length=1000)


PUBLIC_FIELDS = (
    "id", "game_id", "game_code", "game_name", "category", "sort_order", "featured", "title", "description", "price_minor", "currency", "rank",
    "level", "skin_count", "seller_contact_kind", "seller_contact_url", "image_url", "image_alt", "published_at",
)
_WORKFLOW_FIELDS = {
    "state", "submitted_by", "reviewed_by", "updated_by", "created", "updated",
    "submitted_at", "published_at", "archived_at",
}


def _public_https_url(value: str) -> bool:
    try:
        parsed = urlsplit(value)
        hostname = parsed.hostname
        port = parsed.port
    except ValueError:
        return False
    if parsed.scheme.lower() != "https" or not hostname or parsed.username is not None or parsed.password is not None:
        return False
    if port not in (None, 443):
        return False
    try:
        normalized = hostname.rstrip(".").encode("idna").decode("ascii").lower()
    except UnicodeError:
        return False
    try:
        ipaddress.ip_address(normalized)
    except ValueError:
        pass
    else:
        return False
    return ("." in normalized and normalized != "localhost"
            and not normalized.endswith((".localhost", ".local", ".internal")))


def _contact_host_allowed(url: str) -> bool:
    if not _public_https_url(url):
        return False
    try:
        parsed = urlsplit(url)
        hostname = parsed.hostname
    except ValueError:
        return False
    authority = parsed.netloc.lower()
    return (hostname in _CONTACT_HOST_KIND and authority in {hostname, f"{hostname}:443"}
            and parsed.path not in ("", "/") and not parsed.path.startswith("//"))


def _image_rights_publishable(row, *, now: datetime | None = None) -> bool:
    now = now or datetime.now(timezone.utc)
    image_url = row.get("image_url")
    if image_url is None:
        return True
    checked = row.get("image_rights_checked_at")
    expires = row.get("image_rights_expires_at")
    return bool(
        _public_https_url(image_url)
        and row.get("image_alt")
        and row.get("image_rights_note")
        and _public_https_url(row.get("image_rights_source_url") or "")
        and checked is not None and checked <= now
        and (expires is None or expires > now)
    )


def _publication_blockers(row, *, now: datetime | None = None) -> list[str]:
    now = now or datetime.now(timezone.utc)
    consent_at = row.get("seller_contact_consent_at")
    consent_is_current = bool(
        row.get("seller_contact_consent_reference")
        and consent_at is not None
        and now - timedelta(days=_CONTACT_CONSENT_MAX_AGE_DAYS) <= consent_at <= now
        and row.get("seller_contact_consent_revoked_at") is None
    )
    blockers = []
    if not row.get("ownership_evidence_reference") or row.get("ownership_verified_at") is None:
        blockers.append("ownership")
    if not row.get("game_policy_evidence_reference") or row.get("game_policy_verified_at") is None:
        blockers.append("game_policy")
    if not consent_is_current:
        blockers.append("seller_contact_consent")
    if not _contact_host_allowed(row.get("seller_contact_url") or ""):
        blockers.append("seller_contact")
    if not _image_rights_publishable(row, now=now):
        blockers.append("image_rights")
    return blockers


def _listing_fingerprint(row) -> str:
    content = {key: value for key, value in dict(row).items() if key not in _WORKFLOW_FIELDS}
    return hashlib.sha256(json.dumps(content, sort_keys=True, default=str, separators=(",", ":")).encode()).hexdigest()


def _public_listing(row, *, now: datetime | None = None) -> dict | None:
    now = now or datetime.now(timezone.utc)
    consent_at = row.get("seller_contact_consent_at")
    consent_is_current = bool(
        row.get("seller_contact_consent_reference")
        and consent_at is not None
        and now - timedelta(days=_CONTACT_CONSENT_MAX_AGE_DAYS) <= consent_at <= now
        and row.get("seller_contact_consent_revoked_at") is None
    )
    if (row.get("state") != "published" or row.get("seller_contact_consent_revoked_at") is not None
            or not consent_is_current
            or not _contact_host_allowed(row.get("seller_contact_url") or "")):
        return None
    result = {field: row[field] for field in PUBLIC_FIELDS if field not in {"image_url", "category", "sort_order", "featured"}}
    result.update(category=row.get('category') or row.get('game_category') or row.get('game_name'),
                  sort_order=row.get('sort_order', 0), featured=bool(row.get('featured', False)))
    result["image_url"] = row["image_url"] if _image_rights_publishable(row, now=now) else None
    result["is_sample"] = False
    return result


def _public_predicate(*, include_qa: bool) -> str:
    if include_qa:
        return _PUBLIC_LISTING_ELIGIBILITY_SQL
    return _PUBLIC_LISTING_ELIGIBILITY_SQL + " AND NOT (" + _QA_LISTING_SQL + ")"


def _listing_filter_query(*, game_id: int | None = None, min_price_minor: int | None = None,
                          max_price_minor: int | None = None, currency: str | None = None, rank: str | None = None,
                          min_level: int | None = None, max_level: int | None = None,
                          min_skin_count: int | None = None, max_skin_count: int | None = None,
                          q: str | None = None, limit: int = 24, offset: int = 0,
                          include_qa: bool = False) -> tuple[str, dict]:
    if (min_price_minor is not None or max_price_minor is not None) and currency is None:
        raise HTTPException(422, "ระบุสกุลเงินเมื่อค้นหาตามช่วงราคา")
    if min_price_minor is not None and max_price_minor is not None and min_price_minor > max_price_minor:
        raise HTTPException(422, "ช่วงราคาต่ำสุดต้องไม่เกินราคาสูงสุด")
    predicates = [_public_predicate(include_qa=include_qa),
                  "(mm.visible IS NULL OR mm.visible)",
                  "(mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP)"]
    normalized_query = (q or "").strip() or None
    params = {"game_id": game_id, "min_price_minor": min_price_minor, "max_price_minor": max_price_minor,
              "currency": currency, "rank": rank, "min_level": min_level, "max_level": max_level,
              "min_skin_count": min_skin_count, "max_skin_count": max_skin_count,
              "q": normalized_query, "limit": limit, "offset": offset}
    for value, predicate in (
        (game_id, "l.game_id=:game_id"), (min_price_minor, "l.price_minor>=:min_price_minor"),
        (max_price_minor, "l.price_minor<=:max_price_minor"), (currency, "l.currency=:currency"),
        (rank, "l.rank=:rank"), (min_level, "l.level>=:min_level"), (max_level, "l.level<=:max_level"),
        (min_skin_count, "l.skin_count>=:min_skin_count"), (max_skin_count, "l.skin_count<=:max_skin_count"),
    ):
        if value is not None:
            predicates.append(predicate)
    predicates.append("(CAST(:q AS TEXT) IS NULL OR strpos(lower(l.title),lower(:q))>0 "
                      "OR strpos(lower(l.description),lower(:q))>0 "
                      "OR strpos(lower(l.rank),lower(:q))>0 "
                      "OR strpos(lower(g.name),lower(:q))>0 "
                      "OR strpos(lower(g.code),lower(:q))>0)")
    sql = ("SELECT l.*,g.code AS game_code,g.name AS game_name,COALESCE(mm.category,g.category) AS category,"
           "COALESCE(mm.sort_order,0) AS sort_order,COALESCE(mm.featured,false) AS featured "
           "FROM game_account_listings l JOIN game_products g ON g.id=l.game_id "
           "LEFT JOIN market_merchandising mm ON mm.entity_type='game_account' AND mm.entity_id=l.id::text "
           "WHERE " + " AND ".join(predicates)
           + " ORDER BY COALESCE(mm.sort_order,0),COALESCE(mm.featured,false) DESC,l.published_at DESC,l.id DESC LIMIT :limit OFFSET :offset")
    return sql, params


def _catalog_facet_source(*, include_qa: bool) -> str:
    return (" FROM game_account_listings l "
            "JOIN game_products g ON g.id=l.game_id "
            "LEFT JOIN market_merchandising mm ON mm.entity_type='game_account' AND mm.entity_id=l.id::text WHERE "
            + _public_predicate(include_qa=include_qa)
            + " AND (mm.visible IS NULL OR mm.visible) AND (mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP)")


def _available_currencies_query(*, include_qa: bool = False) -> str:
    """Return currency metadata across every currently eligible public listing."""
    return ("SELECT DISTINCT l.currency" + _catalog_facet_source(include_qa=include_qa)
            + " ORDER BY l.currency")


def _available_games_query(*, include_qa: bool = False) -> str:
    """Return all games with eligible listings, independent of filters and pagination."""
    return ("SELECT DISTINCT g.id, g.code, g.name" + _catalog_facet_source(include_qa=include_qa)
            + " ORDER BY g.name, g.id")


def _public_listing_detail_query(*, include_qa: bool) -> str:
    return ("SELECT l.*,g.code AS game_code,g.name AS game_name,COALESCE(mm.category,g.category) AS category,"
            "COALESCE(mm.sort_order,0) AS sort_order,COALESCE(mm.featured,false) AS featured "
            "FROM game_account_listings l JOIN game_products g ON g.id=l.game_id "
            "LEFT JOIN market_merchandising mm ON mm.entity_type='game_account' AND mm.entity_id=l.id::text "
            "WHERE l.id=:id AND (mm.visible IS NULL OR mm.visible) "
            "AND (mm.visible_from IS NULL OR mm.visible_from<=CURRENT_TIMESTAMP) AND "
            + _public_predicate(include_qa=include_qa))


def _require_distinct_reviewer(review, *, actor_id: int) -> None:
    if review["submitted_by"] == actor_id:
        raise HTTPException(403, "ผู้ส่งตรวจและผู้อนุมัติต้องเป็นคนละบัญชี")


def _require_fresh_review(review, listing) -> None:
    if review["state"] != "pending" or _listing_fingerprint(listing) != review["fingerprint"]:
        raise HTTPException(409, "รายการเปลี่ยนหลังส่งตรวจ กรุณาส่งตรวจใหม่")


def _audit(db, actor_id: int, action: str, listing_id: int) -> None:
    db.execute(text("INSERT INTO audit_log(actor_id,action,subject) VALUES(:actor,:action,:subject)"),
               {"actor": actor_id, "action": action, "subject": f"game-account-listing:{listing_id}"})


@router.get("/listings")
def public_listings(
    request: Request,
    game_id: Annotated[int | None, Query(gt=0)] = None,
    min_price_minor: Annotated[int | None, Query(ge=0)] = None,
    max_price_minor: Annotated[int | None, Query(ge=0)] = None,
    currency: Annotated[str | None, Query(pattern=r"^[A-Z]{3}$")] = None,
    rank: Annotated[str | None, Query(min_length=1, max_length=100)] = None,
    min_level: Annotated[int | None, Query(ge=0)] = None,
    max_level: Annotated[int | None, Query(ge=0)] = None,
    min_skin_count: Annotated[int | None, Query(ge=0)] = None,
    max_skin_count: Annotated[int | None, Query(ge=0)] = None,
    q: Annotated[str | None, Query(min_length=1, max_length=120)] = None,
    page: Annotated[int, Query(ge=1, le=10000)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 24,
):
    offset = (page - 1) * page_size
    rehearsal = fixture_mode()
    local_samples = local_storefront()
    include_qa = rehearsal and not native_preview(request) and (
        bool(request.headers.get("X-SocialOne-Exercise"))
        or (q or "").strip().lower().startswith("qa ") or synthetic(q or "")
    )
    statement, params = _listing_filter_query(
        game_id=game_id, min_price_minor=min_price_minor, max_price_minor=max_price_minor,
        currency=currency, rank=rank, min_level=min_level, max_level=max_level,
        min_skin_count=min_skin_count, max_skin_count=max_skin_count, q=q, limit=page_size, offset=offset,
        include_qa=include_qa,
    )
    with marketplace(request, public=True) as (db, _):
        from_clause = statement[statement.index(" FROM "):statement.index(" ORDER BY ")]
        count_statement = "SELECT COUNT(*)" + from_clause
        total = db.execute(text(count_statement), params).scalar_one()
        rows = db.execute(text(statement), params).mappings()
        items = [item for row in rows if (item := _public_listing(row)) is not None]
        available_currencies = [
            row["currency"] for row in db.execute(text(_available_currencies_query(include_qa=include_qa))).mappings()
        ]
        if (rehearsal or local_samples) and not include_qa and not available_currencies and not total:
            catalog = list_samples(db, 'game_account')
            filtered_samples = [item for item in catalog if sample_matches(item, params)]
            sample_games = {}
            for item in catalog:
                if item['game_id'] is not None:
                    game_id = item['game_id']
                    sample_games.setdefault(game_id, {'id': game_id, 'code': item['game_code'], 'name': item['game_name']})
            samples = {
                'items': filtered_samples[offset:offset + page_size], 'total': len(filtered_samples),
                'page': page, 'page_size': page_size,
                'available_currencies': sorted({item['currency'] for item in catalog}),
                'available_games': sorted(sample_games.values(), key=lambda game: (game['name'], game['id'])),
            }
            if local_samples and not rehearsal:
                samples["status"] = "sample"
            return samples
        available_games = [
            dict(row) for row in db.execute(text(_available_games_query(include_qa=include_qa))).mappings()
        ] if available_currencies else []
        return {"items": items, "total": total, "page": page, "page_size": page_size,
                "available_currencies": available_currencies, "available_games": available_games}


@router.get("/listings/{listing_id}")
def public_listing(request: Request, listing_id: int):
    rehearsal = fixture_mode()
    local_samples = local_storefront()
    with marketplace(request, public=True) as (db, _):
        statement = _public_listing_detail_query(include_qa=rehearsal and not native_preview(request))
        row = db.execute(text(statement), {"id": listing_id}).mappings().first()
        result = _public_listing(row) if row else None
        if result is None and (rehearsal or local_samples):
            example = next((item for item in list_samples(db, 'game_account') if item['id'] == listing_id), None)
            if example and db.execute(text(_available_currencies_query())).mappings().first() is None:
                result = example
        if result is None:
            raise HTTPException(404, "ไม่พบประกาศ")
        response: dict[str, object] = {"listing": result}
        if local_samples and not rehearsal and result.get("is_sample"):
            response["status"] = "sample"
        return response


@router.get("/staff/listings")
def staff_listings(request: Request):
    with marketplace(request, permission="catalog") as (db, _):
        rows = db.execute(text("SELECT * FROM game_account_listings ORDER BY updated DESC,id DESC LIMIT 200")).mappings()
        return {"listings": [dict(row) for row in rows]}


@router.post("/staff/listings")
def create_listing(request: Request, listing: GameAccountListingInput):
    with marketplace(request, permission="catalog") as (db, actor):
        values = listing.model_dump()
        if not fixture_mode() and synthetic(values["title"], values["description"], values["seller_contact_url"]):
            raise HTTPException(422, "ไม่อนุญาตข้อมูลตัวอย่างในประกาศจริง")
        result = db.execute(text("""INSERT INTO game_account_listings(
            game_id,title,description,price_minor,currency,rank,level,skin_count,seller_contact_kind,
            seller_contact_url,seller_contact_consent_reference,seller_contact_consent_at,
            ownership_evidence_reference,ownership_verified_at,game_policy_evidence_reference,game_policy_verified_at,
            image_url,image_alt,image_rights_note,image_rights_source_url,image_rights_checked_at,image_rights_expires_at,
            state,created_by,updated_by)
            VALUES(:game_id,:title,:description,:price_minor,:currency,:rank,:level,:skin_count,:seller_contact_kind,
            :seller_contact_url,:seller_contact_consent_reference,:seller_contact_consent_at,
            :ownership_evidence_reference,:ownership_verified_at,:game_policy_evidence_reference,:game_policy_verified_at,
            :image_url,:image_alt,:image_rights_note,:image_rights_source_url,:image_rights_checked_at,:image_rights_expires_at,
            'draft',:actor,:actor) RETURNING id"""), {**values, "actor": actor["id"]}).scalar_one()
        _audit(db, actor["id"], "game_account_listing_created", result)
        return {"id": result, "state": "draft"}


@router.put("/staff/listings/{listing_id}")
def update_listing(request: Request, listing_id: int, listing: GameAccountListingInput):
    with marketplace(request, permission="catalog") as (db, actor):
        current = db.execute(text("SELECT state FROM game_account_listings WHERE id=:id FOR UPDATE"),
                             {"id": listing_id}).mappings().first()
        if current is None:
            raise HTTPException(404, "ไม่พบฉบับร่าง")
        if current["state"] not in {"draft", "rejected"}:
            raise HTTPException(409, "แก้ไขได้เฉพาะฉบับร่างหรือรายการที่ถูกปฏิเสธ")
        values = listing.model_dump()
        db.execute(text("""UPDATE game_account_listings SET game_id=:game_id,title=:title,description=:description,
            price_minor=:price_minor,currency=:currency,rank=:rank,level=:level,skin_count=:skin_count,
            seller_contact_kind=:seller_contact_kind,seller_contact_url=:seller_contact_url,
            seller_contact_consent_reference=:seller_contact_consent_reference,seller_contact_consent_at=:seller_contact_consent_at,
            ownership_evidence_reference=:ownership_evidence_reference,ownership_verified_at=:ownership_verified_at,
            game_policy_evidence_reference=:game_policy_evidence_reference,game_policy_verified_at=:game_policy_verified_at,
            image_url=:image_url,image_alt=:image_alt,image_rights_note=:image_rights_note,
            image_rights_source_url=:image_rights_source_url,image_rights_checked_at=:image_rights_checked_at,
            image_rights_expires_at=:image_rights_expires_at,state='draft',updated_by=:actor,updated=now()
            WHERE id=:id"""), {**values, "actor": actor["id"], "id": listing_id})
        db.execute(text("UPDATE game_account_listing_reviews SET state='superseded' WHERE listing_id=:id AND state='pending'"),
                   {"id": listing_id})
        _audit(db, actor["id"], "game_account_listing_updated", listing_id)
        return {"id": listing_id, "state": "draft"}


@router.post("/staff/listings/{listing_id}/review")
def submit_listing_review(request: Request, listing_id: int):
    with marketplace(request, permission="catalog") as (db, actor):
        row = db.execute(text("SELECT * FROM game_account_listings WHERE id=:id FOR UPDATE"),
                         {"id": listing_id}).mappings().first()
        if row is None or row["state"] != "draft":
            raise HTTPException(409, "ส่งตรวจได้เฉพาะฉบับร่าง")
        digest = _listing_fingerprint(row)
        pending = db.execute(text("""SELECT id,fingerprint,submitted_by FROM game_account_listing_reviews
            WHERE listing_id=:id AND state='pending' FOR UPDATE"""), {"id": listing_id}).mappings().first()
        if pending:
            if pending["fingerprint"] == digest and pending["submitted_by"] == actor["id"]:
                return {"id": pending["id"], "state": "pending"}
            db.execute(text("UPDATE game_account_listing_reviews SET state='superseded' WHERE id=:id"),
                       {"id": pending["id"]})
        review_id = db.execute(text("""INSERT INTO game_account_listing_reviews(listing_id,fingerprint,submitted_by)
            VALUES(:listing,:fingerprint,:actor) RETURNING id"""),
            {"listing": listing_id, "fingerprint": digest, "actor": actor["id"]}).scalar_one()
        db.execute(text("UPDATE game_account_listings SET state='pending_review',updated_by=:actor,updated=now() WHERE id=:id"),
                   {"actor": actor["id"], "id": listing_id})
        _audit(db, actor["id"], "game_account_listing_review_submitted", listing_id)
        return {"id": review_id, "state": "pending"}


@router.get("/staff/reviews")
def listing_review_queue(request: Request, state: Literal["pending", "approved", "rejected", "superseded"] = "pending"):
    with marketplace(request, permission="publish") as (db, _):
        rows = db.execute(text("""SELECT id,listing_id,submitted_by,created AS submitted_at,state
            FROM game_account_listing_reviews WHERE state=:state ORDER BY created,id LIMIT 100"""),
            {"state": state}).mappings()
        return {"reviews": [dict(row) for row in rows]}


@router.get("/staff/reviews/{review_id}")
def listing_review_details(request: Request, review_id: int):
    with marketplace(request, permission="publish") as (db, actor):
        review = db.execute(text("SELECT * FROM game_account_listing_reviews WHERE id=:id"),
                            {"id": review_id}).mappings().first()
        if review is None:
            raise HTTPException(404, "ไม่พบงานตรวจ")
        listing = db.execute(text("SELECT * FROM game_account_listings WHERE id=:id"),
                             {"id": review["listing_id"]}).mappings().first()
        if listing is None:
            raise HTTPException(404, "ไม่พบประกาศ")
        return {"listing": dict(listing), "state": review["state"],
                "can_decide": review["state"] == "pending" and review["submitted_by"] != actor["id"],
                "changed": _listing_fingerprint(listing) != review["fingerprint"]}


@router.post("/staff/reviews/{review_id}/decision")
def decide_listing_review(request: Request, review_id: int, body: ListingReviewDecision):
    if body.decision == "reject" and len(body.reason) < 10:
        raise HTTPException(422, "ระบุเหตุผลการปฏิเสธอย่างน้อย 10 ตัวอักษร")
    with marketplace(request, permission="publish") as (db, actor):
        candidate = db.execute(text("SELECT listing_id FROM game_account_listing_reviews WHERE id=:id"),
                               {"id": review_id}).mappings().first()
        if candidate is None:
            raise HTTPException(404, "ไม่พบงานตรวจ")
        listing = db.execute(text("SELECT * FROM game_account_listings WHERE id=:id FOR UPDATE"),
                             {"id": candidate["listing_id"]}).mappings().first()
        review = db.execute(text("SELECT * FROM game_account_listing_reviews WHERE id=:id FOR UPDATE"),
                            {"id": review_id}).mappings().first()
        if listing is None or review is None:
            raise HTTPException(404, "ไม่พบประกาศ")
        _require_distinct_reviewer(review, actor_id=actor["id"])
        _require_fresh_review(review, listing)
        if listing["state"] != "pending_review":
            raise HTTPException(409, "ประกาศไม่ได้อยู่ระหว่างตรวจ")
        if body.decision == "approve":
            blockers = _publication_blockers(listing)
            if blockers:
                raise HTTPException(409, "หลักฐานประกาศยังไม่ครบ: " + ", ".join(blockers))
            eligible_game = db.execute(text("""SELECT id FROM game_products
                WHERE id=:id AND source='live' AND available>0"""), {"id": listing["game_id"]}).scalar_one_or_none()
            if eligible_game is None:
                raise HTTPException(409, "เกมต้องเป็นรายการจริงที่เปิดให้บริการก่อนเผยแพร่")
            db.execute(text("""UPDATE game_account_listings SET state='published',reviewed_by=:actor,
                published_at=now(),updated_by=:actor,updated=now() WHERE id=:id"""),
                {"actor": actor["id"], "id": listing["id"]})
            next_state = "approved"
        else:
            db.execute(text("UPDATE game_account_listings SET state='rejected',updated_by=:actor,updated=now() WHERE id=:id"),
                       {"actor": actor["id"], "id": listing["id"]})
            next_state = "rejected"
        db.execute(text("""UPDATE game_account_listing_reviews SET state=:state,decided_by=:actor,
            decision_reason=:reason,decided_at=now() WHERE id=:id"""),
            {"state": next_state, "actor": actor["id"], "reason": body.reason, "id": review_id})
        _audit(db, actor["id"], f"game_account_listing_{next_state}", listing["id"])
        return {"id": listing["id"], "state": "published" if next_state == "approved" else "rejected"}


@router.post("/staff/listings/{listing_id}/archive")
def archive_listing(request: Request, listing_id: int):
    with marketplace(request, permission="catalog") as (db, actor):
        archived = db.execute(text("""UPDATE game_account_listings SET state='archived',archived_at=now(),
            updated_by=:actor,updated=now() WHERE id=:id AND state IN ('draft','pending_review','published','rejected')
            RETURNING id"""), {"actor": actor["id"], "id": listing_id}).scalar_one_or_none()
        if archived is None:
            raise HTTPException(404, "ไม่พบประกาศที่ถอนรายการได้")
        db.execute(text("UPDATE game_account_listing_reviews SET state='superseded' WHERE listing_id=:id AND state='pending'"),
                   {"id": listing_id})
        _audit(db, actor["id"], "game_account_listing_archived", listing_id)
        return {"id": listing_id, "state": "archived"}


@router.post("/staff/listings/{listing_id}/revoke-contact-consent")
def revoke_contact_consent(request: Request, listing_id: int):
    with marketplace(request, permission="catalog") as (db, actor):
        revoked = db.execute(text("""UPDATE game_account_listings SET
            seller_contact_consent_revoked_at=now(),state='archived',archived_at=now(),
            updated_by=:actor,updated=now() WHERE id=:id AND state<>'archived' RETURNING id"""),
            {"actor": actor["id"], "id": listing_id}).scalar_one_or_none()
        if revoked is None:
            raise HTTPException(404, "ไม่พบประกาศที่ถอนความยินยอมได้")
        db.execute(text("UPDATE game_account_listing_reviews SET state='superseded' WHERE listing_id=:id AND state='pending'"),
                   {"id": listing_id})
        _audit(db, actor["id"], "game_account_listing_contact_consent_revoked", listing_id)
        return {"id": listing_id, "state": "archived", "contact_consent": "revoked"}
